const db=window.supabase.createClient(APP_CONFIG.SUPABASE_URL,APP_CONFIG.SUPABASE_PUBLISHABLE_KEY);
const $=s=>document.querySelector(s);
let currentUser=null,currentRole=null,categories=[],allRows=[],activeReviewArticle=null;
const roleNames={admin:'مدير المنصة',editor:'محرر محتوى',medical_reviewer:'مراجع طبي'};
const statusNames={draft:'مسودة',review:'بانتظار المراجعة',approved:'معتمدة',published:'منشورة',archived:'مؤرشفة'};
const statusClasses={draft:'draft',review:'review',approved:'approved',published:'published',archived:'archived'};
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function msg(el,t,bad=false){el.textContent=t;el.classList.toggle('error',bad)}
function switchTab(name){document.querySelectorAll('.admin-tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));$('#articlesTab').hidden=name!=='articles';$('#editorPane').hidden=name!=='editor'}
function showRecovery(){ $('#dashboard').hidden=true;$('#loginPanel').hidden=true;$('#recoveryPanel').hidden=false; }
function isRecoveryUrl(){const value=(location.hash||'')+' '+location.search;return /type=recovery/i.test(value);}
async function loadSession(){
 const {data:{session}}=await db.auth.getSession();
 if(isRecoveryUrl()&&session){showRecovery();return}
 if(session)await enter(session.user);
}
async function enter(user){
 currentUser=user;currentRole=user.app_metadata?.role||null;
 if(!['admin','editor','medical_reviewer'].includes(currentRole)){await db.auth.signOut();msg($('#loginMessage'),'هذا الحساب غير مخوّل لدخول لوحة الإدارة.',true);return}
 $('#loginPanel').hidden=true;$('#dashboard').hidden=false;
 $('#userInfo').textContent=(user.email||'')+' · '+roleNames[currentRole];
 $('#welcomeTitle').textContent=currentRole==='medical_reviewer'?'مساحة المراجع الطبي':'إدارة المحتوى الصحي';
 $('#stats').hidden=currentRole==='medical_reviewer';
 $('#editorTab').hidden=currentRole==='medical_reviewer';$('#newArticleBtn').hidden=currentRole==='medical_reviewer';
 $('#editorPane').hidden=true;$('#reviewerWorkspace').hidden=currentRole!=='medical_reviewer';document.querySelector('.admin-workspace').hidden=currentRole==='medical_reviewer';$('.admin-help').hidden=currentRole==='medical_reviewer';if(currentRole!=='medical_reviewer')await loadCategories();await loadArticles();
}
$('#loginForm').onsubmit=async e=>{e.preventDefault();msg($('#loginMessage'),'جارٍ التحقق من الحساب…');const {data,error}=await db.auth.signInWithPassword({email:$('#email').value.trim(),password:$('#password').value});if(error){msg($('#loginMessage'),'تعذر تسجيل الدخول. تحقق من البيانات أو صلاحية الحساب.',true);return}await enter(data.user)};
$('#forgotPasswordBtn').onclick=async()=>{
 const email=$('#email').value.trim();
 if(!email){msg($('#loginMessage'),'اكتب البريد الإلكتروني أولاً ثم اضغط نسيت كلمة المرور.',true);$('#email').focus();return}
 msg($('#loginMessage'),'جارٍ إرسال رابط إعادة التعيين…');
 const redirectTo=new URL('admin.html',location.href).href;
 const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo});
 if(error){msg($('#loginMessage'),'تعذر إرسال الرابط. تحقق من البريد وإعدادات الاستعادة.',true);return}
 msg($('#loginMessage'),'تم إرسال رابط جديد. افتحه ليعود بك إلى صفحة تعيين كلمة المرور.');
};
$('#recoveryForm').onsubmit=async e=>{
 e.preventDefault();
 const password=$('#newPassword').value,confirmPassword=$('#confirmPassword').value;
 if(password.length<8){msg($('#recoveryMessage'),'كلمة المرور يجب أن تكون 8 أحرف على الأقل.',true);return}
 if(password!==confirmPassword){msg($('#recoveryMessage'),'كلمتا المرور غير متطابقتين.',true);return}
 msg($('#recoveryMessage'),'جارٍ تحديث كلمة المرور…');
 const {error}=await db.auth.updateUser({password});
 if(error){msg($('#recoveryMessage'),'تعذر تحديث كلمة المرور. أعد فتح أحدث رابط استعادة من بريدك.',true);return}
 await db.auth.signOut();
 $('#recoveryPanel').hidden=true;$('#loginPanel').hidden=false;
 $('#password').value='';$('#newPassword').value='';$('#confirmPassword').value='';
 msg($('#loginMessage'),'تم تغيير كلمة المرور بنجاح. سجّل الدخول بالرمز الجديد.');
};
$('#logoutBtn').onclick=async()=>{await db.auth.signOut();location.reload()};
async function loadCategories(){
 const {data,error}=await db.from('categories').select('id,name').eq('is_active',true).order('sort_order');
 if(error){msg($('#formMessage'),'تعذر تحميل الأقسام. تحقق من إعدادات قاعدة البيانات.',true);return}
 categories=data||[];const options=categories.map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');$('#articleCategory').innerHTML=options;$('#categoryFilter').innerHTML='<option value="">كل التصنيفات</option>'+options;
}
async function loadArticles(){
 if(currentRole==='medical_reviewer')$('#reviewerQueue').innerHTML='<p class="admin-empty">جارٍ تحديث قائمة المراجعة…</p>';else $('#articleList').innerHTML='<p class="admin-empty">جارٍ تحديث القائمة…</p>';
 const {data,error}=await db.from('articles').select('id,title,slug,status,created_at,category_id,author_id,categories(name,slug)').order('created_at',{ascending:false}).limit(200);
 if(error){const target=currentRole==='medical_reviewer'?$('#reviewerQueue'):$('#articleList');target.innerHTML='<div class="reviewer-empty"><b>تعذر تحميل المواد</b><p>تحقق من اتصال قاعدة البيانات وصلاحيات الحساب، ثم حاول التحديث.</p></div>';if(currentRole==='medical_reviewer')$('#reviewerCount').textContent='—';return}
 allRows=data||[];
 $('#stats').innerHTML=[['كل المواد',allRows.length,'all'],['مسودات',allRows.filter(x=>x.status==='draft').length,'draft'],['بانتظار المراجعة',allRows.filter(x=>x.status==='review').length,'review'],['منشورة',allRows.filter(x=>x.status==='published').length,'published']].map(x=>'<div class="admin-stat-card"><span>'+x[0]+'</span><b>'+x[1]+'</b><small>'+({all:'ضمن لوحة الإدارة',draft:'تحتاج إلى استكمال',review:'بانتظار المراجع الطبي',published:'متاحة للجمهور'}[x[2]])+'</small></div>').join('');
 if(currentRole==='medical_reviewer')renderReviewerQueue();else renderRows();
}

