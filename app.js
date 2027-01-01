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
 const articles=data||[];window.__healthArticles=articles;if(articles.length)$('#latest').hidden=false;render(articles);await loadNews();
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

async function loadNews(){
 const grid=$('#newsGrid'),featured=$('#newsFeatured');
 if(!grid||!featured||!C)return;
 const {data,error}=await C.from('articles')
  .select('id,title,slug,summary,body,cover_image_path,published_at,categories(name,slug)')
  .eq('status','published').order('published_at',{ascending:false}).limit(100);
 if(error){console.error('News query:',error);grid.innerHTML='<p class="news-empty">تعذر تحميل الأخبار حالياً. يرجى المحاولة لاحقاً.</p>';return;}
 const news=(data||[]).filter(a=>{
  const category=norm(a.categories?.name||'');
  return a.categories?.slug==='directorate-news'||category.includes('اخبار الدائره')||category.includes('اخبار دائره صحه النجف');
 });
 const card=a=>{
  const cover=a.cover_image_path?C.storage.from('health-media').getPublicUrl(a.cover_image_path).data.publicUrl:'';
  const href='article.html?slug='+encodeURIComponent(a.slug);
  return '<a class="article news-card" href="'+href+'">'+(cover?'<img class="article-cover" src="'+esc(cover)+'" alt="'+esc(a.title)+'" loading="lazy">':'<div class="news-card-placeholder" aria-hidden="true">✚</div>')+'<div class="article-content"><span>أخبار الدائرة · '+fmt(a.published_at)+'</span><h3>'+esc(a.title)+'</h3><p>'+esc(a.summary||'اقرأ تفاصيل الخبر كاملة.')+'</p><small class="read-more">اقرأ الخبر ←</small></div></a>';
 };
 if(!news.length){
  featured.innerHTML='<div class="news-featured-empty"><img class="news-empty-logo" src="assets/logo.jpg?v=4" alt="شعار دائرة صحة النجف الأشرف" loading="lazy"><b>أخبار دائرة صحة النجف الأشرف</b><p>لا توجد أخبار منشورة حالياً. ستظهر الأخبار هنا بعد إضافة تصنيف «أخبار الدائرة» ونشر المواد المعتمدة من لوحة الإدارة.</p></div>';
  grid.innerHTML='<p class="news-empty">بانتظار نشر أول خبر رسمي.</p>';
  return;
 }
 const [top,...rest]=news;
 const topCover=top.cover_image_path?C.storage.from('health-media').getPublicUrl(top.cover_image_path).data.publicUrl:'';
 featured.innerHTML='<a class="news-featured-link" href="article.html?slug='+encodeURIComponent(top.slug)+'">'+(topCover?'<img src="'+esc(topCover)+'" alt="'+esc(top.title)+'" loading="lazy">':'<div class="news-featured-art">✚</div>')+'<div class="news-featured-copy"><span>الخبر الأبرز · '+fmt(top.published_at)+'</span><h3>'+esc(top.title)+'</h3><p>'+esc(top.summary||'اقرأ تفاصيل الخبر كاملة.')+'</p><b>اقرأ الخبر كاملاً ←</b></div></a>';
 grid.innerHTML=rest.length?rest.map(card).join(''):'<p class="news-empty">هذا أحدث خبر منشور حالياً.</p>';
}

$('#year').textContent=new Date().getFullYear();
init().then(()=>{});
