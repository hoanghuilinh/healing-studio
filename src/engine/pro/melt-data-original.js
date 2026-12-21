/* eslint-disable */
// @ts-nocheck
// Melt dial data and normaliser, from Gradient Builder (feralui.dev/gradients), by Linh and
// Sarthak Navalekar: the original code recovered from the site's production bundle
// (assets/JapaneseGradients-CYj_uX5Z.js, 21/12/2026), kept exactly as it was. It is the small part
// the Studio needs at once (to read saves and show dials); the drawing code is in melt-original.js, loaded
// only when a picture of this style is drawn. Do not reformat or "tidy" it.
// ed
const ed=[{key:"scale",label:"Scale",group:"Bands",min:0,max:100,rest:58,unit:"%",hint:"How broad the liquid shapes are"},{key:"distortion",label:"Melt",group:"Bands",min:0,max:100,rest:52,unit:"%",hint:"How far the seams swell and hang"},{key:"swirl",label:"Rise",group:"Bands",min:0,max:100,rest:58,unit:"%",hint:"How high the stack stands"},{key:"peaks",label:"Peaks",group:"Bands",min:0,max:100,rest:32,unit:"%",hint:"From broad swells to pointed crests"},{key:"tilt",label:"Tilt",group:"Bands",min:-100,max:100,rest:0,unit:"",hint:"Leans the whole stack to one side"},{key:"shift",label:"Shift",group:"Bands",min:-100,max:100,rest:0,unit:"",hint:"Slides the shapes along the frame, to put a peak where you want it"},{key:"blend",label:"Blend",group:"Seams",min:0,max:100,rest:55,unit:"%",hint:"How far each colour runs into the next"},{key:"focus",label:"Focus",group:"Seams",min:0,max:100,rest:50,unit:"%",hint:"Even softness, or tight in places and wide in others"},{key:"glow",label:"Glow",group:"Seams",min:0,max:100,rest:40,unit:"%",hint:"A long halo of light from each brighter band into the darker one"},{key:"hue",label:"Hue",group:"Colour",min:-180,max:180,rest:0,unit:"°",hint:"Turns every colour round the wheel together"},{key:"vivid",label:"Vivid",group:"Colour",min:0,max:100,rest:40,unit:"%",hint:"How hot the colour gets where two bands fuse"},{key:"ground",label:"Ground",group:"Colour",min:0,max:100,rest:50,unit:"%",hint:"Deepens or lifts the last colour, the ground"},{key:"drift",label:"Drift",group:"Motion",min:0,max:100,rest:50,unit:"%",hint:"How far the seams travel sideways as they move"}];

// Dm
const Dm=(e,t)=>{const s=e==null?void 0:e[t.key];return typeof s=="number"&&Number.isFinite(s)?Math.max(t.min,Math.min(t.max,s)):t.rest};

// td
function td(e){const t=typeof(e==null?void 0:e.dir)=="number"&&Number.isFinite(e.dir)?e.dir:0;return{...Object.fromEntries(ed.map(s=>[s.key,Dm(e,s)])),dir:t}}

// Gf
const Gf={...Object.fromEntries(ed.map(e=>[e.key,e.rest])),dir:0};

// wt
const wt="#FFFFFF";

// Da
const Da="#1A1030";