function renderReviewerQueue(){
 const term=($('#reviewerSearch')?.value||'').trim().toLocaleLowerCase('ar');
 const direction=$('#reviewerSort')?.value||'oldest';
 let rows=allRows.filter(a=>a.status==='review'&&(!term||(a.title||'').toLocaleLowerCase('ar').includes(term)));
 rows.sort((a,b)=>{const delta=new Date(a.created_at||0)-new Date(b.created_at||0);return direction==='newest'?-delta:delta});
 $('#reviewerCount').textContent=rows.length;
 $('#reviewerQueue').innerHTML=rows.length?rows.map(a=>'<article class="reviewer-card"><div class="reviewer-card-copy"><span class="admin-status review">بانتظار المراجعة الطبية</span><h3>'+esc(a.title)+'</h3><small>تاريخ الإرسال: '+(a.created_at?new Date(a.created_at).toLocaleDateString('ar-IQ'):'غير محدد')+'</small></div><button class="admin-primary" type="button" data-review-open="'+a.id+'">فتح المادة ومراجعتها</button></article>').join(''):'<div class="reviewer-empty"><b>لا توجد مواد بانتظار المراجعة</b><p>ستظهر هنا المواد التي يرسلها فريق التحرير.</p></div>';
 if(activeReviewArticle&&!rows.some(a=>String(a.id)===String(activeReviewArticle.id))){$('#reviewerPreview').hidden=true;activeReviewArticle=null;}
}
async function openReviewerArticle(id){
 const a=allRows.find(x=>String(x.id)===String(id));if(!a||a.status!=='review')return;
 const {data,error}=await db.from('articles').select('id,title,summary,body,cover_image_path,status').eq('id',id).single();
 if(error){alert('تعذر فتح المادة. تحقق من صلاحيات الحساب.');return}
 activeReviewArticle=data;
 $('#reviewerArticleTitle').textContent=data.title||'';
 const listRow=allRows.find(x=>String(x.id)===String(id));$('#reviewerArticleMeta').textContent='تاريخ الإرسال: '+(listRow?.created_at?new Date(listRow.created_at).toLocaleString('ar-IQ'):'غير محدد')+' · الحالة: بانتظار المراجعة الطبية';
 document.querySelectorAll('.review-check').forEach(x=>x.checked=false);$('#reviewerApprove').disabled=true;
 $('#reviewerArticleSummary').textContent=data.summary||'لا يوجد ملخص مرفق.';
 $('#reviewerArticleBody').innerHTML=esc(data.body||'لا يوجد محتوى.').replace(/(https:\/\/www\.who\.int\/[A-Za-z0-9_./?=&%-]+)/g,'<a href="$1" target="_blank" rel="noopener noreferrer" style="color:#167f78;text-decoration:underline;overflow-wrap:anywhere">$1</a>');
 const cover=$('#reviewerCover');
 if(data.cover_image_path){const {data:img}=db.storage.from('health-media').getPublicUrl(data.cover_image_path);cover.src=img.publicUrl;cover.hidden=false}else{cover.removeAttribute('src');cover.hidden=true}
 $('#reviewerMessage').textContent='';$('#reviewerNotice').hidden=true;$('#reviewerPreview').hidden=false;$('#reviewerPreview').scrollIntoView({behavior:'smooth',block:'start'});
}
$('#reviewerQueue').onclick=e=>{const b=e.target.closest('[data-review-open]');if(b)openReviewerArticle(b.dataset.reviewOpen)};
$('#closeReviewerPreview').onclick=()=>{$('#reviewerPreview').hidden=true;activeReviewArticle=null};
$('#reviewerRefresh').onclick=()=>loadArticles();
$('#reviewerSearch').oninput=renderReviewerQueue;$('#reviewerSort').onchange=renderReviewerQueue;
document.querySelectorAll('.review-check').forEach(x=>x.addEventListener('change',()=>{$('#reviewerApprove').disabled=!Array.from(document.querySelectorAll('.review-check')).every(c=>c.checked)}));
$('#reviewerApprove').onclick=async()=>{
 if(!activeReviewArticle||activeReviewArticle.status!=='review'||!Array.from(document.querySelectorAll('.review-check')).every(c=>c.checked))return;
 if(!confirm('تأكيد اعتماد هذه المادة طبياً؟ بعد الاعتماد تنتقل إلى المدير للنشر النهائي.'))return;
 $('#reviewerApprove').disabled=true;$('#reviewerMessage').textContent='جارٍ اعتماد المادة…';
 const {error}=await db.from('articles').update({status:'approved',reviewer_id:currentUser.id,reviewed_at:new Date().toISOString()}).eq('id',activeReviewArticle.id).eq('status','review');
 $('#reviewerApprove').disabled=false;
 if(error){$('#reviewerMessage').textContent='تعذر الاعتماد. تحقق من صلاحيات الحساب.';return}
 $('#reviewerPreview').hidden=true;activeReviewArticle=null;await loadArticles();$('#reviewerNotice').textContent='تم اعتماد المادة طبياً وتحويلها إلى المدير للنشر النهائي.';$('#reviewerNotice').hidden=false;
};

