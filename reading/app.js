// 독서 일지 위젯. ?v= 로 화면을 고르고 ?room=비밀값 으로 기록에 연결한다(비밀값은 노션 링크에만 있다)
import {EXAMPLES} from './examples.js';
import {shelfShots,coverUrl,spineUrl} from './share.js?8';
const q=new URLSearchParams(location.search),VIEW=q.get('v')||'panel';
const DB='https://cs-study-c3e90-default-rtdb.firebaseio.com';
const ROOM=/^\w{20,64}$/.test(q.get('room')||'')?q.get('room'):'';

export const el=(tag,cls,...kids)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.append(...kids.filter(k=>k!=null&&k!==false));return e};
const btn=(cls,fn,...kids)=>{const b=el('button',cls,...kids);b.type='button';b.onclick=fn;return b};
const ICON={book:'M4 2.5h8v11H4zM6.2 2.5v11',plus:'M8 3v10M3 8h10',gear:'M2.5 5h6M12 5h1.5M2.5 11H4M7.5 11h6M10 3.4v3.2M5.8 9.4v3.2',left:'M10 3 5 8l5 5',right:'m6 3 5 5-5 5',x:'m4 4 8 8M12 4l-8 8',share:'M8 10V2.5M5 5l3-2.8L11 5M3 9v4.5h10V9',heart:'M8 13.2C2 9.4 2 6 3.4 4.4 5 2.800 7.200 3.400 8 5.200 8.800 3.400 11 2.800 12.600 4.400 14 6 14 9.400 8 13.200Z',note:'M3 3h10v7l-3 3H3zM10 13v-3h3',back:'M9.500 3.500 5 8l4.500 4.500M5 8h8'};
const ib=(name,label,fn,on)=>{
  const b=btn('ib'+(on?' on':''),fn),s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(s.namespaceURI,'path');
  s.setAttribute('viewBox','0 0 16 16');if(name==='heart')s.setAttribute('class','h');p.setAttribute('d',ICON[name]);s.append(p);b.append(s);
  b.setAttribute('aria-label',label);b.title=label;if(on!=null)b.setAttribute('aria-pressed',!!on);return b;
};
const iso=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const nice=s=>s?s.replaceAll('-','.'):'';
const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const hash=s=>{let h=7;for(const c of String(s))h=h*31+c.codePointAt(0)>>>0;return h};
const num=v=>Math.max(0,Math.min(99999,Math.round(+v||0)));
const GENRES=['소설','시','에세이','인문','사회','과학','경제','자기계발','예술','기타'],LIT=['소설','시','에세이'];
const STATUS={wish:'읽고 싶은',now:'읽는 중',done:'완독'};
const PASTEL=['#e6cfcb','#d3dccb','#cdd8e2','#e9dcc0','#d9cfe0','#e3d2bd','#c9d9d5','#e8d3dc','#d6d4cd','#c7cfdd','#dfe0c6','#e2c9b8'];
const okUrl=u=>/^https?:\/\//.test(u||'')||/^data:image\/(jpeg|png|webp);/.test(u||'');

/* ---- 저장: 한 칸씩 따로 저장해서 여러 화면에서 써도 서로 안 덮어쓴다 ---- */
let D={},api=null,live=false;
const list=k=>Object.entries(D[k]||{}).map(([id,v])=>({id,...v}));
const books=()=>list('books'),quotes=()=>list('quotes').filter(x=>x.text);
const book=i=>D.books?.[i]?{id:i,...D.books[i]}:null;
const set=()=>D.set?.main||{};
function put(changes){ // {'books/abc':{...}|null}
  for(const [p,v] of Object.entries(changes)){const [k,i]=p.split('/');D[k]={...D[k]};if(v==null)delete D[k][i];else D[k][i]=v}
  if(VIEW==='book')seen=sig();
  render();
  if(!ROOM){try{localStorage.setItem('reading-v1',JSON.stringify(D))}catch{}return}
  if(!live)return toast('인터넷에 연결되면 저장돼요'),void api?.update(changes);
  api.update(changes).catch(()=>toast('저장하지 못했어요. 새로고침하고 다시 해주세요'));
}
const patch=(k,i,v)=>{const old=D[k]?.[i]||{},n={...old,...v};if(k==='books'&&(v.memo||v.note||v.title||v.n))delete n.ex; // 직접 글을 적은 예시 책은 내 책이 된다
  for(const x in n)if(n[x]===undefined||n[x]===null||n[x]==='')delete n[x];put({[`${k}/${i}`]:n})};
async function connect(){
  if(!ROOM){try{D=JSON.parse(localStorage.getItem('reading-v1')||'{}')}catch{}live=true;addEventListener('storage',e=>{if(e.key==='reading-v1'){D=JSON.parse(e.newValue||'{}');render()}});return render()}
  try{
    const V='https://www.gstatic.com/firebasejs/12.0.0/firebase-',[a,d]=await Promise.all([import(V+'app.js'),import(V+'database.js')]);
    const db=d.getDatabase(a.initializeApp({databaseURL:DB})),root=d.ref(db,`reading/${ROOM}`);
    api={update:c=>d.update(root,c)};
    let stop=null,timer;
    const start=()=>{if(stop)return;d.goOnline(db);stop=d.onValue(root,s=>{D=s.val()||{};live=true;render()},()=>message('기록을 불러오지 못했어요. 위젯 주소를 확인해주세요'))};
    const end=()=>{if(stop&&!document.querySelector('.modal')){stop();stop=null;live=false;d.goOffline(db)}};
    // 안 보이는 탭은 1분 뒤 연결을 놓는다(무료 요금제는 동시 연결 100개까지)
    const watch=()=>{clearTimeout(timer);if(document.hidden)timer=setTimeout(end,60000);else start()};
    document.addEventListener('visibilitychange',watch);start();watch();
  }catch{message('인터넷 연결을 확인하고 새로고침해주세요')}
}
const app=document.getElementById('app');
const message=t=>app.replaceChildren(el('div','card empty',t));

