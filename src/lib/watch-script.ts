/**
 * When one of the page's scripts could not be fetched, nothing starts. This asks for that script
 * again, a few times, and the tool then starts on its own; meanwhile it says what is wrong, as it
 * does when the tool is still not there a while after everything has arrived. Written in old
 * JavaScript, as it also has to run in browsers that cannot read the tool's own.
 * - Fetched before the script is added again: Safari keeps the failed answer, for a reload too,
 *   until the same address is asked for in another way.
 * - This runs once the styles have come, so a script may have failed before it. When the tool is not
 *   there a moment after everything has settled, the scripts without a size are asked for as well
 *   (Safari gives no size for one it still had in memory: asking for that again does no harm).
 */
export const WATCH_SCRIPT = `(function(){
var d=document,tries={};
function poster(){return d.getElementById('poster')}
function say(){var n=d.getElementById('not-started');if(!n)return;n.hidden=false;poster().removeAttribute('aria-busy');n.querySelector('button').onclick=function(){location.reload()}}
function again(src){
if(!poster())return;
var n=tries[src]=(tries[src]||0)+1;
if(n>1||!window.fetch)say();
if(n<8&&window.fetch)setTimeout(function(){fetch(src).then(function(r){if(!r.ok)throw 0;var s=d.createElement('script');s.src=src;d.head.appendChild(s)})['catch'](function(){again(src)})},400*Math.pow(2,n-1));
}
addEventListener('error',function(e){var s=e.target,src=s&&s.tagName==='SCRIPT'&&s.getAttribute('src');if(src&&src.indexOf('/_next/static/')===0)again(src)},true);
addEventListener('load',function(){
setTimeout(say,8000);
setTimeout(function(){
if(!poster())return;
var all=d.querySelectorAll('script[src^="/_next/static/"]');
for(var i=0;i<all.length;i++){var s=all[i],src=s.getAttribute('src'),got=performance.getEntriesByName(s.src)[0];
if(!s.noModule&&!tries[src]&&!(got&&got.decodedBodySize&&!(got.responseStatus>399)))again(src)}
},2500);
});
})()`;