function renderRows(){
 const f=$('#statusFilter').value,q=$('#articleSearch').value.trim().toLowerCase(),cat=$('#categoryFilter')?.value||'';
 const rows=allRows.filter(a=>(!f||a.status===f)&&(!cat||a.category_id===cat)&&(!q||(a.title+' '+a.slug+' '+(a.categories?.name||'')).toLowerCase().includes(q)));
 $('#listCount').textContent=rows.length+' مادة';
 $('#articleList').innerHTML=rows.length?rows.map(a=>{
  const actions=[];
  if(['admin','editor'].includes(currentRole)&&a.status==='draft')actions.push('<button data-action="edit" data-id="'+a.id+'">تعديل</button>');
  if(['admin','editor'].includes(currentRole)&&a.status==='draft')actions.push('<button data-action="review" data-id="'+a.id+'">إرسال للمراجعة</button>');
  if(currentRole==='medical_reviewer'&&a.status==='review')actions.push('<button data-action="approve" data-id="'+a.id+'">اعتماد طبي</button>');
  if(currentRole==='admin'&&a.status==='approved')actions.push('<button class="primary-action" data-action="publish" data-id="'+a.id+'">نشر المادة</button>');
  if(currentRole==='admin'&&a.status!=='published')actions.push('<button class="danger" data-action="delete" data-id="'+a.id+'">حذف</button>');
  const href='article.html?slug='+encodeURIComponent(a.slug);
  if(a.status==='published')actions.push('<a class="row-link" href="'+href+'" target="_blank" rel="noopener">معاينة</a>');
  if(a.status==='published')actions.push('<button data-action="copy" data-id="'+a.id+'">نسخ الرابط</button>');
  return '<article class="admin-row"><div class="admin-row-main"><b>'+esc(a.title)+'</b><small class="admin-category-label">'+esc(a.categories?.name||'بدون تصنيف')+'</small><small dir="ltr">'+esc(a.slug)+'</small><span class="admin-status '+(statusClasses[a.status]||'')+'">'+esc(statusNames[a.status]||a.status)+'</span></div><div class="row-actions">'+actions.join('')+'</div></article>';
 }).join(''):'<p class="admin-empty">لا توجد مواد تطابق البحث أو التصفية.</p>';
}
$('#statusFilter').onchange=renderRows;$('#categoryFilter').onchange=renderRows;$('#articleSearch').oninput=renderRows;
document.querySelectorAll('.admin-tabs button').forEach(b=>b.onclick=()=>{if(b.dataset.tab==='editor'&&currentRole==='medical_reviewer')return;switchTab(b.dataset.tab);if(b.dataset.tab==='editor')resetForm()});
$('#newArticleBtn').onclick=()=>{resetForm();switchTab('editor')};
function resetForm(){if(!$('#articleForm'))return;$('#articleForm').reset();$('#articleId').value='';$('#articleCover').dataset.existing='';$('#existingCoverNote').textContent='';$('#formTitle').textContent='إضافة مادة توعوية جديدة';msg($('#formMessage'),'');}
$('#cancelEdit').onclick=()=>{resetForm();switchTab('articles')};
$('#articleList').onclick=async e=>{
 const b=e.target.closest('button[data-action]');if(!b)return;
 const a=allRows.find(x=>String(x.id)===b.dataset.id);if(!a)return;
 const action=b.dataset.action;
 if(action==='copy'){const url=new URL('article.html?slug='+encodeURIComponent(a.slug),location.href).href;try{await navigator.clipboard.writeText(url);b.textContent='تم النسخ ✓'}catch(err){prompt('انسخ الرابط:',url)}return}
 if(action==='edit'){
  const {data,error}=await db.from('articles').select('*').eq('id',a.id).single();
  if(error){alert('تعذر فتح المادة');return}
  $('#articleId').value=data.id;$('#articleTitle').value=data.title;$('#articleSlug').value=data.slug;$('#articleCategory').value=data.category_id||'';
  $('#articleSummary').value=data.summary||'';$('#articleBody').value=data.body||'';
  $('#articleCover').dataset.existing=data.cover_image_path||'';
  $('#existingCoverNote').textContent=data.cover_image_path?'توجد صورة غلاف محفوظة؛ ارفع صورة جديدة لاستبدالها.':'';
  $('#formTitle').textContent='تعديل المادة التوعوية';msg($('#formMessage'),'');
  switchTab('editor');return;
 }
 if(action==='delete'&&!confirm('هل أنت متأكد من حذف هذه المادة؟ لا يمكن التراجع عن الحذف.'))return;
 let update={};
 if(action==='review')update={status:'review'};
 if(action==='approve')update={status:'approved',reviewer_id:currentUser.id,reviewed_at:new Date().toISOString()};
 if(action==='publish')update={status:'published',published_at:new Date().toISOString()};
 if(action==='delete'){const {error}=await db.from('articles').delete().eq('id',a.id);if(error)alert('تعذر الحذف. تحقق من صلاحيات الحساب.');else await loadArticles();return}
 const {error}=await db.from('articles').update(update).eq('id',a.id);
 if(error)alert('تعذر تنفيذ الإجراء. تحقق من صلاحيات الحساب وسياسات قاعدة البيانات.');else await loadArticles();
};
$('#articleForm').onsubmit=async e=>{
 e.preventDefault();
 const id=$('#articleId').value;
 const payload={title:$('#articleTitle').value.trim(),slug:$('#articleSlug').value.trim(),category_id:$('#articleCategory').value||null,summary:$('#articleSummary').value.trim(),body:$('#articleBody').value.trim()};
 const file=$('#articleCover').files[0];
 if(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){msg($('#formMessage'),'اختر صورة JPG أو PNG أو WEBP لا تتجاوز 5 ميغابايت.',true);return}
  const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';
  const path='covers/'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'.'+ext;
  msg($('#formMessage'),'جارٍ رفع صورة الغلاف…');
  const {error:uploadError}=await db.storage.from('health-media').upload(path,file,{contentType:file.type,cacheControl:'3600',upsert:false});
  if(uploadError){msg($('#formMessage'),'تعذر رفع الصورة: '+uploadError.message,true);return}
  payload.cover_image_path=path;
 }else if($('#articleCover').dataset.existing){payload.cover_image_path=$('#articleCover').dataset.existing}
 msg($('#formMessage'),'جارٍ حفظ المادة…');
 const result=id?await db.from('articles').update(payload).eq('id',id):await db.from('articles').insert({...payload,author_id:currentUser.id,status:'draft'});
 if(result.error){msg($('#formMessage'),'تعذر الحفظ: '+result.error.message,true);return}
 msg($('#formMessage'),'تم حفظ المادة كمسودة بنجاح.');
 resetForm();await loadArticles();switchTab('articles');
};
db.auth.onAuthStateChange((event,session)=>{
 if(event==='PASSWORD_RECOVERY'){showRecovery();}
 if(event==='SIGNED_OUT'){$('#dashboard').hidden=true;$('#recoveryPanel').hidden=true;$('#loginPanel').hidden=false}
});
loadSession();
