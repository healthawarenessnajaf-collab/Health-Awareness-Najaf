const C=window.supabase.createClient(APP_CONFIG.SUPABASE_URL,APP_CONFIG.SUPABASE_PUBLISHABLE_KEY);
const $=s=>document.querySelector(s);let articles=[];
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=d=>d?new Date(d).toLocaleDateString('ar-IQ'):'';
async function init(){
 const {data,error}=await C.from('articles').select('id,title,summary,body,cover_image_path,published_at,categories(name)').eq('status','published').order('published_at',{ascending:false}).limit(30);
 if(error){$('#articleGrid').textContent='تعذر تحميل المواد المنشورة حالياً.';return;}
 articles=data||[];render();
}
function render(){
 const q=$('#searchInput').value.toLowerCase();
 const arr=articles.filter(a=>!q||(a.title+' '+(a.summary||'')+' '+(a.body||'')+' '+(a.categories?.name||'')).toLowerCase().includes(q));
 $('#articleGrid').innerHTML=arr.map(a=>{const cover=a.cover_image_path?C.storage.from('health-media').getPublicUrl(a.cover_image_path).data.publicUrl:'';return `<article class="article" data-id="${a.id}">${cover?`<img class="article-cover" src="${esc(cover)}" alt="${esc(a.title)}" loading="lazy">`:''}<div class="article-content"><span>${esc(a.categories?.name||'توعية صحية')} · ${fmt(a.published_at)}</span><h3>${esc(a.title)}</h3><p>${esc(a.summary||'اقرأ المادة التوعوية كاملة.')}</p><small class="read-more">اقرأ المزيد ←</small></div></article>`}).join('');
 $('#emptyNote').hidden=arr.length>0;
 document.querySelectorAll('.article[data-id]').forEach(el=>el.onclick=()=>{const a=articles.find(x=>String(x.id)===el.dataset.id);if(!a)return;alert(a.title+'\\n\\n'+a.body);C.from('article_views').insert({article_id:a.id});});
}
$('#searchInput').oninput=render;$('#year').textContent=new Date().getFullYear();init();