// Bm
const Bm=[{id:"ml10",name:"Flamingo",stops:["#FFF0F3","#F7A3C3","#F3528D","#B02A9A","#391B99","#140741"],ink:wt},{id:"ml3",name:"Lagoon",stops:["#D2FEFA","#63EDE8","#46B4D5","#1D5DDB","#02074A"],ink:wt},{id:"d-melt",name:"Molten",stops:["#FFF3C4","#FFC21A","#FF3B1F","#2A2BFF","#050848"],ink:wt},{id:"ml11",name:"Glacier",stops:["#F6FBFF","#C3E8F9","#6DBAEE","#2C71D4","#0F25A2","#02074A"],ink:wt},{id:"ml14",name:"Daybreak",stops:["#1B2BD6","#7857ED","#F469A7","#F8B67A","#FFF1DC"],ink:Da},{id:"ml4",name:"Ember",stops:["#FFF0C2","#FAB749","#F66435","#BF223E","#2C0419"],ink:wt},{id:"ml5",name:"Iris",stops:["#FCE7DE","#F69BD0","#995EED","#2F2CD5","#090847"],ink:wt},{id:"ml25",name:"Jade",stops:["#F1FFE8","#A8F0A0","#2FBF71","#0E7C61","#0A3D3F","#042421"],ink:wt},{id:"ml8",name:"Prism",stops:["#163CDA","#4FB5E8","#F4FBFF","#F9D351","#F78036","#ED3C26","#6E0B2C","#2E040F"],ink:wt},{id:"ml20",name:"Wine",stops:["#FFE9E4","#FF9B85","#E23E57","#88304E","#311D3F","#200A2D"],ink:wt},{id:"ml31",name:"Neptune",stops:["#D6FAFE","#7DE3F2","#3F9EEF","#5E41EA","#401B7C","#1B053C"],ink:wt},{id:"ml34",name:"Sherbet",stops:["#F16F3E","#F5A25A","#F8CE80","#FCEA9E","#FFFBEE"],ink:Da},{id:"ml21",name:"Orchid",stops:["#FFF0FA","#F0BCF9","#C284F3","#7B2CBF","#3B0F68","#1D0538"],ink:wt},{id:"ml18",name:"Sunset",stops:["#FFF2B3","#F8C56A","#F4854A","#DE3F63","#473AA7","#060B4C"],ink:wt},{id:"ml6",name:"Peacock",stops:["#D3FDDA","#58DC86","#3DA19C","#2266A4","#2E1E93","#0E0646"],ink:wt},{id:"ml35",name:"Blush",stops:["#E7356F","#F47983","#F7ACA0","#FBDACB","#FFF7F0"],ink:Da},{id:"ml33",name:"Voltage",stops:["#F0FEFF","#7FEBF5","#5E98EF","#8140E9","#932889","#290326"],ink:wt},{id:"ml12",name:"Saffron",stops:["#FEF4CC","#FADD72","#F4AF3C","#E68030","#9B3469","#260529"],ink:wt},{id:"ml15",name:"Ink",stops:["#F2F4F7","#9AA7C7","#3B4A8C","#12173A","#0B0F31"],ink:wt},{id:"ml2",name:"Rani",stops:["#FCDAC5","#F88F41","#F64380","#6B2BE2","#18063D"],ink:wt},{id:"ml37",name:"Cloud",stops:["#3C41E6","#627FED","#97C4F5","#D9EBFC","#FBFDFF"],ink:Da},{id:"ml23",name:"Aurora",stops:["#EFFFF4","#66F8A7","#4CC4B8","#7C4FE4","#7F257F","#26032C"],ink:wt},{id:"ml17",name:"Solar",stops:["#FFFBE8","#FBE476","#F6A445","#F35D73","#C22B4E","#3B0F68","#1D0538"],ink:wt},{id:"ml22",name:"Candy",stops:["#FFF5F9","#FBC5E1","#F785B5","#B18CF5","#5E60CE","#120848"],ink:wt},{id:"ml32",name:"Cinema",stops:["#FFE9C8","#FF9F45","#E8505B","#6A3FA0","#0E5A8A","#041935"],ink:wt},{id:"ml36",name:"Lilac",stops:["#5B2DDF","#995DEF","#D29DF5","#F1D8FB","#FDF7FF"],ink:Da},{id:"ml16",name:"Fuse",stops:["#FFE8E0","#F2775B","#F24ECD","#3C3BE6","#0B0846"],ink:wt},{id:"ml38",name:"Spring",stops:["#0B8F8F","#22C7A0","#8FE8B0","#E3F9C8","#FBFFF2"],ink:Da},{id:"ml9",name:"Dusk",stops:["#FDE2D3","#F29D9A","#DD449A","#7035AE","#1F2384","#050946"],ink:wt}];

// Jd
const Jd=22;

// xe
const xe=20.75;

// Nf
const Nf=8;
export { td as meltNorm, ed as MELT_DIALS, Gf as MELT_DEFAULTS, Bm as MELT_PALETTES, Jd as MELT_SPEED_DEFAULT, xe as MELT_STILL_T, Nf as MELT_MAX_COLOURS };