/* ---- 책 조각들 ---- */
const colorOf=b=>/^#[0-9a-f]{6}$/i.test(b.color||'')?b.color:PASTEL[hash(b.title)%PASTEL.length];
function cover(b){
  const c=el('span','cv');c.style.setProperty('--c',colorOf(b));
  c.append(el('i','',el('b','',b.title||'제목'),el('span','one',b.author||'')));
  const u=coverUrl(b);if(okUrl(u)){const m=new Image();m.alt='';m.draggable=false;m.onerror=()=>m.remove();m.src=u;c.append(m)}
  return c;
}
const hearts=n=>n?'♥'.repeat(n)+'♡'.repeat(5-n):'';
let pop;
const unpop=()=>{pop?.remove();pop=null};
function hover(node,b){
  if(!matchMedia('(hover:hover)').matches)return node;
  node.addEventListener('mouseenter',()=>{
    if(held)return;
    unpop();const r=node.getBoundingClientRect();
    const day=b.start&&b.end?`${nice(b.start)} - ${nice(b.end)}`:b.end||b.start?nice(b.end||b.start)+(b.end?'':' 시작'):'';
    pop=el('div','pop',cover(b),el('div','info',el('b','',b.title),b.author?el('span','dim',b.author):null,b.rating?el('span','hearts',hearts(b.rating)):null,b.memo?el('p','',b.memo):null,day?el('span','dim day',day):null));
    document.body.append(pop);
    const h=pop.offsetHeight,w=pop.offsetWidth;let x=r.right+8;if(x+w>innerWidth-4)x=r.left-w-8;if(x<4)x=Math.max(4,Math.min(innerWidth-w-4,r.left));
    pop.style.left=x+'px';pop.style.top=Math.max(4,Math.min(innerHeight-h-4,r.top-20))+'px';
    if(h>innerHeight-8){pop.style.transformOrigin='top left';pop.style.transform=`scale(${(innerHeight-8)/h})`}
  });
  node.addEventListener('mouseleave',unpop);return node;
}
const open=(node,b)=>{node.onclick=e=>{e.stopPropagation();detail(b.id)};node.setAttribute('aria-label',b.title);return hover(node,b)};
const cbtn=b=>open(btn('',null,cover(b)),b);
/* 책등: 예스24 책등 사진이 있으면 그걸로, 없으면 표지를 잘라서 채운다. 비율은 한 번 알아내면 기억해둔다 */
let ratio={};try{ratio=JSON.parse(localStorage['reading-spine']||'{}')}catch{}
const tall=b=>94+hash(b.title+b.id)%20,thick=b=>{const r=ratio[b.yid];return r>0?Math.max(9,Math.min(38,Math.round(tall(b)*r*1.3))):Math.max(15,Math.min(28,Math.round(9+(num(b.pages)||220)/32)))};
let again;
const learn=(b,r)=>{if(ratio[b.yid]===r)return;ratio[b.yid]=r;try{localStorage['reading-spine']=JSON.stringify(ratio)}catch{}clearTimeout(again);again=setTimeout(()=>{if(['shelf','all','library'].includes(VIEW))render()},250)};
function spine(b){
  const s=btn('sp'+(b.fav?' fav':''),null),side=spineUrl(b),face=coverUrl(b),show=(u,c,fn)=>{const m=new Image();m.alt='';m.draggable=false;m.onload=()=>{if(fn?.(m)===false)return m.remove();s.classList.add(c)};m.onerror=()=>m.remove();m.src=u;s.prepend(m)};
  s.style.cssText=`--w:${thick(b)}px;--h:${tall(b)}px;--c:${colorOf(b)}`;s.append(el('span','',b.title));
  const crop=()=>{if(okUrl(face))show(face,'crop')};
  if(side&&ratio[b.yid]!==0)show(side,'real',m=>{const r=m.naturalWidth/m.naturalHeight,ok=r<.5;learn(b,ok?+r.toFixed(3):0);if(!ok)crop();return ok});else crop();
  return s;
}
/* 눕힌 책등: 제목이 바로 읽히게 돌려서 쌓는다 */
function lying(b,W){
  const k=W*.64/104,T=Math.max(13,Math.round(thick(b)*k*.78)),L=Math.round(tall(b)*k),s=spine(b),n=el('div','lie'+(b.fav?' fav':''),s);
  s.style.setProperty('--w',T+'px');s.style.setProperty('--h',L+'px');
  n.style.cssText=`width:${L}px;height:${T}px;--t:${T}px;margin-left:${Math.round((hash(b.id+b.title)%100/100-.5)*W*.1)}px`;open(s,b);return n;
}
const byEnd=(a,b)=>(a.end||'').localeCompare(b.end||'')||(a.added||0)-(b.added||0);
const done=()=>books().filter(b=>b.status==='done').sort(byEnd);
const yearOf=b=>(b.end||'').slice(0,4);
const years=()=>[...new Set([String(new Date().getFullYear()),...done().map(yearOf).filter(Boolean)])].sort().reverse();
const lab=(t,...x)=>el('div','lab',el('span','',t),...x);
const dayPick=(arr,shift=0)=>arr.length?arr[(hash(iso())+shift)%arr.length]:null;
const source=x=>{const b=book(x.book);return [b?.title,b?.author,x.page?`${x.page}쪽`:''].filter(Boolean).join(' · ')};

/* ---- 끌어서 옮기기: 마우스는 바로, 손가락은 꾹 눌러서 ---- */
let held=null,late=false,dropped=0,front=null;
addEventListener('click',e=>{if(performance.now()-dropped<350){e.stopPropagation();e.preventDefault()}},true);
function drag(n,b){
  n.classList.add('grab');
  n.addEventListener('pointerdown',e=>{
    if(e.button||held)return;
    const x0=e.clientX,y0=e.clientY,touch=e.pointerType!=='mouse';let g=null,to=null,before=null,timer,x=x0,y=y0;
    const line=el('div','insert');
    const lift=()=>{
      held=b.id;unpop();const r=n.getBoundingClientRect(),w=n.querySelector('.cv')?Math.min(96,n.querySelector('.cv').offsetWidth):64;
      g=el('div','ghost',cover(b));g.style.width=w+'px';document.body.append(g);document.body.classList.add('dragging');n.classList.add('lift');
      try{n.setPointerCapture(e.pointerId)}catch{}
      if(touch)navigator.vibrate?.(12);follow();
    };
    const follow=()=>{
      g.style.transform=`translate(${x-g.offsetWidth/2}px,${y-g.offsetHeight/2}px) rotate(2deg)`;
      const z=document.elementFromPoint(x,y)?.closest('[data-zone]')||null;
      if(z!==to){to?.classList.remove('drop');z?.classList.add('drop');to=z}
      before=null;line.remove();
      if(z?.dataset.zone==='wish'){
        const items=[...z.querySelectorAll('.wi')].filter(i=>i.dataset.id!==b.id),next=items.find(i=>{const r=i.getBoundingClientRect();return y<r.top+r.height/2});
        before=next?.dataset.id||null;const box=z.querySelector('.wish');next?next.before(line):box.append(line);
        const r=box.getBoundingClientRect();if(y<r.top+24)box.scrollTop-=6;else if(y>r.bottom-24)box.scrollTop+=6;
      }
    };
    const move=v=>{if(v.pointerId!==e.pointerId)return;x=v.clientX;y=v.clientY;if(g)return follow();if(Math.hypot(x-x0,y-y0)>(touch?9:5))touch?end():lift()};
    const still=v=>{if(g&&v.cancelable)v.preventDefault()};
    const end=ok=>{
      clearTimeout(timer);removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',off);removeEventListener('keydown',esc);removeEventListener('blur',off);document.removeEventListener('touchmove',still);document.removeEventListener('contextmenu',menu);
      if(!g)return;
      const z=to?.dataset.zone;g.remove();line.remove();to?.classList.remove('drop');n.classList.remove('lift');document.body.classList.remove('dragging');held=null;dropped=performance.now();
      if(ok===true&&z)drop(b.id,z,before);else if(late)render();late=false;
    };
    const up=v=>{if(v.pointerId===e.pointerId)end(true)},off=()=>end(),esc=v=>{if(v.key==='Escape')end()},menu=v=>v.preventDefault();
    addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',off);addEventListener('keydown',esc);addEventListener('blur',off);
    if(touch){timer=setTimeout(lift,260);document.addEventListener('touchmove',still,{passive:false});document.addEventListener('contextmenu',menu)}
  });
  return n;
}
const wishes=()=>books().filter(b=>b.status==='wish').sort((a,b)=>(a.ord??-(a.added||0))-(b.ord??-(b.added||0)));
function drop(i,zone,before){
  const b=D.books?.[i];if(!b)return;
  if(zone==='wish'){
    const rest=wishes().filter(w=>w.id!==i),k=before?rest.findIndex(w=>w.id===before):rest.length,ids=rest.map(w=>w.id);ids.splice(k<0?ids.length:k,0,i);
    if(b.status==='wish'&&ids.join()===wishes().map(w=>w.id).join())return render();
    const c={},old={};ids.forEach((j,n)=>{old['books/'+j]=D.books[j];c['books/'+j]={...D.books[j],ord:n}});
    if(b.status!=='wish'){const n=c['books/'+i];n.status='wish';for(const x of ['start','end','at'])delete n[x]}
    put(c);if(b.status!=='wish')toast('위시리스트로 옮겼어요',()=>put(old));return;
  }
  if(b.status===zone)return render();
  if(zone==='now')front=i;move(i,zone);toast(zone==='now'?'읽기 시작했어요':'완독했어요',()=>put({['books/'+i]:b}));
}

