const C=window.supabase.createClient(APP_CONFIG.SUPABASE_URL,APP_CONFIG.SUPABASE_PUBLISHABLE_KEY);
const $=s=>document.querySelector(s);
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=d=>d?new Date(d).toLocaleDateString('ar-IQ',{year:'numeric',month:'long',day:'numeric'}):'';
async function init(){
 const {data,error}=await C.from('articles').select('id,title,slug,summary,body,cover_image_path,published_at,categories(name)').eq('status','published').order('published_at',{ascending:false}).limit(30);
 if(error){$('#articleGrid').textContent='تعذر تحميل المواد المنشورة حالياً.';return;}
 const articles=data||[];window.__healthArticles=articles;render(articles);
}
function render(articles){
 const input=$('#searchInput'),q=(input.value||'').trim().toLowerCase();
 const arr=articles.filter(a=>!q||(a.title+' '+(a.summary||'')+' '+(a.body||'')+' '+(a.categories?.name||'')).toLowerCase().includes(q));
 $('#articleGrid').innerHTML=arr.map(a=>{
  const cover=a.cover_image_path?C.storage.from('health-media').getPublicUrl(a.cover_image_path).data.publicUrl:'';
  const href='article.html?slug='+encodeURIComponent(a.slug);
  return `<a class="article" href="${href}">${cover?`<img class="article-cover" src="${esc(cover)}" alt="${esc(a.title)}" loading="lazy">`:''}<div class="article-content"><span>${esc(a.categories?.name||'توعية صحية')} · ${fmt(a.published_at)}</span><h3>${esc(a.title)}</h3><p>${esc(a.summary||'اقرأ المادة التوعوية كاملة.')}</p><small class="read-more">اقرأ المادة كاملة ←</small></div></a>`;
 }).join('');
 $('#emptyNote').hidden=arr.length>0;
}
$('#searchInput').oninput=()=>render(window.__healthArticles||[]);
const globalForm=$('#globalSearchForm');
if(globalForm){globalForm.addEventListener('submit',event=>{event.preventDefault();const field=$('#globalSearch');const q=(field.value||'').trim();if(!q){field.focus();return}const diseaseRoutes=[['الانفلونزا','flu'],['الإنفلونزا','flu'],['كوفيد','covid'],['كورونا','covid'],['rsv','rsv'],['المخلوي','rsv'],['السحايا','meningitis'],['التهاب السحايا','meningitis']];const match=diseaseRoutes.find(([name])=>q.toLocaleLowerCase('ar').includes(name.toLocaleLowerCase('ar')));if(match){location.href='diseases.html#'+match[1];return}$('#searchInput').value=q;render(window.__healthArticles||[]);$('#latest').scrollIntoView({behavior:'smooth',block:'start'});$('#globalSearchStatus').textContent='نتائج البحث عن: '+q;});}
$('#year').textContent=new Date().getFullYear();
init().then(()=>{});
