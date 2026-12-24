"use strict";{
// Welcome screen. iPhones only allow sound after a tap, so the greeting plays when the screen is tapped.
// The recordings live in the private repository, because they say a name, and are kept on this phone after the first load.
const{$,mem,gh,el}=window.botApi,box=$('intro'),AWAY=60e3;let left=0,busy=false,pack=null,urls={},player=new Audio()
try{pack=JSON.parse(mem.get('welcome'))}catch{}
const pickd=()=>mem.get('voice')||pack?.voices[0].id,current=()=>pack?.voices.find(v=>v.id===pickd())||(pickd()==='off'?null:pack?.voices[0])
const url=v=>urls[v.id]??=URL.createObjectURL(new Blob([Uint8Array.from(atob(v.mp3),c=>c.charCodeAt(0))],{type:'audio/mpeg'}))
// Resolves true when the recording has finished, false if it couldn't play.
function play(v){return new Promise(r=>{player.pause();player.onended=()=>r(true);player.onerror=()=>r(false);player.src=url(v);player.play().catch(()=>r(false));setTimeout(()=>r(true),5000)})}
function list(){if(!pack)return;const now=pickd();$('voices').replaceChildren(...[...pack.voices,{id:'off',label:'No voice'}].map(v=>{const b=el('button','',v.label);b.setAttribute('aria-pressed',String(v.id===now));b.onclick=async()=>{mem.set('voice',v.id);list();$('vmsg').textContent='';if(v.id==='off')player.pause();else if(!await play(v)&&pickd()===v.id)$('vmsg').textContent='Your phone didn’t play that. Tap it again.'};return b}))}
async function fetchPack(){try{const p=await gh('contents/voice/welcome.json',{},true);if(!p?.voices?.length||p.v===pack?.v)return;pack=p;urls={};mem.set('welcome',JSON.stringify(p));list()}catch{if(!pack)$('vmsg').textContent='Couldn’t load the voices. They’ll load next time you open the app.'}}
function open(){busy=false;box.className='';$('ihello').textContent='Tap to start';box.hidden=false}
box.addEventListener('click',async()=>{if(busy)return;busy=true;const n=mem.get('name');$('ihello').textContent=n?`Welcome, ${n}`:'Welcome';box.className='go';const v=current();if(!v||!await play(v))await new Promise(r=>setTimeout(r,1300));box.className='go out';setTimeout(()=>{box.hidden=true},450)})
document.addEventListener('visibilitychange',()=>{if(document.hidden)left=Date.now();else if(left&&Date.now()-left>AWAY&&mem.get('tok')&&box.hidden)open()})
if(mem.get('voice')==='on')mem.del('voice');list();window.botApi.loadVoices=fetchPack;if(mem.get('tok')){open();fetchPack()}
}
