// 사진 배경 지우기. 사진은 이 브라우저 안에서만 처리하고 밖으로 보내지 않는다.
// 모델: U2-Netp (Apache-2.0, https://github.com/xuebinqin/U-2-Net), 실행: onnxruntime-web (MIT)
const ORT='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/',MODEL='https://huggingface.co/BritishWerewolf/U-2-Netp/resolve/main/onnx/model.onnx';
let ready;
const start=()=>ready||=(async()=>{const o=await import(ORT+'ort.wasm.min.mjs');o.env.wasm.wasmPaths=ORT;o.env.wasm.numThreads=1;return[o,await o.InferenceSession.create(MODEL)]})().catch(e=>{ready=null;throw e});
export async function shrink(f,max){const b=await createImageBitmap(f),k=Math.min(1,max/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.max(1,b.width*k|0);c.height=Math.max(1,b.height*k|0);const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(b,0,0,c.width,c.height);return c}
export const pack=c=>c.toDataURL('image/webp',.86);
export async function cut(f){
 const c=await shrink(f,480),W=c.width,H=c.height,g=c.getContext('2d',{willReadFrequently:true}),im=g.getImageData(0,0,W,H),p=im.data;
 let clear=0;for(let i=3;i<p.length;i+=4)if(p[i]<20)clear++;
 if(clear<W*H*.05){
  let m;try{const[o,s]=await start(),N=320,t=document.createElement('canvas');t.width=t.height=N;const q=t.getContext('2d');q.drawImage(c,0,0,N,N);const a=q.getImageData(0,0,N,N).data,x=new Float32Array(3*N*N);let hi=1;for(let i=0;i<a.length;i++)if(i%4!==3&&a[i]>hi)hi=a[i];
   for(let i=0;i<N*N;i++){x[i]=(a[i*4]/hi-.485)/.229;x[N*N+i]=(a[i*4+1]/hi-.456)/.224;x[2*N*N+i]=(a[i*4+2]/hi-.406)/.225}
   const out=await s.run({[s.inputNames[0]]:new o.Tensor('float32',x,[1,3,N,N])}),y=out[s.outputNames[0]].data;let lo=1e9,up=-1e9;for(let i=0;i<N*N;i++){lo=Math.min(lo,y[i]);up=Math.max(up,y[i])}
   const mk=q.createImageData(N,N);for(let i=0;i<N*N;i++)mk.data[i*4+3]=Math.max(0,Math.min(1,((y[i]-lo)/(up-lo||1)-.35)/.4))*255;q.putImageData(mk,0,0);
   const big=document.createElement('canvas');big.width=W;big.height=H;const bg=big.getContext('2d');bg.imageSmoothingQuality='high';bg.drawImage(t,0,0,W,H);m=bg.getImageData(0,0,W,H).data}catch(e){console.error(e);return{s:pack(c),ok:false}}
  let keep=0;for(let i=3;i<p.length;i+=4){p[i]=m[i];if(m[i]>128)keep++}
  if(keep<W*H*.01)return{s:pack(c),ok:false};g.putImageData(im,0,0)}
 let a=W,b=H,r=0,d=0;for(let i=0;i<W*H;i++)if(p[i*4+3]>24){const x=i%W,v=i/W|0;if(x<a)a=x;if(x>r)r=x;if(v<b)b=v;if(v>d)d=v}
 const o=document.createElement('canvas');o.width=r-a+1;o.height=d-b+1;o.getContext('2d').drawImage(c,-a,-b);return{s:pack(o),ok:true}}
