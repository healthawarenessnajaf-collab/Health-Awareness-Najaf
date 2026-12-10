const $=s=>document.querySelector(s);
let C=null;
try{if(!window.supabase?.createClient||!window.APP_CONFIG?.SUPABASE_URL||!window.APP_CONFIG?.SUPABASE_PUBLISHABLE_KEY)throw new Error('إعدادات خدمة المحتوى غير متاحة');C=window.supabase.createClient(APP_CONFIG.SUPABASE_URL,APP_CONFIG.SUPABASE_PUBLISHABLE_KEY);}catch(error){console.error('Supabase initialization:',error);}
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=d=>d?new Date(d).toLocaleDateString('ar-IQ',{year:'numeric',month:'long',day:'numeric'}):'';
function plainText(value){return esc(value).replace(/(https?:\/\/[^\s<]+)/g,'<a href="$1" target="_blank" rel="noopener noreferrer" style="color:#167f78;text-decoration:underline;overflow-wrap:anywhere">$1</a>').replace(/\r?\n/g,'<br>')}
async function load(){
 $('#year').textContent=new Date().getFullYear();
 if(!C){showError('خدمة المحتوى غير متاحة حالياً. يرجى المحاولة لاحقاً.');return;}
 const slug=new URLSearchParams(location.search).get('slug');
 if(!slug){showError('رابط المادة غير مكتمل.');return}
 let data,error;
 try{({data,error}=await C.from('articles').select('id,title,slug,summary,body,cover_image_path,published_at,categories(name)').eq('slug',slug).eq('status','published').maybeSingle());}catch(err){console.error('Article request failed:',err);showError('تعذر الاتصال بخدمة المحتوى. تحقق من اتصال الإنترنت وحاول لاحقاً.');return;}
 if(error||!data){showError('لم نعثر على مادة منشورة بهذا الرابط.');return}
 document.title=data.title+' | منصة الوعي الصحي';
 $('#crumbTitle').textContent=data.title;
 const cover=data.cover_image_path?C.storage.from('health-media').getPublicUrl(data.cover_image_path).data.publicUrl:'';
 $('#articleDetail').innerHTML=`<header class="article-heading"><span class="article-category">${esc(data.categories?.name||'توعية صحية')}</span><h1>${esc(data.title)}</h1>${data.summary?`<p class="article-summary">${esc(data.summary)}</p>`:''}<div class="article-meta"><span>دائرة صحة النجف الأشرف</span>${data.published_at?`<span>تاريخ النشر: ${fmt(data.published_at)}</span>`:''}</div></header>${cover?`<img class="article-hero-image" src="${esc(cover)}" alt="${esc(data.title)}">`:''}<div class="article-body">${plainText(data.body)}</div><div class="article-end"><span>منصة الوعي الصحي</span><button type="button" id="shareArticle">مشاركة المادة ↗</button></div>`;
 $('#shareArticle').onclick=async()=>{const shareData={title:data.title,text:data.summary||'مادة توعوية من منصة الوعي الصحي',url:location.href};if(navigator.share){try{await navigator.share(shareData)}catch(e){}}else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(location.href);$('#shareArticle').textContent='تم نسخ الرابط ✓'}else{prompt('انسخ رابط المادة:',location.href)}};
 C.from('article_views').insert({article_id:data.id}).then(({error})=>{if(error)console.info('تعذر تسجيل مشاهدة المادة')});
}
function showError(message){$('#articleDetail').innerHTML='<div class="article-state"><h1>المادة غير متاحة</h1><p>'+esc(message)+'</p><a class="cta" href="index.html#latest">العودة إلى المواد التوعوية</a></div>'}
load();
