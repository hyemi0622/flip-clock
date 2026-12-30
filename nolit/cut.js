// 사진 배경 지우기. 사진은 이 브라우저 안에서만 처리하고 밖으로 보내지 않는다.
// 모델: U2-Netp (Apache-2.0, https://github.com/xuebinqin/U-2-Net), 실행: onnxruntime-web (MIT)
const ORT='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/',MODEL='https://huggingface.co/BritishWerewolf/U-2-Netp/resolve/main/onnx/model.onnx';
let ready;
const start=()=>ready||=(async()=>{const o=await import(ORT+'ort.wasm.min.mjs');o.env.wasm.wasmPaths=ORT;o.env.wasm.numThreads=1;return[o,await o.InferenceSession.create(MODEL)]})().catch(e=>{ready=null;throw e});
export async function shrink(f,max){const b=await createImageBitmap(f),k=Math.min(1,max/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.max(1,b.width*k|0);c.height=Math.max(1,b.height*k|0);const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(b,0,0,c.width,c.height);return c}
export const pack=c=>c.toDataURL('image/webp',.86);
/* 배경이 한 가지 색이면 모델 없이 색으로 딴다. 가장자리에서 이어진 배경색만 지우고, 갇힌 배경은 모델에게 물어본다 */
function flat(p,W,H){
 const N=W*H,ed=[];for(let x=0;x<W;x++)ed.push(x,(H-1)*W+x);for(let y=1;y<H-1;y++)ed.push(y*W,y*W+W-1);
 const mid=k=>ed.map(i=>p[i*4+k]).sort((a,b)=>a-b)[ed.length>>1],B=[mid(0),mid(1),mid(2)],far=i=>Math.hypot(p[i*4]-B[0],p[i*4+1]-B[1],p[i*4+2]-B[2]);
 if(ed.filter(i=>far(i)<12).length<ed.length*.7)return null;
 const D=new Float32Array(N);for(let i=0;i<N;i++)D[i]=far(i);
 const out=new Uint8Array(N),near=i=>{const x=i%W,r=[];if(x)r.push(i-1);if(x<W-1)r.push(i+1);if(i>=W)r.push(i-W);if(i<N-W)r.push(i+W);return r},
  spread=(L,v)=>{for(let k=0;k<L.length;k++)for(const j of near(L[k]))if(!out[j]&&D[j]<30){out[j]=v;L.push(j)}return L};
 const s0=ed.filter(i=>D[i]<30);s0.forEach(i=>out[i]=1);spread(s0,1);
 const pk=[];for(let i=0;i<N;i++)if(!out[i]&&D[i]<12){out[i]=2;const L=spread([i],2);if(L.length>N*.0003)pk.push(L)}
 for(let i=0;i<N;i++)if(out[i]===2)out[i]=0;
 /* 압축 때문에 생긴 외딴 점은 지운다 */
 const see=new Uint8Array(N);for(let i=0;i<N;i++){if(out[i]||see[i])continue;see[i]=1;const L=[i];for(let k=0;k<L.length;k++)for(const j of near(L[k]))if(!out[j]&&!see[j]){see[j]=1;L.push(j)}if(L.length<N*.0008)for(const j of L)out[j]=1}
 return{D,out,pk,near}}
/* 경계 두 칸은 배경색이 섞인 만큼 투명하게 하고, 색은 바로 안쪽 색으로 바꾼다 */
function rim(p,W,H,{D,out,near}){
 const N=W*H,z=new Uint8Array(N);let L=[];for(let i=0;i<N;i++)if(out[i]){p[i*4+3]=0;z[i]=9;L.push(i)}
 for(let s=1;s<3;s++){const M=[];for(const i of L)for(const j of near(i))if(!z[j]){z[j]=s;M.push(j)}L=M}
 const q=p.slice();for(let i=0;i<N;i++){if(z[i]!==1&&z[i]!==2)continue;const x=i%W,y=i/W|0;let b=-1,bd=0;
  for(let v=-3;v<4;v++)for(let u=-3;u<4;u++){const X=x+u,Y=y+v;if(X<0||Y<0||X>=W||Y>=H)continue;const j=Y*W+X;if(z[j])continue;const w=1/(u*u+v*v);if(w>bd){bd=w;b=j}}
  if(b<0){if(D[i]<90)p[i*4+3]=0;continue}const a=Math.max(0,Math.min(1,D[i]/Math.max(30,D[b])));if(a<.92)for(let k=0;k<3;k++)p[i*4+k]=q[b*4+k];p[i*4+3]=a<.92?a*255:255}}
async function guess(c,W,H){const[o,s]=await start(),N=320,t=document.createElement('canvas');t.width=t.height=N;const q=t.getContext('2d');q.drawImage(c,0,0,N,N);const a=q.getImageData(0,0,N,N).data,x=new Float32Array(3*N*N);let hi=1;for(let i=0;i<a.length;i++)if(i%4!==3&&a[i]>hi)hi=a[i];
 for(let i=0;i<N*N;i++){x[i]=(a[i*4]/hi-.485)/.229;x[N*N+i]=(a[i*4+1]/hi-.456)/.224;x[2*N*N+i]=(a[i*4+2]/hi-.406)/.225}
 const out=await s.run({[s.inputNames[0]]:new o.Tensor('float32',x,[1,3,N,N])}),y=out[s.outputNames[0]].data;let lo=1e9,up=-1e9;for(let i=0;i<N*N;i++){lo=Math.min(lo,y[i]);up=Math.max(up,y[i])}
 const mk=q.createImageData(N,N);for(let i=0;i<N*N;i++)mk.data[i*4+3]=Math.max(0,Math.min(1,((y[i]-lo)/(up-lo||1)-.35)/.4))*255;q.putImageData(mk,0,0);
 const big=document.createElement('canvas');big.width=W;big.height=H;const bg=big.getContext('2d');bg.imageSmoothingQuality='high';bg.drawImage(t,0,0,W,H);return bg.getImageData(0,0,W,H).data}
export async function cut(f,max=480){
 const c=await shrink(f,max),W=c.width,H=c.height,g=c.getContext('2d',{willReadFrequently:true}),im=g.getImageData(0,0,W,H),p=im.data;
 let clear=0;for(let i=3;i<p.length;i+=4)if(p[i]<20)clear++;
 if(clear<W*H*.05){
  const F=flat(p,W,H);let kept=0;if(F)for(const v of F.out)if(!v)kept++;
  if(F&&kept>W*H*.01&&kept<W*H*.97){
   if(F.pk.length)try{const m=await guess(c,W,H);for(const L of F.pk){let t=0;for(const i of L)t+=m[i*4+3];if(t/L.length<60)for(const i of L)F.out[i]=1}}catch(e){console.error(e)}
   rim(p,W,H,F)}
  else{let m;try{m=await guess(c,W,H)}catch(e){console.error(e);return{s:pack(c),ok:false}}
   let keep=0;for(let i=3;i<p.length;i+=4){p[i]=m[i];if(m[i]>128)keep++}
   if(keep<W*H*.01)return{s:pack(c),ok:false}}
  g.putImageData(im,0,0)}
 let a=W,b=H,r=0,d=0;for(let i=0;i<W*H;i++)if(p[i*4+3]>24){const x=i%W,v=i/W|0;if(x<a)a=x;if(x>r)r=x;if(v<b)b=v;if(v>d)d=v}
 const o=document.createElement('canvas');o.width=r-a+1;o.height=d-b+1;o.getContext('2d').drawImage(c,-a,-b);return{s:pack(o),ok:true}}