/* ---- 화면들 ---- */
let shift=0,turn=0,year=null,view=null,page=0,choosing=false,tab='all',word='',pileYear=null,cards=false;
const views={
panel(){
  const Y=String(new Date().getFullYear()),all=books(),now=all.filter(b=>b.status==='now').sort((a,b)=>(a.start||'').localeCompare(b.start||'')||(a.added||0)-(b.added||0)),read=done().filter(b=>yearOf(b)===Y);
  const zone=(node,status)=>{node.dataset.zone=status;return node};
  if(front){const k=now.findIndex(b=>b.id===front);if(k>=0){turn=k;front=null}}
  // 읽는 중
  const many=now.length>1,s1=zone(el('section','',lab('reading now',el('span','gap'),many?ib('left','이전 책',()=>{turn=turn%now.length+now.length-1;render()}):null,many?el('span','dim',`${turn%now.length+1}/${now.length}`):null,many?ib('right','다음 책',()=>{turn=turn%now.length+1;render()}):null,ib('plus','읽는 책 추가',()=>add('now')))),'now');
  if(now.length){
    const k=turn%now.length,b=now[k],total=num(b.pages),at=num(b.at),pc=total?Math.min(100,Math.round(at/total*100)):0,bar=el('div','bar',el('i'));bar.firstChild.style.width=pc+'%';
    s1.append(el('div','now',drag(open(btn('',null,cover(b)),b),b),el('div','what',
      el('div','',el('b','',b.title),el('small','',[b.author,b.start?nice(b.start)+' 시작':''].filter(Boolean).join(' · '))),
      el('div','',el('div','prog',btn('',()=>progress(b),total?`${at} / ${total}쪽`:'쪽수 적기'),el('b','',pc+'%')),bar),
      el('div','row',btn('pill go',()=>progress(b),'어디까지?'),btn('pill',()=>drop(b.id,'done'),'다 읽었어')))));
  }else s1.append(el('div','empty','읽고 싶은 책을 여기로 끌어오면 읽기 시작!'));
  // 읽고 싶은
  const w=el('div','wish scroll'),wish=wishes();
  for(const b of wish){const n=drag(open(btn('wi',null,cover(b),el('div','',el('div','one',b.title),el('small','one',b.author||''))),b),b);n.dataset.id=b.id;w.append(n)}
  if(!wish.length)w.append(el('div','empty','아직 없어요'));
  const s2=zone(el('section','',lab('wishlist',ib('plus','읽고 싶은 책 추가',()=>add('wish'))),w),'wish');
  // 올해
  const goal=num(D.years?.[Y]?.goal),pages=read.reduce((n,b)=>n+num(b.pages),0),top=f=>{const m={};for(const b of read){const k=f(b);if(k)m[k]=(m[k]||0)+1}return Object.entries(m).sort((a,b)=>b[1]-a[1])[0]};
  const tm=top(b=>+b.end.slice(5,7)),tg=top(b=>b.genre),mon=read.filter(b=>b.end.slice(0,7)===iso().slice(0,7)).length,per=goal?Math.min(100,Math.round(read.length/goal*100)):0,gb=el('div','bar',el('i'));gb.firstChild.style.width=per+'%';
  const st=(k,v)=>el('div','',el('span','',k),el('b','',v));
  const s3=zone(el('section','',lab('this year',ib('gear','설정',settings)),el('div','stat scroll',btn('big',()=>settings(),String(read.length),el('small','',goal?` / ${goal}권`:' 권 · 목표 정하기')),gb,st('읽은 쪽수',pages.toLocaleString()+'쪽'),st('이번 달',mon+'권'),st('많이 읽은 달',tm?`${tm[0]}월 · ${tm[1]}권`:'-'),st('많이 읽은 분야',tg?`${tg[0]} · ${tg[1]}권`:'-'))),'done');
  const ex=all.some(b=>b.ex)?el('div','note',el('span','','지금은 예시 책이 들어 있어요.'),btn('',clearEx,'예시 비우기')):!all.length?el('div','note',btn('',fillEx,'예시 책 넣어보기')):null;
  return el('div','card panel',el('div','three',s1,s2,s3),ex);
},
cal(){
  view||=new Date(new Date().getFullYear(),new Date().getMonth(),1);
  const y=view.getFullYear(),m=view.getMonth(),first=new Date(y,m,1),weeks=Math.ceil((first.getDay()+new Date(y,m+1,0).getDate())/7),today=iso(),go=n=>{view=n?new Date(y,m+n,1):null;render()};
  const box=el('div','weeks'),bs=books().filter(b=>(b.status==='done'&&b.end)||(b.status==='now'&&b.start));
  for(let w=0;w<weeks;w++){
    const row=el('div','wk'),days=[...Array(7)].map((_,i)=>new Date(y,m,1-first.getDay()+w*7+i)),a=iso(days[0]),z=iso(days[6]);
    for(const d of days){const n=el('div','dd'+(d.getMonth()!==m?' out':'')+(iso(d)===today?' today':''),el('span','',String(d.getDate())));row.append(n)}
    const lanes=[];
    for(const b of bs.filter(b=>b.start).sort((p,q)=>p.start.localeCompare(q.start))){
      const s=b.start,e=b.status==='now'?today:b.end;if(e<a||s>z||e<s)continue;
      const i=Math.max(0,days.findIndex(d=>iso(d)===s)),k=days.findIndex(d=>iso(d)===e),j=k<0?6:k;
      let l=lanes.findIndex(end=>end<i);if(l<0)l=lanes.length;if(l>3)continue;lanes[l]=j;
      const t=open(btn('tp',null),b);t.style.cssText=`left:${(i+.04)/7*100}%;width:${(j-i+.92)/7*100}%;top:${22+l*9}px;--c:${colorOf(b)}`;row.append(t);
    }
    days.forEach((d,i)=>{
      const on=bs.filter(b=>b.status==='done'&&b.end===iso(d));
      on.slice(0,3).forEach((b,n)=>{const c=open(btn('cc',null,cover(b)),b);c.style.left=`calc(${i/7*100}% + ${7+n*13}px)`;c.style.zIndex=n+1;row.append(c)});
    });
    box.append(row);
  }
  return el('div','card cal',el('div','head',el('b','',`${y}년 ${m+1}월`),el('small','',`${bs.filter(b=>b.status==='done'&&b.end.slice(0,7)===iso(view).slice(0,7)).length}권 완독`),el('span','gap'),btn('pill',()=>go(0),'오늘'),ib('left','이전 달',()=>go(-1)),ib('right','다음 달',()=>go(1))),
    el('div','dow',...'일월화수목금토'.split('').map(d=>el('span','',d))),box);
},
pile(tool){
  const ys=years();pileYear=ys.includes(pileYear)?pileYear:ys.find(Y=>done().some(b=>yearOf(b)===Y))||ys[0];
  const Y=pileYear,bs=done().filter(b=>yearOf(b)===Y).reverse(),goal=num(D.years?.[Y]?.goal),k=ys.indexOf(Y),go=n=>{pileYear=ys[k-n];render()};
  const older=ib('left','이전 해',()=>go(-1)),newer=ib('right','다음 해',()=>go(1));older.disabled=k===ys.length-1;newer.disabled=k===0;
  const box=el('div','pile scroll');
  if(bs.length)box.append(el('div','heap',...bs.map(b=>lying(b,Math.min(420,innerWidth-32)))));else box.append(el('div','empty','다 읽은 책이 여기에 쌓여요'));
  return el('div','card cal pc',el('div','head',el('b','',Y),el('span','gap'),older,newer,tool),
    el('div','sum',el('span','','total ',el('b','',String(bs.length)),goal?` / ${goal} (${Math.round(bs.length/goal*100)}%)`:'권'),el('span','',bs.reduce((n,b)=>n+num(b.pages),0).toLocaleString()+'p')),box);
},
shelf(){
  if(innerWidth<500)return views.pile();
  const box=el('div','years');
  for(const Y of years()){
    const bs=done().filter(b=>yearOf(b)===Y),info=D.years?.[Y]||{},row=el('div','shelf',...bs.map(b=>{const s=open(spine(b),b);s.dataset.id=b.id;return s}));
    const five=bs.filter(b=>b.rating===5),fav=bs.filter(b=>b.fav),raise=(t,set)=>{const s=el('span','',t+' ',el('b','',set.length+'권'));s.dataset.up='';const on=v=>()=>row.querySelectorAll('.sp').forEach(n=>n.classList.toggle('up',v&&set.some(b=>b.id===n.dataset.id)));s.onmouseenter=on(true);s.onmouseleave=on(false);return s};
    if(!bs.length)row.append(el('div','empty','올해 다 읽은 책이 여기에 꽂혀요'));
    box.append(el('div','year',el('div','head',el('b','',Y),el('small','',bs.length+'권'),el('span','gap'),bs.length?ib('share',`${Y}년 책장 이미지로 저장`,()=>share(`${Y}년 책장`,()=>shelfShots(Y,bs,info,colorOf))):null),row,
      el('div','foot',raise('인생책',fav),raise('하트 다섯 개',five),el('span','','읽은 쪽수 ',el('b','',bs.reduce((n,b)=>n+num(b.pages),0).toLocaleString())),btn('letter',()=>letter(Y),info.letter||'나에게 한마디 적기'))));
  }
  const wrap=el('div','scroll',box);wrap.style.cssText='flex:1;min-height:0;padding-top:4px';
  const card=el('div','card cal',wrap);if(innerHeight<380)return card;
  return el('div','stack',card,views.all(innerHeight-(innerWidth<750?innerHeight*.6:222)));
},
all(room=innerHeight){
  const bs=done(),W=Math.max(200,innerWidth-44),wide=b=>thick(b)+1;
  const rows=[[]];let x=0;const push=(n,w)=>{if(x+w>W){rows.push([]);x=0}rows.at(-1).push(n);x+=w};
  for(const Y of years().reverse()){
    const ys=bs.filter(b=>yearOf(b)===Y);if(!ys.length)continue;
    let face=(D.years?.[Y]?.face||[]).filter(i=>ys.some(b=>b.id===i));if(!face.length)face=ys.filter(b=>b.fav).slice(0,2).map(b=>b.id);
    for(const b of ys){
      const f=face.includes(b.id),n=f?cbtn(b):open(spine(b),b);
      if(choosing)n.onclick=()=>{const next=f?face.filter(i=>i!==b.id):[...face,b.id].slice(-2);patch('years',Y,{face:next})};
      push(n,f?77:wide(b));
    }
    if(x+22>W&&rows.at(-1).length>1){const n=rows.at(-1).pop();rows.push([]);x=0;push(n,n.classList.contains('sp')?wide(ys.at(-1)):77)}
    push(el('span','ytag',Y),22);
  }
  const per=Math.max(1,Math.min(4,Math.floor((room-66)/140))),pages=Math.max(1,Math.ceil(rows.length/per));page=Math.max(0,Math.min(page,pages-1));
  const box=el('div','scroll');box.style.cssText='flex:1;min-height:0;display:flex;flex-direction:column;gap:12px';
  if(bs.length)for(const r of rows.slice(page*per,page*per+per))box.append(el('div','shelf',...r));else box.append(el('div','empty','다 읽은 책이 모두 여기에 모여요'));
  return el('div','card cal',el('div','head',el('small','',choosing?'표지로 세울 책을 눌러줘요 (한 해에 두 권)':`모두 ${bs.length}권`),el('span','gap'),pages>1?ib('left','이전',()=>{page--;render()}):null,pages>1?el('small','',`${page+1}/${pages}`):null,pages>1?ib('right','다음',()=>{page++;render()}):null,ib('book','표지로 세울 책 고르기',()=>{choosing=!choosing;render()},choosing)),box);
},
awards(){
  const ys=years();year=ys.includes(year)?year:ys[0];const A=D.awards?.[year]||{},read=done().filter(b=>yearOf(b)===year),go=n=>{year=ys[ys.indexOf(year)-n]||year;render()};
  const say=(key,ph,old)=>btn('say'+(A[key]||old?'':' dim'),()=>{const t=input('area',A[key]||old||'',null,{maxLength:300}),m=modal(ph);m.append(field('한마디',t),el('div','row',btn('pill go',()=>{const v=t.value.trim();closeModal();patch('awards',year,{[key]:v})},'저장')));t.focus()},A[key]||old||'한마디 적기');
  const sec=(name,pick,body,foot)=>el('section','',lab(name,ib('plus',name+' 고르기',pick)),el('div','body',...body),foot);
  const blank=pick=>[btn('blank',pick,'고르기')];
  const one=(key,name,pool)=>{const b=book(A[key]),pick=()=>choose(name,pool,i=>patch('awards',year,{[key]:i}));return sec(name,pick,b?[cbtn(b),el('b','',b.title),el('small','dim',b.author||'')]:blank(pick),b?say(key+'T',name,b.memo):null)};
  const qq=D.quotes?.[A.quote],pq=()=>chooseQuote(i=>patch('awards',year,{quote:i})),qs=sec('올해의 문장',pq,qq?[btn('q',pq,el('i','','“'),el('span','',qq.text)),btn('from dim',()=>book(qq.book)&&detail(qq.book),source(qq))]:blank(pq),qq?say('quoteT','올해의 문장'):null);
  const who=A.author,his=done().filter(b=>who&&b.author===who);
  const as=sec('올해의 작가',chooseAuthor,who?[okUrl(A.pic)?el('div','face',Object.assign(new Image(),{src:A.pic,alt:''})):null,el('div','name',who),el('small','dim',`지금까지 ${his.length}권`),el('div','minis',...his.slice(0,14).map(cbtn))]:blank(chooseAuthor),who?say('authorT','올해의 작가'):null);
  function chooseAuthor(){const m=modal('올해의 작가'),names=[...new Set(read.map(b=>b.author).filter(Boolean))],set=n=>{closeModal();patch('awards',year,n===A.author?{author:n}:{author:n,pic:null,authorT:null})};if(!names.length)m.append(el('div','empty','이 해에 다 읽은 책이 아직 없어요'));for(const n of names)m.append(btn('ql',()=>set(n),n,el('small','',done().filter(b=>b.author===n).map(b=>b.title).join(', '))));none(m,()=>set(null))}
  const g=el('div','aw scroll',one('lit','올해의 문학',read.filter(b=>LIT.includes(b.genre))),one('non','올해의 비문학',read.filter(b=>!LIT.includes(b.genre))),qs,as);
  return el('div','card cal',el('div','head',el('b','',year),el('span','gap'),ib('left','이전 해',()=>go(-1)),ib('right','다음 해',()=>go(1))),g);
},
favs(){
  const top=done().filter(b=>b.fav).reverse(),five=done().filter(b=>b.rating===5&&!b.fav).reverse(),qs=quotes().sort((a,b)=>(b.added||0)-(a.added||0)),grid=a=>el('div','grid',...a.map(b=>{const c=cbtn(b);c.append(el('div','one',b.title));return c}));
  const l=el('div','scroll',lab('인생책'),top.length?grid(top):el('div','empty','책 안에서 하트를 누르면 모여요'),five.length?lab('하트 다섯 개'):null,five.length?grid(five):null);l.style.flex='1';
  const r=el('div','scroll');r.style.flex='1';for(const x of qs)r.append(btn('ql',()=>x.book&&book(x.book)?detail(x.book):null,x.text,el('small','',source(x))));if(!qs.length)r.append(el('div','empty','책 안에서 문장을 적으면 모여요'));
  return el('div','card cal',el('div','two',el('section','',l),el('section','',lab('마음에 남은 문장',el('span','dim',qs.length+'개')),r)));
},
quote(){
  const x=dayPick(quotes(),shift),memo=set().quote==='memo',b=x&&book(x.book),flip=ib('note','디자인 바꾸기',e=>{e.stopPropagation();patch('set','main',{quote:memo?null:'memo'})});
  const n=el('div',memo?'solo memo':'card solo',x?el('div','scroll',x.text):el('div','empty','아직 적어둔 문장이 없어요'),x?el('small','dim',source(x)):null,flip);
  if(memo)n.style.setProperty('--c',colorOf(b||{title:x?.text||'문장'}));
  n.onclick=()=>{shift++;render()};
  if(b){const s=n.querySelector('small');s.style.alignSelf='flex-start';s.onclick=e=>{e.stopPropagation();detail(b.id)};hover(s,b)}
  return n;
},
book(){
  const i=q.get('id'),b=book(i);if(!b)return el('div','card empty','책을 찾을 수 없어요');
  document.title=b.title;const p=el('div','page scroll');bookForm(i,p,()=>{flush();render(true)});return p;
},
library(){
  if(!cards)return views.pile(ib('book','표지로 보기',()=>{cards=true;render()}));
  const f=el('input','find');f.type='search';f.placeholder='제목이나 작가 찾기';f.value=word;f.id='find';f.oninput=()=>{word=f.value;fill()};
  const g=el('div','scroll');g.style.cssText='flex:1;min-height:0';
  const fill=()=>{const w=word.trim().toLowerCase(),a=books().filter(b=>(tab==='all'||b.status===tab)&&(!w||(b.title+' '+(b.author||'')).toLowerCase().includes(w))).sort((a,b)=>(b.end||b.start||'').localeCompare(a.end||a.start||'')||(b.added||0)-(a.added||0));
    g.replaceChildren(a.length?el('div','grid',...a.map(b=>{const c=cbtn(b);c.append(el('div','one',b.title),el('div','hearts',b.status==='done'?hearts(b.rating):''));return c})):el('div','empty','책이 없어요'))};
  fill();
  return el('div','card cal',el('div','head',el('small','',`모두 ${books().length}권`),el('span','gap'),ib('plus','책 추가',()=>add(tab==='all'?'now':tab)),ib('book','쌓아 보기',()=>{cards=false;render()},true)),el('div','tabs',...[['all','전체'],...Object.entries(STATUS)].map(([k,t])=>btn('pill'+(tab===k?' on':''),()=>{tab=k;render()},t))),f,el('div','',' '),g);
}};
const canon=o=>o&&typeof o==='object'?Object.keys(o).sort().map(k=>[k,canon(o[k])]):o;
const sig=()=>JSON.stringify(canon([D.books?.[q.get('id')],quotes().filter(x=>x.book===q.get('id'))]));
let seen='';
function render(force){
  if(held){late=true;return}
  if(VIEW==='book'&&force!==true){const s=sig();if(app.firstChild&&s===seen)return;if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))return}
  if(VIEW==='book')seen=sig();
  const old=document.activeElement?.id==='find'?document.activeElement.selectionStart:null,top=[...app.querySelectorAll('.scroll')].map(s=>s.scrollTop);unpop();
  app.replaceChildren((views[VIEW]||views.panel)());
  app.querySelectorAll('.scroll').forEach((s,i)=>{s.scrollTop=top[i]||0});
  if(old!=null){const f=document.getElementById('find');f?.focus();f?.setSelectionRange(old,old)}
}

