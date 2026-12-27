/* Finds the main thing in a photo, on this phone. Model: U2-Net small (Apache-2.0), run by ONNX Runtime Web (MIT). */
importScripts('ort.wasm.min.js');
ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=location.href.replace(/[^/]*$/,'');
const N=320,M=[.485,.456,.406],S=[.229,.224,.225];let ses;
const start=()=>ses||=fetch('u2netp.onnx').then(r=>{if(!r.ok)throw Error('model '+r.status);return r.arrayBuffer()}).then(b=>ort.InferenceSession.create(new Uint8Array(b),{executionProviders:['wasm']}));
/* how likely each point belongs to the subject, 0 to 1 */
const find=async px=>{const s=await start(),t=new Float32Array(3*N*N);let top=1;for(let i=0;i<px.length;i+=4)top=Math.max(top,px[i],px[i+1],px[i+2]);
  for(let i=0;i<N*N;i++)for(let c=0;c<3;c++)t[c*N*N+i]=(px[i*4+c]/top-M[c])/S[c];
  const o=await s.run({[s.inputNames[0]]:new ort.Tensor('float32',t,[1,3,N,N])}),d=o[s.outputNames[0]].data;let lo=1,hi=0;for(const v of d){if(v<lo)lo=v;if(v>hi)hi=v}
  const m=new Float32Array(N*N);for(let i=0;i<m.length;i++)m[i]=(d[i]-lo)/Math.max(1e-6,hi-lo);return{m,hi}};
/* average over a square around each point */
const box=(a,w,h,r)=>{const t=new Float32Array(a.length),o=new Float32Array(a.length);
  for(let y=0;y<h;y++){let s=0,n=0;const k=y*w;for(let x=0;x<Math.min(r,w);x++){s+=a[k+x];n++}for(let x=0;x<w;x++){if(x+r<w){s+=a[k+x+r];n++}if(x-r-1>=0){s-=a[k+x-r-1];n--}t[k+x]=s/n}}
  for(let x=0;x<w;x++){let s=0,n=0;for(let y=0;y<Math.min(r,h);y++){s+=t[y*w+x];n++}for(let y=0;y<h;y++){if(y+r<h){s+=t[(y+r)*w+x];n++}if(y-r-1>=0){s-=t[(y-r-1)*w+x];n--}o[y*w+x]=s/n}}return o};
/* fits the rough outline to the real edges in the photo (guided filter), then makes it crisp */
const edge=(px,p,w,h)=>{const n=w*h,g=new Float32Array(n),r=Math.max(4,Math.round(Math.max(w,h)/90)),mul=(a,b)=>a.map((v,i)=>v*b[i]);for(let i=0;i<n;i++)g[i]=(px[i*4]*.3+px[i*4+1]*.59+px[i*4+2]*.11)/255;
  const mg=box(g,w,h,r),mp=box(p,w,h,r),gp=box(mul(g,p),w,h,r),gg=box(mul(g,g),w,h,r),a=new Float32Array(n),b=new Float32Array(n);for(let i=0;i<n;i++){a[i]=(gp[i]-mg[i]*mp[i])/(gg[i]-mg[i]*mg[i]+.0008);b[i]=mp[i]-a[i]*mg[i]}
  const A=box(a,w,h,r),B=box(b,w,h,r),o=new Uint8ClampedArray(n);for(let i=0;i<n;i++){const v=Math.max(0,Math.min(1,(A[i]*g[i]+B[i]-.38)/.34));o[i]=255*v*v*(3-2*v)}return o};
onmessage=async e=>{const{id,job,px,p,w,h}=e.data;try{if(job==='find'){const r=await find(px);postMessage({id,...r},[r.m.buffer])}else{const o=edge(px,p,w,h);postMessage({id,o},[o.buffer])}}catch(x){ses=null;postMessage({id,bad:String(x?.message||x)})}};
