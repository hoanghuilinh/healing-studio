/* eslint-disable */
// @ts-nocheck
// The Finish step of Gradient Builder (feralui.dev/gradients), by Linh and Sarthak Navalekar,
// recovered from the site's production bundle (assets/JapaneseGradients-CYj_uX5Z.js, 21/12/2026).
// Ci, r2 and ay (the noise tile and its strength) are the original code as it was, except that
// canvases come from OffscreenCanvas when there is no document (Web Worker). soften() and noise()
// copy, line for line, the two steps the original runs after drawing a picture: the blur in
// function so() and the grain in function w2(). Do not "tidy" the maths.
// Ci
const Ci=e=>Math.max(0,Math.min(100,e))/100*.5;

// g1
let g1=null;

// d1
let d1=null;

// ds
const ds=256;

// r2
function r2(){if(d1)return d1;const e=(typeof document<"u"?document.createElement("canvas"):new OffscreenCanvas(1,1));e.width=e.height=ds;const t=e.getContext("2d"),s=t.createImageData(ds,ds),o=s.data;for(let a=0;a<o.length;a+=4){const i=Math.round((Math.random()+Math.random())/2*255);o[a]=o[a+1]=o[a+2]=i,o[a+3]=255}return t.putImageData(s,0,0),d1=e,e}

// ay
function ay(e,t){let s=g1;if(!s||s.width!==e||s.height!==t){s=g1??(g1=(typeof document<"u"?document.createElement("canvas"):new OffscreenCanvas(1,1))),s.width=e,s.height=t;const o=s.getContext("2d");o.imageSmoothingEnabled=!1;const a=r2();for(let i=0;i<t;i+=ds)for(let l=0;l<e;l+=ds)o.drawImage(a,l,i)}return s}
/** Soften: draws `paint` blurred by soften/900 of the long side, scaled up so the edges stay full (from so()). */
function soften(i,e,t,d,paint){const r=typeof document<"u"?document.createElement("canvas"):new OffscreenCanvas(1,1);r.width=e,r.height=t;const h=r.getContext("2d");h.clearRect(0,0,e,t),paint(h);const u=d/900*Math.max(e,t);i.filter=`blur(${u}px)`;const f=1+u*2.5/Math.max(e,t);i.drawImage(r,(e-e*f)/2,(t-t*f)/2,e*f,t*f),i.filter="none"}

/** Noise: the film grain overlay, 0..100 (from w2()). */
function noise(e,t,s,grain){grain>0&&(e.globalAlpha=Ci(grain),e.globalCompositeOperation="overlay",e.imageSmoothingEnabled=!1,e.drawImage(ay(t,s),0,0),e.globalAlpha=1,e.globalCompositeOperation="source-over",e.imageSmoothingEnabled=!0)}

export { soften, noise };
