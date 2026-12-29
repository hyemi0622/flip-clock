// SNS용 그림(4:5). 표지를 못 불러오면 제목이 적힌 표지로 그린다
export const coverUrl=b=>b.cover||(/^\d{3,12}$/.test(b.yid||'')?`https://image.yes24.com/goods/${b.yid}/L`:'');
// 책등 사진(없는 책은 가로가 넓은 '사진 없음' 그림이 온다)
export const spineUrl=b=>/^\d{3,12}$/.test(b.yid||'')?`https://image.yes24.com/goods/${b.yid}/SIDE/L`:'';
const INK='#44464b',SUB='#7d7b77',W=1080,H=1350,F='"Gowun Batang",AppleMyungjo,serif';
const sheet=(w,h,bg)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,w,h);return [c,x]};
async function photo(src){if(!src)return null;try{const m=new Image();m.crossOrigin='anonymous';m.src=src;await Promise.race([m.decode(),new Promise((_,n)=>setTimeout(n,6000))]);return m}catch{return null}}
function lines(x,text,w,max=99){const out=[];for(const para of String(text).split('\n')){let l='';for(const ch of para){if(x.measureText(l+ch).width>w&&l){const s=l.lastIndexOf(' ');if(s>l.length*.6&&ch!==' '){out.push(l.slice(0,s));l=l.slice(s+1)+ch}else{out.push(l);l=ch.trim()}}else l+=ch}out.push(l)}if(out.length>max){out.length=max;out[max-1]=out[max-1].slice(0,-1)+'…'}return out}
const text=(x,ls,px,py,lh)=>ls.forEach((l,i)=>x.fillText(l,px,py+i*lh));
const ready=()=>Promise.all([document.fonts.load(`700 40px "Gowun Batang"`,'가'),document.fonts.load(`40px "Gowun Batang"`,'가')]).catch(()=>{});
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
