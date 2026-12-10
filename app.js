const $=s=>document.querySelector(s);
let C=null;
try{if(!window.supabase?.createClient||!window.APP_CONFIG?.SUPABASE_URL||!window.APP_CONFIG?.SUPABASE_PUBLISHABLE_KEY)throw new Error('إعدادات خدمة المحتوى غير متاحة');C=window.supabase.createClient(APP_CONFIG.SUPABASE_URL,APP_CONFIG.SUPABASE_PUBLISHABLE_KEY);}catch(error){console.error('Supabase initialization:',error);const grid=$('#articleGrid');if(grid)grid.textContent='خدمة المحتوى غير متاحة حالياً. يرجى المحاولة لاحقاً.';}
const norm=s=>String(s||'').normalize('NFKC').replace(/[\u064B-\u065F\u0670]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').toLowerCase();
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=d=>d?new Date(d).toLocaleDateString('ar-IQ',{year:'numeric',month:'long',day:'numeric'}):'';
async function init(){
 if(!C)return;
 let data,error;
 try{({data,error}=await C.from('articles').select('id,title,slug,summary,body,cover_image_path,published_at,categories(name)').eq('status','published').order('published_at',{ascending:false}).limit(30));}
 catch(err){console.error('Articles request failed:',err);$('#articleGrid').textContent='تعذر الاتصال بخدمة المحتوى. تحقق من اتصال الإنترنت وحاول لاحقاً.';return;}
 if(error){console.error('Articles query:',error);$('#articleGrid').textContent='تعذر تحميل المواد المنشورة حالياً.';return;}
 const articles=data||[];window.__healthArticles=articles;if(articles.length)$('#latest').hidden=false;render(articles);
}
function render(articles){
 const input=$('#searchInput'),q=norm(input?.value||'');
 const arr=articles.filter(a=>!q||norm(a.title+' '+(a.summary||'')+' '+(a.body||'')+' '+(a.categories?.name||'')).includes(q));
 $('#articleGrid').innerHTML=arr.map(a=>{
  const cover=a.cover_image_path?C.storage.from('health-media').getPublicUrl(a.cover_image_path).data.publicUrl:'';
  const href='article.html?slug='+encodeURIComponent(a.slug);
  return `<a class="article" href="${href}">${cover?`<img class="article-cover" src="${esc(cover)}" alt="${esc(a.title)}" loading="lazy">`:''}<div class="article-content"><span>${esc(a.categories?.name||'توعية صحية')} · ${fmt(a.published_at)}</span><h3>${esc(a.title)}</h3><p>${esc(a.summary||'اقرأ المادة التوعوية كاملة.')}</p><small class="read-more">اقرأ المادة كاملة ←</small></div></a>`;
 }).join('');
 $('#emptyNote').textContent=arr.length?'':'لا توجد نتائج مطابقة لبحثك.';$('#emptyNote').hidden=arr.length>0;
}
$('#searchInput').oninput=()=>render(window.__healthArticles||[]);
const globalForm=$('#globalSearchForm');
if(globalForm){globalForm.addEventListener('submit',event=>{event.preventDefault();const field=$('#globalSearch');const q=(field.value||'').trim();if(!q){field.focus();return}const diseaseRoutes=[['الانفلونزا','flu'],['الإنفلونزا','flu'],['كوفيد','covid'],['كورونا','covid'],['rsv','rsv'],['المخلوي','rsv'],['السحايا','meningitis'],['التهاب السحايا','meningitis']];const match=diseaseRoutes.find(([name])=>q.toLocaleLowerCase('ar').includes(name.toLocaleLowerCase('ar')));if(match){location.href='diseases.html#'+match[1];return}$('#searchInput').value=q;render(window.__healthArticles||[]);$('#latest').scrollIntoView({behavior:'smooth',block:'start'});$('#globalSearchStatus').textContent='نتائج البحث عن: '+q;});}
$('#year').textContent=new Date().getFullYear();
init().then(()=>{});
