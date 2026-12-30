import { env } from '@/config/env'

const origin = 'https://www.youtube-nocookie.com'

/**
 * The website's trailer player as a page for a WebView: YouTube's embed with its own controls switched off, and one
 * play / pause button over the picture. It is loaded with the website's address as its base so YouTube sees a real embedding site.
 * The page tells the app (postMessage) when the player is ready and when the viewer pauses or plays.
 */
export const trailerHtml = (id: string, opts: { cover?: boolean } = {}) => `<!doctype html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<style>
html,body{margin:0;height:100%;background:#000;overflow:hidden;-webkit-tap-highlight-color:transparent}
.stage{position:fixed;inset:0;overflow:hidden;background:#000}
iframe{position:absolute;left:0;width:100%;top:${opts.cover ? '-14%' : '0'};height:${opts.cover ? '128%' : '100%'};border:0;pointer-events:none}
button{position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent;display:flex;align-items:center;justify-content:center;padding:0}
.t{width:64px;height:64px;border-radius:50%;background:rgba(10,6,28,.62);border:1px solid rgba(255,255,255,.35);display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .2s}
.paused .t{opacity:1}
.veil{position:absolute;inset:0;background:radial-gradient(circle at 50% 50%,#1a1040 0%,#07041a 80%);opacity:0;pointer-events:none;transition:opacity .15s}
.paused .veil{opacity:1}
svg{width:30px;height:30px;fill:#fff}
</style></head><body>
<div class="stage" id="s">
<iframe id="f" src="${origin}/embed/${id}?autoplay=1&controls=0&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&fs=0&disablekb=1&enablejsapi=1&origin=${encodeURIComponent(env.siteOrigin)}" title="Trailer" allow="autoplay; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin"></iframe>
<div class="veil"></div>
<button id="b" aria-label="Pause the trailer"><span class="t"><svg viewBox="0 0 24 24" id="i"><path d="M8 5v14l11-7z"/></svg></span></button>
</div>
<script>
var playing=true,f=document.getElementById('f'),s=document.getElementById('s');
function post(m){try{window.ReactNativeWebView.postMessage(m)}catch(e){}}
function cmd(fn){f.contentWindow.postMessage(JSON.stringify({event:'command',func:fn,args:''}),'*')}
function show(){s.className=playing?'':'paused';document.getElementById('i').innerHTML=playing?'<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>':'<path d="M8 5v14l11-7z"/>'}
document.getElementById('b').onclick=function(){cmd(playing?'pauseVideo':'playVideo');playing=!playing;show();post(playing?'play':'pause')};
f.onload=function(){post('loaded');f.contentWindow.postMessage(JSON.stringify({event:'listening',id:1,channel:'widget'}),'*');setTimeout(function(){cmd('playVideo')},800)};
window.addEventListener('message',function(e){var d=e.data;if(typeof d==='string'){try{d=JSON.parse(d)}catch(x){return}}if(!d)return;var st=d.event==='onStateChange'?d.info:(d.event==='infoDelivery'&&d.info&&typeof d.info.playerState==='number'?d.info.playerState:null);if(st===0){cmd('seekTo');f.contentWindow.postMessage(JSON.stringify({event:'command',func:'seekTo',args:[0,true]}),'*');cmd('pauseVideo');playing=false;show();post('pause')}else if(st===2&&playing){playing=false;show();post('pause')}else if(st===1&&!playing){playing=true;show();post('play')}});
show();
</script></body></html>`