/* ---- 기록하기 ---- */
function move(i,status){
  const b=book(i);if(!b)return;const v={status};
  if(status==='now'){v.start=b.start||iso();v.end=null}
  if(status==='done'){v.end=b.end||iso();if(num(b.pages))v.at=num(b.pages)}
  if(status==='wish'){v.start=v.end=v.at=null}
  patch('books',i,v);
}
let onClose=null;
function closeModal(){flush();const f=onClose;onClose=null;document.querySelector('.veil')?.remove();f?.()}
function modal(title,back,size=''){
  flush();
  onClose=null;document.querySelector('.veil')?.remove();unpop();
  const box=el('div','in scroll'),m=el('div','modal '+size,el('div','head',back?ib('back','뒤로',back):null,el('b','',title),el('span','gap'),ib('x','닫기',()=>{document.activeElement?.blur();closeModal()})),box);
  m.setAttribute('role','dialog');m.setAttribute('aria-label',title);m.setAttribute('aria-modal','true');
  const veil=el('div','veil',m);veil.onpointerdown=e=>{if(e.target===veil){document.activeElement?.blur();closeModal()}};document.body.append(veil);return box;
}
addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.isComposing&&document.querySelector('.modal')){document.activeElement?.blur();closeModal()}});
const field=(name,node)=>el('label','f',el('span','',name),node);
const input=(type,value,fn,more={})=>{const i=el(type==='area'?'textarea':'input');if(type!=='area')i.type=type;i.value=value??'';Object.assign(i,more);if(fn)i.onchange=()=>fn(i.value.trim());return i};
const enter=(i,fn)=>i.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();fn()}});
const none=(m,fn)=>m.append(el('div','row',btn('pill',()=>{closeModal();fn()},'비워두기')));
function progress(b){
  const m=modal(b.title),i=input('number',b.at||'',null,{min:0,max:num(b.pages)||99999,inputMode:'numeric'}),p=input('number',b.pages||'',null,{min:0,inputMode:'numeric'}),ok=()=>{const pages=num(p.value),at=pages?Math.min(pages,num(i.value)):num(i.value);closeModal();patch('books',b.id,{at,pages})};
  m.append(el('div','fs',field('여기까지 읽었어요 (쪽)',i),field('전체 쪽수',p)),el('div','row',btn('pill go',ok,'저장'),btn('pill',()=>{const old=D.books[b.id];closeModal();move(b.id,'done');toast('완독했어요',()=>put({['books/'+b.id]:old}))},'다 읽었어')));enter(i,ok);enter(p,ok);i.focus();i.select();
}
function letter(Y){
  const t=input('area',D.years?.[Y]?.letter,null,{maxLength:200}),m=modal(`${Y}년의 나에게`);
  m.append(field('한마디',t),el('div','row',btn('pill go',()=>{const v=t.value.trim();closeModal();patch('years',Y,{letter:v})},'저장')));t.focus();
}
function choose(name,pool,fn){
  const m=modal(name,null,'mid');if(!pool.length)return m.append(el('div','empty','고를 수 있는 책이 아직 없어요. 다 읽은 책의 분야를 확인해주세요'));
  m.append(el('div','grid',...pool.map(b=>btn('',()=>{closeModal();fn(b.id)},cover(b),el('div','one',b.title)))));none(m,()=>fn(null));
}
function chooseQuote(fn){const m=modal('올해의 문장'),a=quotes();if(!a.length)return m.append(el('div','empty','책 안에서 문장을 먼저 적어주세요'));for(const x of a)m.append(btn('ql',()=>{closeModal();fn(x.id)},x.text,el('small','',source(x))));none(m,()=>fn(null))}

