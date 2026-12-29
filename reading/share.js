// SNS용 그림(4:5). 표지를 못 불러오면 제목이 적힌 표지로 그린다
export const coverUrl=b=>b.cover||(/^\d{3,12}$/.test(b.yid||'')?`https://image.yes24.com/goods/${b.yid}/L`:'');
// 책등 사진(없는 책은 가로가 넓은 '사진 없음' 그림이 온다)
export const spineUrl=b=>/^\d{3,12}$/.test(b.yid||'')?`https://image.yes24.com/goods/${b.yid}/SIDE/L`:'';
const INK='#44464b',SUB='#7d7b77',W=1080,H=1350,F='"Gowun Batang",AppleMyungjo,serif';
const sheet=(w,h,bg)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,w,h);return [c,x]};
const pale=(hex,k=.6)=>'#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*(1-k)+252*k).toString(16).padStart(2,'0')).join('');
async function photo(src){if(!src)return null;try{const m=new Image();m.crossOrigin='anonymous';m.src=src;await Promise.race([m.decode(),new Promise((_,n)=>setTimeout(n,6000))]);return m}catch{return null}}
function lines(x,text,w,max=99){const out=[];for(const para of String(text).split('\n')){let l='';for(const ch of para){if(x.measureText(l+ch).width>w&&l){const s=l.lastIndexOf(' ');if(s>l.length*.6&&ch!==' '){out.push(l.slice(0,s));l=l.slice(s+1)+ch}else{out.push(l);l=ch.trim()}}else l+=ch}out.push(l)}if(out.length>max){out.length=max;out[max-1]=out[max-1].slice(0,-1)+'…'}return out}
const text=(x,ls,px,py,lh)=>ls.forEach((l,i)=>x.fillText(l,px,py+i*lh));
function shadow(x,on){x.shadowColor=on?'#00000030':'transparent';x.shadowBlur=on?34:0;x.shadowOffsetY=on?14:0}
async function drawCover(x,b,l,t,w,color){
  const h=w*1.5,m=await photo(coverUrl(b));shadow(x,true);x.fillStyle=color;x.fillRect(l,t,w,h);shadow(x,false);
  if(m){const k=Math.max(w/m.width,h/m.height),sw=w/k,sh=h/k;x.drawImage(m,(m.width-sw)/2,(m.height-sh)/2,sw,sh,l,t,w,h)}
  else{x.strokeStyle='#3f3c3a55';x.lineWidth=2;x.strokeRect(l+w*.07,t+w*.07,w*.86,h-w*.14);x.fillStyle='#3f3c3a';x.textAlign='center';x.font=`700 ${w*.12}px ${F}`;text(x,lines(x,b.title,w*.7,4),l+w/2,t+w*.32,w*.16);x.font=`${w*.07}px ${F}`;x.fillText(b.author||'',l+w/2,t+h-w*.17,w*.75);x.textAlign='left'}
  x.fillStyle='#ffffff40';x.fillRect(l+w*.025,t,w*.02,h);
}
function slip(x,l,t,w,rows){
  const h=rows.reduce((n,r)=>n+r.s*1.55,0)+64;shadow(x,true);x.fillStyle='#fffefc';x.fillRect(l,t,w,h);shadow(x,false);x.save();x.translate(l+w/2,t);x.rotate(-.04);x.fillStyle='#efdcd6dd';x.fillRect(-75,-20,150,40);x.restore();
  let y=t+36;for(const r of rows){x.font=`${r.b?700:400} ${r.s}px ${F}`;x.fillStyle=r.c||INK;y+=r.s*1.1;x.fillText(r.t,l+32,y,w-64);y+=r.s*.45}return h;
}
const mark=(x,t)=>{x.fillStyle=SUB;x.font=`30px ${F}`;x.fillText(t,70,110)};
const ready=()=>Promise.all([document.fonts.load(`700 40px "Gowun Batang"`,'가'),document.fonts.load(`40px "Gowun Batang"`,'가')]).catch(()=>{});
export async function awardShots(year,a,colorOf){
  await ready();const out=[];
  for(const [k,name] of [['lit','올해의 문학'],['non','올해의 비문학']])if(a[k]){
    const b=a[k],col=colorOf(b),[c,x]=sheet(W,H,pale(col));mark(x,`${year} ${name}`);await drawCover(x,b,270,190,540,col);
    x.font=`32px ${F}`;const rows=[...(b.memo?lines(x,b.memo,456,3).map(t=>({t,s:32})):[]),{t:b.title,s:36,b:1},{t:b.author||'',s:28,c:SUB}];if(b.rating)rows.push({t:'♥'.repeat(b.rating),s:30,c:'#e0302d'});
    slip(x,430,850,520,rows);out.push({name:`${year} ${name}`,canvas:c});
  }
  if(a.quote){const [c,x]=sheet(W,H,pale(a.quote.color));mark(x,`${year} 올해의 문장`);x.font=`42px ${F}`;let ls=lines(x,a.quote.text,680,16),s=42;if(ls.length>11){s=34;x.font=`34px ${F}`;ls=lines(x,a.quote.text,680,20)}
    const h=ls.length*s*1.8+230,t=(H-h)/2;shadow(x,true);x.fillStyle='#fffefc';x.fillRect(140,t,800,h);shadow(x,false);x.save();x.translate(540,t);x.rotate(-.03);x.fillStyle='#efdcd6dd';x.fillRect(-110,-26,220,52);x.restore();
    x.fillStyle=INK;x.font=`${s}px ${F}`;text(x,ls,200,t+120,s*1.8);x.fillStyle=SUB;x.font=`28px ${F}`;x.fillText(a.quote.from,200,t+h-60,680);out.push({name:`${year} 올해의 문장`,canvas:c})}
  if(a.author){const bs=a.author.books.slice(0,9),[c,x]=sheet(W,H,pale(colorOf(bs[0]||{title:a.author.name})));mark(x,`${year} 올해의 작가`);x.textAlign='center';x.fillStyle=INK;x.font=`700 76px ${F}`;x.fillText(a.author.name,540,330,900);x.font=`32px ${F}`;x.fillStyle=SUB;x.fillText(`지금까지 ${a.author.books.length}권을 읽었어요`,540,400);x.textAlign='left';
    const n=Math.min(bs.length<3?bs.length:3,3),w=bs.length>3?190:240,g=46,left=(W-(n*w+(n-1)*g))/2;for(let i=0;i<bs.length;i++)await drawCover(x,bs[i],left+i%n*(w+g),(bs.length>3?470:560)+Math.floor(i/n)*(w*1.5+34),w,colorOf(bs[i]));out.push({name:`${year} 올해의 작가`,canvas:c})}
  return out;
}
export async function shelfShots(year,bs,info,colorOf){
  await ready();const per=18,n=Math.ceil(bs.length/per),w=W*n,bg='#f4f1ed',[c,x]=sheet(w,H,bg),base=930;
  const pics=await Promise.all(bs.map(async b=>{const m=await photo(spineUrl(b).replace(/L$/,'XL'));return m&&m.width/m.height<.5?{m,real:true}:{m:await photo(coverUrl(b))}}));
  const hs=bs.map(b=>520+([...b.title].reduce((s,ch)=>s*31+ch.codePointAt(0)>>>0,7)%130)),ws=bs.map((b,i)=>pics[i].real?Math.max(34,Math.min(170,hs[i]*pics[i].m.width/pics[i].m.height*1.1)):Math.max(44,Math.min(74,28+(b.pages||220)/11))),max=(w-140)/ws.reduce((a,b)=>a+b+4,0),k=Math.min(1,max);let l=70;
  bs.forEach((b,i)=>{const bw=ws[i]*k,h=hs[i],{m,real}=pics[i];x.fillStyle=colorOf(b);x.fillRect(l,base-h,bw,h);
    if(real)x.drawImage(m,l,base-h,bw,h);else if(m){const sw=m.height*bw/h;x.drawImage(m,(m.width-sw)/2,0,sw,m.height,l,base-h,bw,h)}
    if(!real){if(m){x.fillStyle='#fffffff0';x.fillRect(l+bw*.16,base-h+22,bw*.68,h-120)}x.save();x.translate(l+bw/2,base-h+40);x.rotate(Math.PI/2);x.fillStyle='#3f3c3a';x.font=`700 ${Math.min(30,bw*.46)}px ${F}`;x.textBaseline='middle';x.fillText(b.title,0,0,h-156);x.restore();x.textBaseline='alphabetic'}
    if(b.fav){x.fillStyle='#e0302d';x.font='30px sans-serif';x.textAlign='center';x.fillText('♥',l+bw/2,base-h-16);x.textAlign='left'}l+=bw+4*k});
  x.fillStyle=INK;x.fillRect(0,base,w,8);x.font=`700 54px ${F}`;x.fillText(`shelf of ${year}`,70,base+110);
  if(info.letter){x.font=`32px ${F}`;x.fillStyle=SUB;text(x,lines(x,info.letter,n>1?900:480,4),70,base+175,52)}
  const g={};for(const b of bs)if(b.genre)g[b.genre]=(g[b.genre]||0)+1;const top=Object.entries(g).sort((a,b)=>b[1]-a[1])[0];
  const st=[`${year}년 총 ${bs.length}권`,`인생책 ${bs.filter(b=>b.fav).length}권`,`하트 다섯 개 ${bs.filter(b=>b.rating===5).length}권`,top?`가장 많이 읽은 분야 ${top[0]}`:''].filter(Boolean);x.font=`32px ${F}`;x.fillStyle=INK;text(x,st,w-450,base+110,54);
  if(n===1)return [{name:`${year} 책장`,canvas:c}];
  const parts=[...Array(n)].map((_,i)=>{const [p,y]=sheet(W,H,bg);y.drawImage(c,-i*W,0);return {name:`${year} 책장 ${i+1}`,canvas:p}});return [...parts,{name:`${year} 책장 전체`,canvas:c}];
}
