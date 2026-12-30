/* 놀잇장. 주소의 room이 기록을 담는 칸이고, v로 어느 화면을 보여줄지 고른다. */
const q=new URLSearchParams(location.search),$=i=>document.getElementById(i),ver=new URL(import.meta.url).search;
const DB='https://cs-study-c3e90-default-rtdb.firebaseio.com',ROOM=/^\w{20,64}$/.test(q.get('room')||'')?q.get('room'):'',VIEW=q.get('v')||'all';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),pad=n=>String(n).padStart(2,'0'),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const P={left:'M10 3 5 8l5 5',right:'m6 3 5 5-5 5',plus:'M8 3v10M3 8h10',x:'m4 4 8 8M12 4l-8 8'},ib=(p,l,a,i='')=>`<button type="button" class="ib" aria-label="${l}" data-a="${a}" data-i="${i}"><svg viewBox="0 0 16 16"><path d="${P[p]}"/></svg></button>`;
const CAT={show:'공연',movie:'영화',travel:'여행',date:'데이트',food:'맛집',cafe:'카페',book:'독서',hobby:'취미',photo:'사진'},ORD=['travel','show','movie','date','food','cafe','book','hobby','photo'],DOW='일월화수목금토';
const KIND=['입은 것','먹은 것','산 것','풍경'],TINT=['#4c566d','#7d8c96','#8a5a5a','#8f8a80','#6d6a7c','#5d7468','#7a6258','#58727a'];
const iso=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`,at=d=>new Date(d+'T00:00'),dw=d=>DOW[at(d).getDay()],md=d=>`${+d.slice(5,7)}월 ${+d.slice(8)}일`,span=(a,b)=>Math.round((at(b)-at(a))/864e5),left=d=>span(iso(),d),shift=(d,n)=>{const x=at(d);x.setDate(x.getDate()+n);return iso(x)};
const num=v=>+String(v??'').replace(/\D/g,'')||0,won=n=>n.toLocaleString('ko-KR')+'원',star=n=>n?'★'.repeat(n):'';

/* 기록 칸: [이름, 1이면 한 줄 다 쓰기, 입력 종류] */
const ME=['입은 것',['겉옷','상의','하의','신발','가방','액세서리',['오늘의 코디 한 줄',1]]],EAT=['먹은 것',['식당','메뉴','누구랑','먹은 값',['맛은 어땠나',1]]],BUY=['산 것',['굿즈','굿즈 값',['득템 이야기',1]]];
const FORM={
 show:[['후기',['기분','날씨',['좋았던 장면',1],['기억나는 넘버·대사',1],'좌석 시야','또 볼까']],['기본',['장르','장소','좌석',['시간',0,'time'],['끝난 시간',0,'time'],'러닝타임',['캐스트',1],'회차','함께','예매처','티켓 값']],ME,EAT,BUY],
 movie:[['후기',['기분','날씨',['좋았던 장면',1],['기억나는 대사',1],'또 볼까','추천할 사람']],['기본',['장소','좌석',['시간',0,'time'],'상영 방식','감독','배우','함께','티켓 값']],ME,EAT,BUY],
 travel:[['후기',['기분','날씨',['제일 좋았던 곳',1],['다음에 간다면',1]]],['교통',['교통편','편명·열차','출발지','도착지',['출발',0,'time'],['도착',0,'time'],'좌석','예약번호','함께','교통비']],['숙소',['숙소 이름','숙소 위치',['체크인',0,'time'],['체크아웃',0,'time'],'숙소 값','숙소 별점']],ME,EAT,BUY],
 etc:[['후기',['기분','날씨',['기억하고 싶은 것',1]]],['기본',['장소',['시간',0,'time'],'함께','쓴 돈']],ME,EAT,BUY]};

/* ---- 저장 ---- */
let D={},live=false,write=null,E=[],tmp=null,dirty=false;
const KINDS=['e','wish','pack','set'],photos={};
const say=t=>{const n=$('toast');n.textContent=t;n.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>n.classList.remove('on'),2600)};
const list=k=>Object.entries(D[k]||{}).map(([id,v])=>({...v,id}));
function load(d){D=d||{};E=list('e').filter(e=>/^\d{4}-\d{2}-\d{2}$/.test(e.d||'')&&e.t).map(e=>({...e,x:e.x||{},ph:Object.values(e.ph||{}),end:e.cat==='travel'?(e.end>e.d?e.end:e.d):undefined}))}
/* 빈 값은 저장하지 않는다. 데이터베이스가 받지 않는다 */
const clean=v=>v&&typeof v==='object'?Object.fromEntries(Object.entries(v).filter(([,x])=>x!==undefined&&x!==null&&x!=='').map(([k,x])=>[k,clean(x)])):v;
async function save(kind,id,v){
 v=v&&clean(v);
 if(ROOM){if(!write)throw Error('offline');await Promise.race([write(`${kind}/${id}`,v||null),new Promise((_,no)=>setTimeout(()=>no(Error('slow')),12000))]);return}
 const all=JSON.parse(localStorage.getItem('nolit-v1')||'{}');all[kind]??={};if(v)all[kind][id]=v;else delete all[kind][id];localStorage.setItem('nolit-v1',JSON.stringify(all));if(kind!=='ph'){load(all);draw()}}
const put=(k,id,v)=>save(k,id,v).then(()=>true,e=>{console.error(e);say('저장하지 못했어요. 인터넷 연결을 확인해주세요');return false});
async function connect(){
 if(!ROOM){try{load(JSON.parse(localStorage.getItem('nolit-v1')||'{}'))}catch{}live=true;addEventListener('storage',e=>{if(e.key==='nolit-v1'){load(JSON.parse(e.newValue||'{}'));draw()}});return draw()}
 try{const V='https://www.gstatic.com/firebasejs/12.0.0/firebase-',[a,d]=await Promise.all([import(V+'app.js'),import(V+'database.js')]),db=d.getDatabase(a.initializeApp({databaseURL:DB})),got={};let stops=null,timer;
  write=(p,v)=>{d.goOnline(db);return d.set(d.ref(db,`nolit/${ROOM}/${p}`),v)};
  const on=()=>{if(stops)return;d.goOnline(db);stops=KINDS.map(k=>d.onValue(d.ref(db,`nolit/${ROOM}/${k}`),s=>{got[k]=s.val()||{};if(KINDS.every(x=>got[x])){load({...got});live=true;draw()}},()=>message('기록을 불러오지 못했어요. 위젯 주소를 확인해주세요')))},off=()=>{if(!stops||$('dlg').open)return;stops.forEach(f=>f());stops=null;d.goOffline(db)};
  const watch=()=>{clearTimeout(timer);if(document.hidden)timer=setTimeout(off,60000);else on()};document.addEventListener('visibilitychange',watch);on();watch()}
 catch(e){console.error(e);message('연결하지 못했어요. 새로고침해주세요')}}
const message=t=>{$('app').innerHTML=`<p class="wait">${esc(t)}</p>`};
/* 사진은 무거워서 보일 때 하나씩 받는다 */
async function photo(id){if(!/^\w{4,40}$/.test(id))return '';return photos[id]??=ROOM?fetch(`${DB}/nolit/${ROOM}/ph/${id}/s.json`).then(r=>r.json()).catch(()=>''):Promise.resolve(JSON.parse(localStorage.getItem('nolit-v1')||'{}').ph?.[id]?.s||'')}
const seer=new IntersectionObserver(L=>L.forEach(async o=>{if(!o.isIntersecting)return;const n=o.target;seer.unobserve(n);const s=await photo(n.dataset.ph);if(/^data:image\/(webp|png|jpeg);base64,/.test(s||''))n.src=s;else delete photos[n.dataset.ph]}),{rootMargin:'300px'});
/* KOPIS 포스터 원본은 아주 커서, 보이는 것만 두 장씩 받아 작게 줄여 그린다 */
const small={},jobs=[];let running=0;
const pump=()=>{while(running<2&&jobs.length){running++;jobs.shift()().finally(()=>{running--;pump()})}};
const shrink=u=>small[u]??=new Promise(ok=>{jobs.push(async()=>{try{const i=new Image();i.src=u;await i.decode();const k=Math.min(1,340/i.naturalWidth),c=document.createElement('canvas');c.width=i.naturalWidth*k;c.height=i.naturalHeight*k;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(i,0,0,c.width,c.height);small[u]=c;ok(c)}catch{delete small[u];ok(null)}});pump()});
const paint=(n,c)=>{if(c){n.width=c.width;n.height=c.height;n.getContext('2d').drawImage(c,0,0)}};
const eye=new IntersectionObserver(L=>L.forEach(async o=>{if(!o.isIntersecting)return;eye.unobserve(o.target);paint(o.target,await shrink(o.target.dataset.po))}));
const fill=root=>{root.querySelectorAll('img[data-ph]:not([src])').forEach(n=>seer.observe(n));root.querySelectorAll('canvas[data-po]').forEach(n=>{const c=small[n.dataset.po];c instanceof HTMLCanvasElement?paint(n,c):eye.observe(n)})};
const img=(id,alt='')=>`<img data-ph="${esc(id)}" alt="${esc(alt)}">`;

/* ---- 조각 ---- */
const isP=e=>e.cat==='show'||e.cat==='movie',isT=e=>isP(e)||e.cat==='travel',lbl=e=>e.cat==='show'&&e.x.장르||CAT[e.cat]||'기록';
const safe=u=>/^https:\/\/(www\.)?kopis\.or\.kr\/[\w./-]+$/.test(u||'')?u:'',tint=t=>{let h=7;for(const c of String(t))h=h*31+c.codePointAt(0)>>>0;return TINT[h%TINT.length]};
const po=e=>{const u=safe(e.pi);return `<div class="po ${e.t.length%2?'v':''}" style="--k:${tint(e.t)}">${/^ph:/.test(e.pi||'')?img(e.pi.slice(3)):u?`<canvas data-po="${u}"></canvas>`:''}<span>${esc(e.t)}</span></div>`};
const pic=e=>isP(e)?po(e):e.ph?.[0]&&e.cat!=='travel'?img(e.ph[0].i):`<span class="tag">${esc(lbl(e))}</span>`;
const sub=e=>e.cat==='travel'?(e.x.출발지||e.x.도착지?`${e.x.출발지||''} → ${e.x.도착지||''}`:'여행'):[e.x.시간,e.x.장소].filter(Boolean).join(' · ')||(e.r?star(e.r):CAT[e.cat]);
const wear=e=>['겉옷','상의','하의','신발','가방','액세서리'].map(k=>e.x[k]).filter(Boolean).join(', '),ate=e=>[e.x.식당,e.x.메뉴].filter(Boolean).join(' · ');
const cost=(e,k)=>k==='tk'?(isP(e)?num(e.x['티켓 값']):0):k==='mv'?num(e.x.교통비)+num(e.x['숙소 값']):k==='eat'?num(e.x['먹은 값'])+(['food','cafe'].includes(e.cat)?num(e.x['쓴 돈']):0):num(e.x['굿즈 값']);
const byDate=(a,b)=>b.d.localeCompare(a.d)||(b.x.시간||'').localeCompare(a.x.시간||''),on=d=>E.filter(e=>e.d===d||e.end&&e.d<=d&&d<=e.end).sort((a,b)=>ORD.indexOf(a.cat)-ORD.indexOf(b.cat)||(a.x.시간||'').localeCompare(b.x.시간||'')),by=i=>E.find(e=>e.id===i);
const row=e=>`<button class="row" data-a="open" data-i="${esc(e.id)}">${pic(e)}<div><b>${esc(e.t)}</b><small>${esc(sub(e))}</small></div></button>`;
function ticket(e,tag='button'){const x=e.x,n=left(e.d),a=tag==='button'?`data-a="open" data-i="${esc(e.id)}"`:'',when=`${md(e.d)} ${dw(e.d)}요일`;
 if(e.cat==='travel')return `<${tag} class="tk ri" ${a}><div class="in"><div class="top"><small>${esc(e.t)}</small><small>${esc(x['편명·열차']||'')}</small></div><div class="wy"><div><b>${esc(x.출발||'--:--')}</b><strong>${esc(x.출발지||'출발지')}</strong></div><span>${esc(x.교통편||'이동')}</span><div><b>${esc(x.도착||'--:--')}</b><strong>${esc(x.도착지||'도착지')}</strong></div></div></div><div class="no"><div><small>날짜</small><b>${when}</b></div><div><small>좌석</small><b>${esc(x.좌석||'미정')}</b></div><div><small>함께</small><b>${esc(x.함께||'혼자')}</b></div><div><small>일정</small><b>${e.end>e.d?`${span(e.d,e.end)}박 ${span(e.d,e.end)+1}일`:'당일'}</b></div></div></${tag}>`;
 if(e.cat==='movie')return `<${tag} class="tk mv" ${a}><div class="in">${po(e)}</div><div class="no"><b>${esc(e.t)}</b>${when} ${esc(x.시간||'')}<br>${esc(x.장소||'극장 미정')}<br>${esc(x.좌석||'좌석 미정')}</div></${tag}>`;
 return `<${tag} class="tk sh" ${a}>${po(e)}<div class="in"><small>${esc(lbl(e))}${x.회차?` · ${esc(x.회차)}`:''}</small><b>${esc(e.t)}</b><p><b>${when} ${esc(x.시간||'')}</b><br>${esc(x.장소||'장소 미정')}${x.캐스트?`<br><small class="cl">${esc(x.캐스트)}</small>`:''}</p></div><div class="no"><small>좌석</small><b>${esc(x.좌석||'미정').replace(' ','<br>')}</b>${n>0?`<span class="dd">D-${n}</span>`:e.r?`<span class="sr" aria-label="${e.r}점">${star(e.r)}</span>`:''}</div></${tag}>`}

/* ---- 화면 ---- */
let chosen=false,y=+iso().slice(0,4),mo=+iso().slice(5,7),sel=iso(),flt='all',bf='전체',trip='',td=0,yr=false;
const key=()=>`${y}-${pad(mo)}`,uq=l=>[...new Set(l.filter(Boolean).flatMap(v=>v.split(', ')))].join(', ');
const S={
cal(n){const days=new Date(y,mo,0).getDate(),s=new Date(y,mo-1,1).getDay();let h='<span></span>'.repeat(s);
 for(let i=1;i<=days;i++){const d=`${key()}-${pad(i)}`,a=on(d),tr=a.find(e=>e.cat==='travel'),L=a.filter(e=>e!==tr),top=L.find(isP)||L.find(e=>e.ph[0])||L[0]||tr;
  h+=`<button class="day ${a.length?'has':''} ${d===iso()?'today':''} ${d===sel?'sel':''}" data-a="day" data-i="${d}" aria-label="${md(d)} ${a.map(e=>esc(e.t)).join(', ')}">${tr?`<u class="${d===tr.d?'s':''} ${d===tr.end?'e':''}"></u>`:''}<i>${i}</i>${top?pic(top)+`<b>${esc(tr&&d===tr.d?tr.t:top.t)}</b>`:''}${L.length>1?`<em>+${L.length-1}</em>`:''}</button>`}
 n.innerHTML=`<div class="head"><b>${y}년 ${mo}월</b>${E.some(e=>e.ex)?'<button class="pill" data-a="noex">예시 지우기</button>':''}${ib('left','이전 달','prev')}${ib('right','다음 달','next')}</div><div class="g7 dow">${[...DOW].map(x=>`<span>${x}</span>`).join('')}</div><div class="g7">${h}</div>`},
today(n){const a=on(sel),tr=a.find(e=>e.cat==='travel'),L=a.filter(e=>e!==tr),m=a.find(e=>isP(e)&&e.m)||a.find(e=>e.m),F=[['입은 것',uq(L.map(wear))||uq(a.map(wear))],['먹은 것',uq(a.map(ate))],['산 것',uq(a.map(e=>e.x.굿즈))],['날씨',uq(a.map(e=>e.x.날씨))]].filter(f=>f[1]);
 n.innerHTML=`<div class="head"><b>${md(sel)} ${dw(sel)}요일</b>${ib('plus','기록하기','add')}</div>`+(tr?row(tr)+(L.length?`<div class="kids">${L.map(row).join('')}</div>`:''):L.map(row).join('')||'<div class="none">아직 기록이 없어요.<br>+를 눌러 남겨보세요.</div>')+(F.length?`<dl class="facts">${F.map(f=>`<dt>${f[0]}</dt><dd>${esc(f[1])}</dd>`).join('')}</dl>`:'')+(m?`<p class="memo">${esc(m.m)}</p>`:'')},
tickets(n){const G=[['show','공연·전시'],['travel','기차·비행기'],['movie','영화']];
 n.innerHTML=`<div class="bar2">${[['all','전체'],...G].map(([k,t])=>`<button class="pill ${flt===k?'on':''}" data-a="flt" data-i="${k}">${t}</button>`).join('')}<button class="pill go" data-a="addt">티켓 넣기</button></div>`+(G.filter(g=>flt==='all'||flt===g[0]).map(([k,t])=>{const L=E.filter(e=>e.cat===k).sort(byDate),m=k==='movie'?4:2;return L.length?`${flt==='all'?`<h3>${t}${L.length>m?`<button data-a="flt" data-i="${k}">${L.length}장 모두 보기</button>`:''}</h3>`:''}<div class="tks ${k==='movie'?'m':''}">${L.slice(0,flt==='all'?m:999).map(e=>ticket(e)).join('')}</div>`:''}).join('')||'<div class="card none">아직 티켓이 없어요. 공연이나 여행을 기록하면 티켓이 생겨요.</div>')+'<p class="src">공연 정보 출처: (재)예술경영지원센터 공연예술통합전산망(www.kopis.or.kr)</p>'},
photos(n){const A=E.flatMap(e=>e.ph.map(p=>({...p,e}))).sort((a,b)=>byDate(a.e,b.e)),L=A.filter(p=>bf==='전체'||p.c===bf);
 n.innerHTML=`<div class="bar2">${['전체',...KIND].map(c=>`<button class="pill ${bf===c?'on':''}" data-a="bf" data-i="${c}">${c}</button>`).join('')}<button class="pill go" data-a="addp">사진 넣기</button></div><div class="card"><div class="bd">${L.map(p=>`<button data-a="open" data-i="${esc(p.e.id)}">${img(p.i,p.t)}<b>${esc(p.t)}</b><small>${md(p.e.d)}${p.e.cat==='photo'?'':' · '+esc(p.e.t)}</small></button>`).join('')||'<div class="none" style="grid-column:1/-1">옷, 음식, 굿즈 사진을 넣으면 배경을 지워서 모아둬요.</div>'}</div></div>`},
wish(n){const L=list('wish').sort((a,b)=>(a.d||'9').localeCompare(b.d||'9'));n.innerHTML=`<div class="head"><b>보고 싶은 것</b>${ib('plus','보고 싶은 것 넣기','addw')}</div>`+(L.map(w=>{const k=w.d?left(w.d):null;return `<div class="li row" style="border-radius:0">${po(w)}<div><b>${esc(w.t)}</b><small>${[w.g,w.d&&`${w.k||'예매'} ${md(w.d)} ${w.h||''}`].filter(Boolean).map(esc).join(' · ')}</small></div>${k!==null&&k>=0?`<span class="dd">${k?`D-${k}`:'오늘'}</span>`:''}${ib('x',`${esc(w.t)} 빼기`,'delw',esc(w.id))}</div>`}).join('')||'<div class="none">보고 싶은 공연이랑 예매일을 적어두세요.</div>')},
pack(n){const L=list('pack').sort((a,b)=>(a.n||0)-(b.n||0));n.innerHTML=`<div class="head"><b>준비물</b>${L.some(p=>p.on)?'<button class="pill" data-a="unpk">체크 모두 풀기</button>':''}<small>${L.filter(p=>p.on).length} / ${L.length}</small></div><div class="two2">${L.map(p=>`<div class="li pk"><button class="ck ${p.on?'on':''}" aria-pressed="${!!p.on}" data-a="pk" data-i="${esc(p.id)}">${esc(p.t)}</button>${ib('x',`${esc(p.t)} 빼기`,'delk',esc(p.id))}</div>`).join('')}</div><form class="addp" id="pf2"><input id="pn" maxlength="24" autocomplete="off" aria-label="준비물" placeholder="준비물 적기"><button class="pill">넣기</button></form>`},
trip(n){const T=E.filter(e=>e.cat==='travel').sort((a,b)=>a.d.localeCompare(b.d)),e=T.find(e=>e.id===trip)||T.filter(e=>e.d<=iso()).at(-1)||T[0];
 if(!e){n.innerHTML=`<div class="head"><b>여행 기록</b>${ib('plus','여행 넣기','addr')}</div><div class="none">아직 여행이 없어요.<br>+를 눌러 남겨보세요.</div>`;return}
 trip=e.id;const c=span(e.d,e.end)+1;td=Math.min(td,c-1);const d=shift(e.d,td);
 const L=[...E.filter(x=>x.cat!=='travel'&&x.d===d).map(x=>[x.x.시간||'',lbl(x),x.t,x.x.장소||(x.x['쓴 돈']?won(num(x.x['쓴 돈'])):''),x.id]),...(td||!(e.x.출발지||e.x.도착지)?[]:[[e.x.출발||'','이동',`${e.x.출발지||''} → ${e.x.도착지||''}`,e.x['편명·열차']||'',e.id]]),...(td||!e.x['숙소 이름']?[]:[[e.x.체크인||'','숙소',e.x['숙소 이름'],'체크인',e.id]])].sort((p,q)=>(p[0]||'99').localeCompare(q[0]||'99'));
 n.innerHTML=`<div class="head"><b>여행 기록</b>${T.length>1?ib('left','이전 여행','tp')+ib('right','다음 여행','tn'):''}${ib('plus','여행 넣기','addr')}</div><button class="trip" data-a="open" data-i="${esc(e.id)}"><b>${esc(e.t)}</b><small>${md(e.d)}${c>1?` - ${md(e.end)} · ${c-1}박 ${c}일`:' · 당일치기'}${cost(e,'mv')?` · 교통이랑 숙소 ${won(cost(e,'mv'))}`:''}</small></button>${c>1?`<div class="tabs">${Array.from({length:c},(_,k)=>`<button class="pill ${k===td?'on':''}" data-a="td" data-i="${k}">${k+1}일차</button>`).join('')}</div>`:''}${L.map(l=>`<button class="line" data-a="open" data-i="${esc(l[4])}"><time>${esc(l[0])}</time><span class="tag">${esc(l[1])}</span><div><b>${esc(l[2])}</b><small>${esc(l[3])}</small></div></button>`).join('')||'<div class="none">이 날은 아직 기록이 없어요.</div>'}${e.x[`${td+1}일차`]?`<p class="memo">${esc(e.x[`${td+1}일차`])}</p>`:''}`},
recap(n){const M=E.filter(e=>e.d.startsWith(yr?String(y):key())&&e.d<=iso()),B=[['티켓','tk'],['교통·숙소','mv'],['먹은 것','eat'],['굿즈','buy']].map(([t,k])=>[t,M.reduce((s,e)=>s+cost(e,k),0)]),mx=Math.max(1,...B.map(b=>b[1]));
 const top=f=>{const c={};M.filter(e=>e.cat==='show').flatMap(f).filter(Boolean).forEach(v=>c[v]=(c[v]||0)+1);return Object.entries(c).sort((a,b)=>b[1]-a[1])[0]},F=[['자주 본 배우',top(e=>(e.x.캐스트||'').replace(/ 등$/,'').split(',').map(v=>v.trim()))],['자주 간 극장',top(e=>[e.x.장소])],['또 본 공연',top(e=>[e.t])]].filter(f=>f[1]?.[1]>1),c=k=>M.filter(e=>e.cat===k).length;
 n.innerHTML=`<div class="head"><b>${yr?y+'년':mo+'월'} 리캡</b><button class="pill ${yr?'':'on'}" data-a="yr" data-i="">월</button><button class="pill ${yr?'on':''}" data-a="yr" data-i="1">년</button>${ib('left','이전','prev')}${ib('right','다음','next')}</div>`+(M.length?`<div class="nums"><div><b>${c('show')}</b><small>공연·전시</small></div><div><b>${c('movie')}</b><small>영화</small></div><div><b>${c('travel')}</b><small>여행</small></div></div>${B.map(b=>`<div class="bar" style="--w:${b[1]/mx*100}%"><span>${b[0]}</span><i></i><span>${won(b[1])}</span></div>`).join('')}<p class="memo">노는 데 <b>${won(B.reduce((s,b)=>s+b[1],0))}</b> 썼어요.</p>${F.length?`<dl class="facts" style="border:0">${F.map(f=>`<dt>${f[0]}</dt><dd>${esc(f[1][0])} · ${f[1][1]}번</dd>`).join('')}</dl>`:''}`:`<div class="none">${yr?'이 해는':'이 달은'} 아직 비어 있어요.</div>`)}};
const LAY={cal:['calendar',['cal','today']],tickets:['tickets',['tickets'],1],photos:['collection',['photos'],1],lists:['wish & packing',['wish','pack']],trip:['trip & recap',['trip','recap']]};
if(LAY[VIEW])document.documentElement.classList.add('one');
function build(){const V=LAY[VIEW]?[VIEW]:Object.keys(LAY);$('app').innerHTML=V.map(k=>{const[t,L,bare]=LAY[k];return (LAY[VIEW]?'':`<h2>${esc(t)}</h2>`)+(bare?`<section id="s-${L[0]}"></section>`:`<div class="two">${L.map(s=>`<section class="card" id="s-${s}"></section>`).join('')}</div>`)}).join('')}
const show=(...k)=>k.forEach(s=>{const n=$('s-'+s);if(n){S[s](n);fill(n)}});
function draw(){if(!live)return;if(!chosen){const d=E.map(e=>e.d).filter(d=>d<=iso()&&d.startsWith(key())).sort().at(-1);sel=on(iso()).length||!d?iso():d}if(!$('app').querySelector('section'))build();const typing=document.activeElement?.id==='pn'?$('pn').value:null;show(...Object.keys(S));if(typing!==null&&$('pn')){$('pn').value=typing;$('pn').focus()}}

/* ---- 마우스 올리면 상세 ---- */
const pop=$('pop'),hidePop=()=>pop.classList.remove('on');
function showPop(b){const a=on(b.dataset.i);if(!a.length||!matchMedia('(hover:hover)').matches||$('dlg').open)return hidePop();
 pop.innerHTML=[...a.filter(isP),...a.filter(e=>!isP(e)&&e.cat!=='date')].slice(0,3).map(e=>{const x=e.x,F=isP(e)?[['시간',x.시간],['장소',x.장소],['좌석',x.좌석],['출연',x.캐스트||x.배우],['옷',wear(e)],['식사',ate(e)]]:e.cat==='travel'?[['이동',sub(e)],['좌석',x.좌석],['숙소',x['숙소 이름']]]:[['시간',x.시간],['장소',x.장소],['메뉴',x.메뉴]];return `<div class="pi ${isP(e)?'':'n'}">${isP(e)?po(e):''}<div><small>${esc(lbl(e))} ${star(e.r)}</small><b>${esc(e.t)}</b><dl>${F.filter(f=>f[1]).map(f=>`<dt>${f[0]}</dt><dd>${esc(f[1])}</dd>`).join('')}</dl>${e.m?`<p>${esc(e.m)}</p>`:''}</div></div>`}).join('');fill(pop);
 if(!pop.innerHTML)return hidePop();const r=b.getBoundingClientRect(),w=320,h=pop.offsetHeight;pop.style.left=(r.right+w+18<innerWidth?r.right+8:Math.max(8,r.left-w-8))+'px';pop.style.top=Math.max(8,Math.min(r.top,innerHeight-h-8))+'px';pop.classList.add('on')}
document.addEventListener('mouseover',e=>{const b=e.target.closest?.('.day');b?showPop(b):hidePop()});document.addEventListener('mouseleave',hidePop);addEventListener('scroll',hidePop,{passive:true});

/* ---- 기록 창 ---- */
const dlg=$('dlg'),modal=(t,b,a,id='',del='')=>{hidePop();dirty=false;dlg.innerHTML=`<div class="dh"><b>${esc(t)}</b>${ib('x','닫기','close')}</div><div class="dc">${b}</div><div class="dfoot">${del}<button type="button" class="pill go" data-a="${a}" data-i="${esc(id)}">저장</button></div>`;fill(dlg);if(!dlg.open)dlg.showModal();dlg.focus();dlg.scrollTop=0};
const stars=()=>dlg.querySelectorAll('.st button').forEach((b,i)=>b.classList.toggle('on',i<tmp.r)),upl=(id,t)=>`<label class="pill up">${t}<input type="file" accept="image/*" id="${id}"></label>`;
const cuts=()=>{$('cuts').innerHTML=tmp.ph.map((p,i)=>`<span>${p.s?`<img src="${p.s}" alt="${esc(p.t)}">`:img(p.i,p.t)}${ib('x',`${esc(p.t)} 빼기`,'delp',i)}</span>`).join('');fill($('cuts'))};
const kinds=k=>`<select id="cc">${KIND.map(c=>`<option ${c===k?'selected':''}>${c}</option>`).join('')}</select>`;
function field(l,x){const[k,w,t]=[].concat(l);return `<label class="${w?'w':''}">${k}<input data-k="${k}" ${t?`type="${t}"`:''} maxlength="300" value="${esc(x[k])}" ${/ 값$|교통비|쓴 돈/.test(k)?'inputmode="numeric"':''}></label>`}
function panels(cat,e){let F=FORM[cat]||FORM.etc;const x=e.x;if(cat==='travel'){const c=e.d?Math.min(14,span(e.d,e.end)+1):1;F=[F[0],F[1],F[2],['일정',Array.from({length:c},(_,i)=>[`${i+1}일차`,1])],...F.slice(3)]}
 return `<div class="tabs" id="ptab">${[...F.map(f=>f[0]),'사진'].map((t,i)=>`<button type="button" class="pill ${i?'':'on'}" data-a="pt" data-i="${i}">${t}</button>`).join('')}</div><div class="pan" id="pan">${F.map(([,L],i)=>`<section class="${i?'':'on'}">${i?'':`<div class="w st">${[1,2,3,4,5].map(n=>`<button type="button" data-a="star" data-i="${n}" aria-label="별 ${n}개">★</button>`).join('')}</div><label class="w">후기<textarea id="note" maxlength="4000" placeholder="어땠는지 적어보세요">${esc(e.m)}</textarea></label>`}${L.map(l=>field(l,x)).join('')}</section>`).join('')}<section>${photoForm(isP({cat}))}</section></div>`}
const photoForm=p=>`<p class="w hint" id="cmsg">사진을 고르면 배경을 지워서 넣어요. 처음 한 번은 조금 걸려요.</p><label>사진 이름<input id="ct" maxlength="20" placeholder="예) 오늘 산 배지"></label><label>종류${kinds('산 것')}</label><label>배경<select id="cb"><option value="1">지우기</option><option value="">그대로 두기</option></select></label><div class="w">${upl('cf','사진 고르기')} ${p?upl('pf','포스터 직접 넣기'):''}</div><div class="w cuts" id="cuts"></div>`;
function wire(){stars();cuts();const msg=t=>{if($('cmsg'))$('cmsg').textContent=t},mine=tmp;
 $('cf').onchange=async ev=>{const f=ev.target.files[0];if(!f)return;ev.target.value='';dirty=true;tmp.busy=1;const wipe=$('cb').value;msg(wipe?'배경을 지우는 중이에요.':'사진을 넣는 중이에요.');try{const m=await import('./cut.js'+ver),r=wipe?await m.cut(f):{s:m.pack(await m.shrink(f,480)),ok:1};if(tmp!==mine)return;tmp.ph.push({i:uid(),s:r.s,t:$('ct').value.trim()||$('cc').value,c:$('cc').value});$('ct').value='';cuts();msg(!wipe?'사진을 넣었어요. 저장을 눌러주세요.':r.ok?'배경을 지웠어요. 어색하면 빼고 그대로 두기로 다시 넣어보세요.':'배경을 지우지 못해서 사진 그대로 넣었어요.')}catch(e){console.error(e);msg('이 사진은 열 수 없어요. JPG나 PNG로 넣어주세요.')}finally{mine.busy=0}};
 if($('pf'))$('pf').onchange=async ev=>{const f=ev.target.files[0];if(!f)return;ev.target.value='';dirty=true;try{const m=await import('./cut.js'+ver);tmp.newpi=m.pack(await m.shrink(f,560));msg('포스터를 넣었어요. 저장을 눌러주세요.')}catch{msg('이 사진은 열 수 없어요. JPG나 PNG로 넣어주세요.')}}}
const dates=(cat,d,e)=>`<label>${cat==='travel'?'가는 날':'날짜'}<input id="nd" type="date" required value="${d}"></label>${cat==='travel'?`<label>오는 날<input id="ne" type="date" value="${e||d}"></label>`:''}`;
function openE(e){tmp={r:e.r||0,ph:e.ph.map(p=>({...p})),pi:e.pi,cat:e.cat,id:e.id};
 modal(lbl(e)+' 기록',(isT(e)?ticket(e,'div'):'')+`<div class="pan top"><section class="on"><label class="w">제목<input id="nt" maxlength="80" value="${esc(e.t)}"></label>${dates(e.cat,e.d,e.end)}</section></div>`+panels(e.cat,e),'save',e.id,`<button type="button" class="del" data-a="del" data-i="${esc(e.id)}">기록 지우기</button>`);wire()}
let cats=['show','movie','travel','date','food','cafe','book','hobby'];
function add(cat='show',d=chosen?sel:iso(),t=''){tmp={r:0,ph:[],cat,isNew:1};
 modal('기록하기',`<div class="tabs">${cats.map(k=>`<button type="button" class="pill ${k===cat?'on':''}" data-a="cat" data-i="${k}">${CAT[k]}</button>`).join('')}</div><div class="pan top"><section class="on">${dates(cat,d)}<label class="w">제목<input id="nt" maxlength="80" autocomplete="off" value="${esc(t)}" placeholder="${cat==='show'?'공연 이름을 적으면 포스터를 찾아요':'무엇을 했나요'}"></label></section></div><div class="res" id="res"></div>${panels(cat,{x:{},m:''})}`,'save','new');wire();if(cat==='show')finder(()=>$('nd').value)}
/* 공연 찾기: KOPIS. 본 날짜 앞뒤 15일 안에 하던 공연을 이름으로 찾는다 */
const GEN=[['뮤지컬','뮤지컬'],['연극','연극'],['대중음악','콘서트'],['클래식','클래식'],['국악','국악'],['무용','무용'],['서커스','서커스·마술']],gen=g=>GEN.find(x=>g.includes(x[0]))?.[1]||g,name=t=>t.replace(/\s*\[[^\]]*\]$/,'');
const api=()=>{const u=D.set?.main?.kopis||'';return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u)?u:''},ask=async p=>{const r=await(await fetch(api()+'?'+new URLSearchParams(p),{signal:AbortSignal.timeout(20000)})).json();if(r.error)throw Error(r.error);return r.items||[]};
let hits=[];
function finder(day){let timer,turn=0;const go=()=>{clearTimeout(timer);tmp.pk=null;const w=$('nt').value.trim(),me=++turn;if(w.length<2||!api()){$('res').innerHTML='';return}
  timer=setTimeout(async()=>{$('res').innerHTML='<p class="hint">찾는 중이에요.</p>';try{const L=await ask({q:w,d:day()||iso()});if(me!==turn||!$('res'))return;const on=(day()||'').replace(/-/g,'.'),far=f=>!on||f.from<=on&&on<=f.to?0:1;L.sort((a,b)=>far(a)-far(b));hits=L;$('res').innerHTML=L.slice(0,20).map((f,i)=>`<button type="button" class="row" data-a="pick" data-i="${i}">${po({t:name(f.title),pi:f.poster.replace(/^http:\/\/(www\.)?/,'https://')})}<div><b>${esc(f.title)}</b><small>${esc([gen(f.genre),f.place,`${f.from.slice(5)} - ${f.to.slice(5)}`].join(' · '))}</small></div></button>`).join('')||'<p class="hint">이 날짜 무렵에는 없어요. 날짜를 확인하거나, 그대로 적고 포스터를 직접 넣어도 돼요.</p>';fill($('res'))}catch(e){console.error(e);if(me===turn&&$('res'))$('res').innerHTML='<p class="hint">공연 정보를 불러오지 못했어요. 그대로 적어도 저장돼요.</p>'}},600)};
 $('nt').addEventListener('input',go);$('nd').addEventListener('change',()=>{if(!tmp.pk)go()})}
async function pick(i){const f=hits[i],mine=tmp;if(!f)return;tmp.pk=f;tmp.pi=f.poster.replace(/^http:\/\/(www\.)?/,'https://');dirty=true;$('nt').value=name(f.title);$('res').innerHTML=`<div class="row">${po({t:name(f.title),pi:tmp.pi})}<div><b>${esc(name(f.title))}</b><small>${esc(gen(f.genre))} · ${esc(f.place)}</small></div></div>`;fill($('res'));
 const set=(k,v)=>{const n=dlg.querySelector(`[data-k="${k}"]`);if(n&&v)n.value=v};if($('wg'))$('wg').value=gen(f.genre);set('장르',gen(f.genre));set('장소',f.place);
 try{const[x]=await ask({id:f.id});if(tmp!==mine||tmp.pk!==f||!x)return;const c=dlg.querySelector('[data-k="캐스트"]');if(c&&!c.value)c.value=(x.cast||'').trim();set('러닝타임',x.runtime)}catch(e){console.error(e)}}
const day=(n,name)=>{const v=$(n)?.value;if(v&&/^\d{4}-\d{2}-\d{2}$/.test(v))return v;say(`${name}를 골라주세요`);$(n)?.focus();return ''};
let busy=false;
async function commit(btn,job){if(busy)return;if(tmp.busy)return say('배경을 지우는 중이에요. 잠깐만 기다려주세요');busy=true;btn.disabled=true;btn.textContent='저장 중';const ok=await job().catch(e=>{console.error(e);say('저장하지 못했어요');return false});busy=false;if(ok){dirty=false;dlg.close();say('저장했어요')}else if(btn.isConnected){btn.disabled=false;btn.textContent='저장'}}
async function keep(){for(const p of tmp.ph)if(p.s){if(!await put('ph',p.i,{s:p.s}))return false;photos[p.i]=Promise.resolve(p.s);delete p.s}
 if(tmp.newpi){const i=uid();if(!await put('ph',i,{s:tmp.newpi}))return false;photos[i]=Promise.resolve(tmp.newpi);tmp.pi='ph:'+i;tmp.newpi=''}return true}
const refs=e=>[...(e?.ph||[]).map(p=>p.i),...(/^ph:/.test(e?.pi||'')?[e.pi.slice(3)]:[])];
function saveE(i,btn){const t=$('nt').value.trim();if(!t){say('제목을 적어주세요');return $('nt').focus()}const d=day('nd','날짜');if(!d)return;
 commit(btn,async()=>{if(!await keep())return false;const old=i==='new'?null:by(i),x={...(old?.x||{})},id=old?.id||uid();dlg.querySelectorAll('#pan [data-k]').forEach(n=>{x[n.dataset.k]=n.value.trim()});
  const e={cat:tmp.cat,d,t,x,r:tmp.r||undefined,m:$('note').value.trim(),ph:tmp.ph.length?tmp.ph.map(({i,t,c})=>({i,t,c})):undefined,pi:tmp.pi,ex:old?.ex};if(tmp.cat==='travel')e.end=$('ne').value>d?$('ne').value:d;
  if(!await put('e',id,e))return false;const now=refs(e);refs(old).filter(r=>!now.includes(r)).forEach(r=>put('ph',r,null));sel=d;chosen=true;y=+d.slice(0,4);mo=+d.slice(5,7);if(tmp.cat==='travel'){trip=id;td=0}draw();return true})}
function sure(b,t){if(b.classList.contains('sure'))return true;b.classList.add('sure');b.textContent=t;setTimeout(()=>{if(b.isConnected){b.classList.remove('sure');b.textContent=b.dataset.a==='noex'?'예시 지우기':'기록 지우기'}},4000);return false}
async function drop(e){if(await put('e',e.id,null)){for(const r of refs(e))await put('ph',r,null);return true}return false}
/* 사진만 따로 넣기 */
function addPhoto(){tmp={r:0,ph:[],cat:'photo'};const sd=chosen?sel:iso();const own=d=>`<option value="">따로 보관</option>${on(d).map(e=>`<option value="${esc(e.id)}">${esc(e.t)}</option>`).join('')}`;
 modal('사진 넣기',`<div class="pan"><section class="on"><label>날짜<input id="nd" type="date" value="${sd}"></label><label>같이 둘 기록<select id="po">${own(sd)}</select></label>${photoForm(false)}</section></div><br>`,'savep');wire();$('nd').onchange=()=>{$('po').innerHTML=own($('nd').value)}}
function saveP(btn){const d=day('nd','날짜');if(!d)return;if(!tmp.ph.length&&!tmp.busy)return say('사진을 먼저 골라주세요');
 commit(btn,async()=>{if(!await keep())return false;const e=by($('po').value),P=tmp.ph.map(({i,t,c})=>({i,t,c}));if(e){const{id,...v}=e;return put('e',id,{...v,ph:[...e.ph,...P]})}return put('e',uid(),{cat:'photo',d,t:P[0].t,ph:P})})}
/* 보고 싶은 것 */
function addWish(){tmp={r:0,ph:[]};modal('보고 싶은 것',`<div class="pan"><section class="on"><label class="w">제목<input id="nt" maxlength="80" autocomplete="off" placeholder="공연 이름을 적으면 포스터를 찾아요"></label><div class="res w" id="res"></div><label>종류<input id="wg" maxlength="20" placeholder="뮤지컬, 영화, 여행지"></label><label>날짜 이름<select id="wk"><option>예매</option><option>개봉</option><option>마감</option><option>가는 날</option></select></label><label>날짜<input id="nd" type="date"></label><label>시간<input id="wh" type="time"></label></section></div><br>`,'savew');finder(()=>'')}
function saveW(btn){const t=$('nt').value.trim();if(!t){say('제목을 적어주세요');return $('nt').focus()}commit(btn,()=>put('wish',uid(),{t,g:$('wg').value.trim(),k:$('wk').value,d:$('nd').value,h:$('wh').value,pi:tmp.pi}))}

const step=n=>{if(yr)y+=n;else{const d=new Date(y,mo-1+n,1);y=d.getFullYear();mo=d.getMonth()+1}show('cal','recap')},mv=n=>{const T=E.filter(e=>e.cat==='travel').sort((a,b)=>a.d.localeCompare(b.d)),i=T.findIndex(e=>e.id===trip);trip=T[(i+n+T.length)%T.length].id;td=0;show('trip')};
const A={
 day:i=>{sel=i;chosen=true;show('cal','today');if(innerWidth<760&&$('s-today'))$('s-today').scrollIntoView({behavior:'smooth',block:'nearest'})},prev:()=>step(-1),next:()=>step(1),flt:i=>{flt=i;show('tickets')},bf:i=>{bf=i;show('photos')},yr:i=>{yr=!!i;show('recap')},td:i=>{td=+i;show('trip')},tp:()=>mv(-1),tn:()=>mv(1),
 open:i=>{const e=by(i);if(e)openE(e)},add:()=>add(),addt:()=>add(flt==='all'?'show':flt),addr:()=>add('travel'),addp:addPhoto,addw:addWish,cat:i=>add(i,$('nd').value||sel,$('nt').value),
 close:()=>dlg.close(),star:i=>{dirty=true;tmp.r=tmp.r===+i?0:+i;stars()},pt:i=>{dlg.querySelectorAll('#ptab button').forEach((b,n)=>b.classList.toggle('on',n===+i));[...$('pan').children].forEach((s,n)=>s.classList.toggle('on',n===+i))},
 pick,delp:i=>{dirty=true;tmp.ph.splice(i,1);cuts()},save:saveE,savep:(_,b)=>saveP(b),savew:(_,b)=>saveW(b),
 del:async(i,b)=>{const e=by(i);if(e&&sure(b,'한 번 더 누르면 지워져요')&&await drop(e)){dlg.close();say('지웠어요')}},
 noex:async(_,b)=>{if(!sure(b,'한 번 더 누르면 지워져요'))return;for(const e of E.filter(e=>e.ex))await drop(e);for(const w of list('wish').filter(w=>w.ex))await put('wish',w.id,null);say('예시를 지웠어요')},
 delw:i=>put('wish',i,null),pk:i=>{const{id,...p}=list('pack').find(p=>p.id===i)||{};if(id)put('pack',id,{...p,on:p.on?undefined:1})},delk:i=>put('pack',i,null),unpk:()=>list('pack').filter(p=>p.on).forEach(({id,on,...p})=>put('pack',id,p))};
document.addEventListener('click',e=>{if(e.target===dlg){if(dirty)say('저장하거나 X를 눌러 닫아주세요');else dlg.close();return}const b=e.target.closest('[data-a]');if(b)A[b.dataset.a]?.(b.dataset.i,b)});
document.addEventListener('submit',e=>{e.preventDefault();const t=$('pn')?.value.trim();if(t){$('pn').value='';put('pack',uid(),{t,n:Date.now()})}});
dlg.addEventListener('input',()=>dirty=true);dlg.addEventListener('cancel',e=>{if(dirty){e.preventDefault();say('저장하거나 X를 눌러 닫아주세요')}});
if(q.has('room')&&!ROOM)message('위젯 주소를 확인해주세요');else connect();
