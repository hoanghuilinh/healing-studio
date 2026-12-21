/* eslint-disable */
// @ts-nocheck
// Kasane dial data and normaliser, from Gradient Builder (feralui.dev/gradients), by Linh and
// Sarthak Navalekar: the original code recovered from the site's production bundle
// (assets/JapaneseGradients-CYj_uX5Z.js, 21/12/2026), kept exactly as it was. It is the small part
// the Studio needs at once (to read saves and show dials); the drawing code is in kasane-original.js, loaded
// only when a picture of this style is drawn. Do not reformat or "tidy" it.
// Ft
const Ft=(e,t,s=0,o=100)=>typeof e=="number"&&Number.isFinite(e)?Math.min(o,Math.max(s,e)):t;

// Us
const Us={blend:85,hand:20,tooth:24,tilt:0,curve:0,melt:0,shift:0,glow:0,vivid:0,grit:0};

// ls
const ls=e=>({blend:Ft(e==null?void 0:e.blend,Us.blend),hand:Ft(e==null?void 0:e.hand,Us.hand),tooth:Ft(e==null?void 0:e.tooth,Us.tooth),tilt:Ft(e==null?void 0:e.tilt,Us.tilt,-90,90),curve:Ft(e==null?void 0:e.curve,Us.curve,-100,100),melt:Ft(e==null?void 0:e.melt,Us.melt,-100,100),shift:Ft(e==null?void 0:e.shift,Us.shift,-100,100),glow:Ft(e==null?void 0:e.glow,Us.glow),vivid:Ft(e==null?void 0:e.vivid,Us.vivid,-100,100),grit:Ft(e==null?void 0:e.grit,Us.grit)});
export { ls as kasaneNorm, Us as KASANE_DEFAULTS };