/* 책 찾기: 예스24(내 구글 계정의 연결 통로를 거친다), 연결 전이면 오픈 라이브러리 */
const GAS=/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/;
const genreOf=s=>[['에세이','에세이'],['시집','시'],['한국시','시'],['소설','소설'],['자기계발','자기계발'],['경제','경제'],['인문','인문'],['역사','인문'],['사회','사회'],['과학','과학'],['예술','예술']].find(([k])=>(s||'').includes(k))?.[1];
async function search(w){
  const u=set().y24;
  if(GAS.test(u||'')){
    const r=await (await fetch(u+'?q='+encodeURIComponent(w))).json();if(r.error)throw Error(r.error);
    return r.items.map(d=>({title:d.title,author:(d.author||'').split('/')[0].replace(/\s*(저자|저|글|지음)$/,'').trim(),yid:String(d.id),pub:d.publisher,pages:d.pages,genre:genreOf(d.genre),sort:d.genre,sub:[d.publisher,(d.date||'').slice(0,4)].filter(Boolean).join(' · ')}));
  }
  const r=await fetch('https://openlibrary.org/search.json?limit=12&fields=title,author_name,cover_i,number_of_pages_median,first_publish_year&q='+encodeURIComponent(w));if(!r.ok)throw 0;
  return (await r.json()).docs.map(d=>({title:d.title,author:(d.author_name||[]).slice(0,2).join(', '),cover:d.cover_i?`https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg`:'',pages:d.number_of_pages_median,sub:String(d.first_publish_year||'')}));
}
/* 표지 없는 책을 한 권씩 찾아서 채운다 */
const flat=t=>(t||'').replace(/[^\p{L}\p{N}]/gu,'');
async function match(b){
  const t=flat(b.title),who=flat((b.author||'').trim().split(' ').at(-1)),kid=r=>/어린이|유아|청소년/.test(r.sort||'');
  for(const q of [b.title,`${b.title} ${b.author||''}`.trim()]){
    const a=(await search(q)).filter(r=>flat(r.author).includes(who)),same=a.filter(r=>flat(r.title)===t),near=a.filter(r=>flat(r.title).startsWith(t)||flat(r.title).includes('판'+t));
    const r=same.find(r=>!kid(r))||near.find(r=>!kid(r))||same[0]||near[0];if(r)return r;
  }
}
async function fillCovers(){
  const todo=books().filter(b=>!coverUrl(b));let n=0,k=0;
  for(const b of todo){
    toast(`표지 찾는 중 ${++k}/${todo.length}`);
    try{const r=await match(b);
      if(r?.yid&&book(b.id)){const c=await mainColor(coverUrl(r));patch('books',b.id,{yid:r.yid,pub:r.pub,...(c?{color:c}:{})});n++}}catch{}
    await new Promise(r=>setTimeout(r,350));
  }
  toast(todo.length?`${todo.length}권 중 ${n}권 표지를 넣었어요`:'표지 없는 책이 없어요');
}
function add(status){
  const m=modal('책 추가'),i=input('text','',null,{placeholder:'제목이나 작가로 찾기',maxLength:80}),out=el('div');let st=status,n=0;
  const tabs=el('div','tabs'),paint=()=>tabs.replaceChildren(...Object.entries(STATUS).map(([k,t])=>btn('pill'+(st===k?' on':''),()=>{st=k;paint()},t)));paint();
  const save=async r=>{
    const k=id(),b={title:r.title.slice(0,120),status:st,added:Date.now()};if(r.author)b.author=r.author.slice(0,80);if(okUrl(r.cover))b.cover=r.cover;if(num(r.pages))b.pages=num(r.pages);for(const x of ['yid','pub','genre'])if(r[x])b[x]=r[x];
    if(st!=='wish')b.start=iso();if(st==='done'){b.end=iso();if(b.pages)b.at=b.pages}
    if(st==='now')front=k;closeModal();put({['books/'+k]:b});toast('추가했어요',()=>detail(k),'기록하기');const u=coverUrl(b);if(u){const c=await mainColor(u);if(c&&book(k))patch('books',k,{color:c})}
  };
  const manual=()=>btn('res',()=>save({title:i.value.trim()}),el('div','',`"${i.value.trim()}" 직접 추가하기`,el('small','','표지랑 작가는 책 페이지에서 넣을 수 있어요')));
  const run=async()=>{const w=i.value.trim();if(!w)return i.focus();const t=++n;out.replaceChildren(el('div','empty','찾는 중...'));
    let a=[],bad=false;try{a=await search(w)}catch{bad=true}if(t!==n)return;
    out.replaceChildren(...a.map(r=>btn('res',()=>save(r),cover(r),el('div','',el('div','one',r.title),el('small','one',[r.author,r.sub].filter(Boolean).join(' · '))))),...(a.length?[]:[el('div','empty',bad?'지금은 책을 찾을 수 없어요':'찾은 책이 없어요')]),manual())};
  enter(i,run);m.append(tabs,el('div','row',i,btn('pill go',run,'찾기')),out);i.className='find';i.style.flex='1';i.style.width='0';i.focus();
}
/* 표지에서 어울리는 색 뽑기 */
async function mainColor(src){
  try{
    const m=new Image();m.crossOrigin='anonymous';m.src=src;await m.decode();
    const c=document.createElement('canvas');c.width=c.height=24;const x=c.getContext('2d');x.drawImage(m,0,0,24,24);const d=x.getImageData(0,0,24,24).data;let R=0,G=0,B=0,S=0;
    for(let i=0;i<d.length;i+=4){const hi=Math.max(d[i],d[i+1],d[i+2]),lo=Math.min(d[i],d[i+1],d[i+2]),w=.05+(hi-lo)/255;R+=d[i]*w;G+=d[i+1]*w;B+=d[i+2]*w;S+=w}
    return '#'+[R,G,B].map(v=>Math.round(v/S*.55+235*.45).toString(16).padStart(2,'0')).join('');
  }catch{return null}
}
function shrink(file){ // 직접 올린 표지는 작게 줄여서 저장
  return new Promise((ok,no)=>{const m=new Image(),u=URL.createObjectURL(file);m.onerror=no;m.onload=()=>{const k=Math.min(1,300/m.width,450/m.height),c=document.createElement('canvas');c.width=m.width*k;c.height=m.height*k;c.getContext('2d').drawImage(m,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.82))};m.src=u});
}
const flushers=new Set(),flush=()=>[...flushers].forEach(f=>f());addEventListener('pagehide',flush);
const grow=t=>{t.style.height='auto';t.style.height=t.scrollHeight+2+'px'};
function auto(node,fn){let t;const go=()=>{clearTimeout(t);flushers.delete(go);fn(node.value.trim())};node.oninput=()=>{if(node.tagName==='TEXTAREA')grow(node);clearTimeout(t);t=setTimeout(go,800);flushers.add(go)};node.onchange=()=>{if(flushers.has(go))go()};return node}
const TPL={lit:[['one','한 문장으로 말하면'],['plot','줄거리'],['who','마음에 남은 인물'],['scene','좋았던 장면'],['after','다 읽고 나서']],non:[['about','이 책이 하는 이야기'],['why','왜 읽었나'],['key','핵심 내용'],['learn','새로 알게 된 것'],['use','나에게 적용해보기']]};
/* 표지를 누르면 책 기록 창 */
function detail(i){
  if(!book(i))return;unpop();const m=modal('책 기록',null,'wide');
  bookForm(i,m,()=>{const y=m.scrollTop;detail(i);const n=document.querySelector('.modal .in');if(n)n.scrollTop=y});
  const done=btn('pill go',()=>{ // 입력하던 칸과 적어둔 구절까지 저장하고 닫는다. 잘못 적은 칸이 있으면 알려주고 그대로 둔다
    document.querySelector('.toast')?.remove();const q=m.draft?.();document.activeElement?.blur();if(q)q();flush();
    const told=document.querySelector('.toast');if(told&&live)return;closeModal();if(!told)toast('저장했어요')},'저장');
  done.onmousedown=e=>e.preventDefault();m.after(el('div','foot-save',done));
}
function bookForm(i,box,again){
  const b=book(i),save=v=>patch('books',i,v);
  const file=el('input');file.type='file';file.accept='image/*';file.hidden=true;file.onchange=async()=>{if(!file.files[0])return;try{const c=await shrink(file.files[0]);save({cover:c,color:await mainColor(c)});again()}catch{toast('이 사진은 열 수 없어요')}};
  const cv=btn('big-cv',()=>file.click(),cover(b));cv.title='누르면 표지를 바꿀 수 있어요';
  const rate=el('div','rate');for(let n=1;n<=5;n++){const h=btn(n<=(b.rating||0)?'on':'',()=>{save({rating:b.rating===n?null:n});again()},'♥');h.setAttribute('aria-label',`하트 ${n}개`);rate.append(h)}
  const g=el('select');g.append(...['',...GENRES].map(x=>{const o=el('option','',x||'고르기');o.value=x;return o}));g.value=b.genre||'';g.onchange=()=>{save({genre:g.value});g.blur();again()};
  const dates=k=>v=>{const o=book(i),n={...o,[k]:v};if(n.start&&n.end&&n.end<n.start){toast('끝난 날이 시작한 날보다 빨라요');return again()}const st=k==='end'?(v?'done':o.status==='done'?'now':o.status):(v&&o.status==='wish'?'now':o.status),x={[k]:v};if(st!==o.status)x.status=st;save(x);if(st!==o.status)again()};
  const seg=(o,on,fn)=>el('div','tabs',...o.map(([k,t])=>btn('pill'+(on===k?' on':''),()=>fn(k),t)));
  const side=el('div','side',cv,file,el('div','row',rate,ib('heart','인생책',()=>{save({fav:b.fav?null:true});again()},!!b.fav)),
    seg(Object.entries(STATUS),b.status,k=>{move(i,k);again()}),
    el('div','facts',b.status==='now'?field('여기까지',input('number',b.at,v=>save({at:num(v)}),{min:0})):null,field('전체 쪽수',input('number',b.pages,v=>save({pages:num(v)}),{min:0})),field('분야',g),field('출판사',input('text',b.pub,v=>save({pub:v}),{maxLength:60}))));
  if(/^\d+$/.test(b.yid||'')){const a=el('a','dim','예스24에서 보기');a.href='https://www.yes24.com/product/goods/'+b.yid;a.target='_blank';a.rel='noopener noreferrer';side.append(a)}
  const title=input('text',b.title,v=>v?save({title:v}):0,{maxLength:120}),author=input('text',b.author,v=>save({author:v}),{maxLength:80,placeholder:'작가'}),memo=auto(input('text',b.memo,null,{maxLength:100,placeholder:'한줄평'}),v=>save({memo:v}));
  title.className='t1';author.className='t2';memo.className='t3';title.setAttribute('aria-label','제목');author.setAttribute('aria-label','작가');memo.setAttribute('aria-label','한줄평');
  const area=(v,fn,more)=>{const t=auto(input('area',v,null,{maxLength:5000,rows:2,...more}),fn);requestAnimationFrame(()=>grow(t));return t};
  const kind=b.kind||(b.genre&&!LIT.includes(b.genre)?'non':'lit'),write=k=>v=>{const n={...book(i)?.n,[k]:v};if(!v)delete n[k];save({n:Object.keys(n).length?n:null})};
  const main=el('div','main',title,author,memo,el('div','lab',el('span','','독서 노트'),seg([['lit','문학'],['non','비문학']],kind,k=>{save({kind:k});again()})),el('div','fs when',field('시작한 날',input('date',b.start,dates('start'))),field('다 읽은 날',input('date',b.end,dates('end')))),
    ...TPL[kind].map(([k,t])=>field(t,area(b.n?.[k],write(k)))),b.note?field('감상',area(b.note,v=>save({note:v}))):null);
  const qs=quotes().filter(x=>x.book===i).sort((a,b)=>(a.page||0)-(b.page||0)||(a.added||0)-(b.added||0)),nq=input('area','',null,{placeholder:'마음에 남은 구절',maxLength:600,rows:2}),np=input('number','',null,{placeholder:'쪽',min:0}),draft=()=>{const t=nq.value.trim();if(!t)return null;const v={text:t,book:i,added:Date.now()};if(num(np.value))v.page=num(np.value);return ()=>{const {ex,id:_,...mine}=book(i);put({['quotes/'+id()]:v,...(ex?{['books/'+i]:mine}:{})})}},addq=()=>{const q=draft();if(!q)return nq.focus();nq.value=np.value='';q();again()};box.draft=draft;
  nq.oninput=()=>grow(nq);np.className=nq.className='line';np.style.width='70px';np.setAttribute('aria-label','쪽');nq.setAttribute('aria-label','마음에 남은 구절');
  const form=el('div','write',nq,el('div','row end',np,btn('pill go',addq,'추가')));form.hidden=true;
  main.append(lab('이 책의 구절',el('span','dim',qs.length?qs.length+'개':''),el('span','gap'),btn('pill',()=>{form.hidden=!form.hidden;if(!form.hidden){nq.focus();form.scrollIntoView({block:'nearest'})}},'구절 추가')),form,...qs.map(x=>el('div','said',x.text,el('small','',x.page?`${x.page}p · `:'',btn('',()=>{const {id:k,...v}=x;put({['quotes/'+k]:null});again();toast('지웠어요',()=>{put({['quotes/'+k]:v});again()})},'지우기')))));
  const link=input('url',b.link,v=>{if(v&&!/^https:\/\//.test(v))return toast('https로 시작하는 주소를 넣어주세요');save({link:v});again()},{placeholder:'노션에 따로 쓴 글이 있으면 주소를 붙여주세요'});
  const lk=field('노션 링크',link);lk.classList.add('last');main.append(lk,el('div','row end last',/^https:\/\//.test(b.link||'')?btn('pill',()=>window.open(b.link,'_blank','noopener'),'노션에서 열기'):null,el('span','gap'),btn('dim',()=>{const mine=quotes().filter(x=>x.book===i),del={['books/'+i]:null},back={['books/'+i]:D.books[i]};for(const x of mine){del['quotes/'+x.id]=null;back['quotes/'+x.id]=D.quotes[x.id]}flushers.clear();closeModal();put(del);if(VIEW==='book')render(true);toast('책을 지웠어요',()=>{put(back);if(VIEW==='book')render(true)})},'이 책 지우기')));
  box.append(el('div','bk',side,main));
}
function settings(){
  const Y=String(new Date().getFullYear()),s=set(),m=modal('설정'),goal=input('number',D.years?.[Y]?.goal,null,{min:0,inputMode:'numeric'}),key=input('url',s.y24,null,{autocomplete:'off',placeholder:'https://script.google.com/macros/s/.../exec'});
  const save=()=>{const g=num(goal.value)||null,k=key.value.trim(),old=s.y24||'';
    if(k&&!GAS.test(k))return key.focus(),toast('script.google.com으로 시작해서 /exec로 끝나는 주소예요');
    closeModal();if(g!==(D.years?.[Y]?.goal||null))patch('years',Y,{goal:g});if(k!==old)patch('set','main',{y24:k});
    if(live)toast(k===old?'저장했어요':k?'저장했어요. 이제 예스24에서 책을 찾아요':'저장했어요. 예스24 연결을 지웠어요')};
  m.append(el('div','fs',field(`${Y}년 목표 (권)`,goal)),
    el('div','fs',field('예스24 연결 주소',key)),s.y24?el('div','row',btn('pill',()=>{closeModal();fillCovers()},'표지 없는 책 한번에 채우기')):el('p','dim','연결하면 책을 찾을 때 표지, 작가, 출판사, 쪽수가 자동으로 들어와요.'));
  enter(goal,save);enter(key,save);m.after(el('div','foot-save',btn('pill go',save,'저장')));
}
function fillEx(){const c={};for(const k of ['books','quotes'])for(const [i,v] of Object.entries(EXAMPLES[k]))c[`${k}/${i}`]={...v,ex:true};for(const k of ['awards','years'])for(const [i,v] of Object.entries(EXAMPLES[k]))if(!D[k]?.[i])c[`${k}/${i}`]={...v,ex:true};put(c)}
function clearEx(){
  const c={},back={},gone=i=>D.books?.[i]?.ex||D.quotes?.[i]?.ex;
  for(const k of ['books','quotes'])for(const [i,v] of Object.entries(D[k]||{}))if(v.ex)c[`${k}/${i}`]=null;
  for(const [Y,v] of Object.entries(D.awards||{})){const n={...v};delete n.ex;for(const x of ['lit','non','quote'])if(gone(n[x]))delete n[x];if(v.ex&&n.author&&!books().some(b=>!b.ex&&b.author===n.author))delete n.author;c['awards/'+Y]=Object.keys(n).length?n:null}
  for(const [Y,v] of Object.entries(D.years||{})){const n={...v};delete n.ex;if(n.face)n.face=n.face.filter(i=>!gone(i));if(!n.face?.length)delete n.face;const e=EXAMPLES.years[Y];if(v.ex&&e){if(n.letter===e.letter)delete n.letter;if(n.goal===e.goal)delete n.goal}c['years/'+Y]=Object.keys(n).length?n:null}
  for(const p in c){const [k,i]=p.split('/');back[p]=D[k][i]}
  put(c);toast('예시를 비웠어요',()=>put(back));
}
/* 이미지로 저장 */
async function share(name,make){
  const m=modal(name+' 저장');m.append(el('div','empty','그리는 중...'));
  try{
    const shots=await make(),row=el('div','shots');row.style.maxWidth='none';
    const framed=self!==top,save=s=>{if(framed)return void window.open(s.url,'_blank');const a=el('a');a.href=s.url;a.download=s.name+'.png';document.body.append(a);a.click();a.remove()};
    for(const s of shots){const b=await new Promise(r=>s.canvas.toBlob(r,'image/png'));s.url=URL.createObjectURL(b);const i=new Image();i.src=s.url;i.alt=s.name;row.append(el('figure','',i,btn('pill',()=>save(s),framed?'새 탭에서 열기':'저장')))}
    if(!m.isConnected)return;m.replaceChildren(row,framed?'':el('div','row',btn('pill go',async()=>{for(const s of shots){save(s);await new Promise(r=>setTimeout(r,400))}},'모두 저장')),el('p','dim',framed?'새 탭에서 그림을 오른쪽 클릭(폰은 길게 누르기)해서 저장해주세요.':'저장이 안 되면 그림을 오른쪽 클릭(폰은 길게 누르기)해서 저장해주세요.'));
  }catch(e){console.error(e);m.replaceChildren(el('div','empty','그림을 만들지 못했어요. 다시 해주세요'))}
}
let tt;
function toast(text,undo,name='되돌리기'){document.querySelector('.toast')?.remove();clearTimeout(tt);const t=el('div','toast',text);t.setAttribute('role','status');if(undo)t.append(btn('',()=>{t.remove();undo()},name));document.body.append(t);tt=setTimeout(()=>t.remove(),6000)}

let day=iso(),size;
const roll=()=>{if(iso()!==day){day=iso();view=null;if(live)render()}};
setInterval(roll,5000);document.addEventListener('visibilitychange',roll);
addEventListener('resize',()=>{clearTimeout(size);size=setTimeout(()=>{if(live&&document.activeElement?.id!=='find')render()},120)});
if(q.has('room')&&!ROOM)message('위젯 주소를 확인해주세요');else connect();
