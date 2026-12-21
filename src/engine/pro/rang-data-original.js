/* eslint-disable */
// @ts-nocheck
// Rang dial data and normaliser, from Gradient Builder (feralui.dev/gradients), by Linh and
// Sarthak Navalekar: the original code recovered from the site's production bundle
// (assets/JapaneseGradients-CYj_uX5Z.js, 21/12/2026), kept exactly as it was. It is the small part
// the Studio needs at once (to read saves and show dials); the drawing code is in rang-original.js, loaded
// only when a picture of this style is drawn. Do not reformat or "tidy" it.
// ga
const ga=[{id:"lens",label:"Lens",face:0},{id:"drop",label:"Drop",face:0},{id:"drip",label:"Drip",face:0},{id:"wave",label:"Wave",face:0},{id:"ribbon",label:"Ribbon",face:0},{id:"eye",label:"Eye",face:0},{id:"aura",label:"Aura",face:0},{id:"pull",label:"Pull",face:0}];

// St
const St={form:"lens",size:50,tip:50,edge:35,light:0,dark:25,bend:50,ground:-58,split:58,calm:0,night:0,glow:0,grain:28,optics:0,turn:0,flow:0,swirl:0};

// Ft
const Ft=(e,t,s=0,o=100)=>typeof e=="number"&&Number.isFinite(e)?Math.min(o,Math.max(s,e)):t;

// Gn
const Gn=e=>({form:ga.some(t=>t.id===(e==null?void 0:e.form))?e==null?void 0:e.form:St.form,size:Ft(e==null?void 0:e.size,St.size),tip:Ft(e==null?void 0:e.tip,St.tip),edge:Ft(e==null?void 0:e.edge,St.edge),light:Ft(e==null?void 0:e.light,St.light,-180,180),dark:Ft(e==null?void 0:e.dark,St.dark),bend:Ft(e==null?void 0:e.bend,St.bend),ground:Ft(e==null?void 0:e.ground,St.ground,-180,180),split:Ft(e==null?void 0:e.split,St.split),calm:Ft(e==null?void 0:e.calm,St.calm),night:Ft(e==null?void 0:e.night,St.night),glow:Ft(e==null?void 0:e.glow,St.glow),grain:Ft(e==null?void 0:e.grain,St.grain),optics:Ft(e==null?void 0:e.optics,St.optics??0),turn:Ft(e==null?void 0:e.turn,St.turn??0,-180,180),flow:Ft(e==null?void 0:e.flow,St.flow??0),swirl:Ft(e==null?void 0:e.swirl,St.swirl??0)});
export { Gn as rangNorm, ga as RANG_FORMS, St as RANG_DEFAULTS };
