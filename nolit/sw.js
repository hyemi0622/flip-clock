/* 한 번 받은 포스터와 사진은 이 기기에 저장해두고 다음부터 바로 보여준다. 화면 파일과 기록은 건드리지 않는다 */
const BOX='nolit-img',MAX=800,busy=new Map();
const HOST=/^https:\/\/((www\.)?kopis\.or\.kr\/|(upload|thumb)\.wikimedia\.org\/|is\d-ssl\.mzstatic\.com\/|image\.yes24\.com\/|s4\.anilist\.co\/|hyemi0622\.github\.io\/flip-clock\/nolit\/ex\/)/,OWN=/^https:\/\/[\w.-]+\.firebaseio\.com\/nolit\/[^/]+\/ph\/\w+\/s\.json$/;
addEventListener('install',()=>skipWaiting());
addEventListener('activate',e=>e.waitUntil(clients.claim()));
async function keep(url,res){try{if(OWN.test(url)&&(!res.ok||await res.clone().text()==='null')||!res.ok&&res.type!=='opaque')return;const c=await caches.open(BOX);await c.put(url,res.clone());const k=await c.keys();for(const r of k.slice(0,Math.max(0,k.length-MAX)))await c.delete(r)}catch{}}
async function get(req,ev){const url=req.url,hit=await caches.open(BOX).then(c=>c.match(url)).catch(()=>null);if(hit&&!(hit.type==='opaque'&&req.mode==='cors'))return hit;
 /* 여러 칸이 같은 포스터를 찾으면 한 번만 받는다 */
 const key=req.mode+url;if(!busy.has(key)){/* 화면을 닫거나 새로 열어도 받던 것은 끝까지 받는다 */
 const p=fetch(url,{mode:req.mode==='cors'?'cors':'no-cors',credentials:'omit',referrerPolicy:'no-referrer'});busy.set(key,p);ev.waitUntil(p.then(r=>keep(url,r)).catch(()=>{}).finally(()=>busy.delete(key)))}
 return (await busy.get(key)).clone()}
addEventListener('fetch',e=>{const r=e.request;if(r.method==='GET'&&(r.destination==='image'&&HOST.test(r.url)||OWN.test(r.url)))e.respondWith(get(r,e))});
