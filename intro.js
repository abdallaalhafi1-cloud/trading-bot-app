"use strict";{
// Welcome screen. iPhones only allow sound after a tap, so the greeting is spoken when the screen is tapped.
const{$,mem}=window.botApi,box=$('intro'),talk=window.speechSynthesis,AWAY=60e3;let left=0,busy=false,keep
const on=()=>mem.get('voice')!=='off',label=()=>{$('voice').textContent=on()?'Turn off the welcome voice':'Turn on the welcome voice'}
function voice(){const v=talk?.getVoices()||[],gb=v.filter(x=>/^en[-_]GB/i.test(x.lang));return gb.find(x=>/daniel|arthur|oliver|george|ryan|\bmale/i.test(x.name)&&!/female/i.test(x.name))||gb[0]||v.find(x=>/^en/i.test(x.lang))}
function say(t){return new Promise(r=>{if(!talk||!on())return setTimeout(r,1300);const u=keep=new SpeechSynthesisUtterance(t),v=voice();if(v)u.voice=v;u.lang=v?.lang||'en-GB';u.rate=.92;u.pitch=.82;u.onend=u.onerror=()=>setTimeout(r,350);talk.cancel();talk.speak(u);setTimeout(r,5000)})}
function open(){busy=false;box.className='';$('ihello').textContent='Tap to start';box.hidden=false}
box.addEventListener('click',async()=>{if(busy)return;busy=true;const n=mem.get('name'),t=n?`Welcome, ${n}`:'Welcome';$('ihello').textContent=t;box.className='go';await say(t+'.');box.className='go out';setTimeout(()=>{box.hidden=true},450)})
$('voice').addEventListener('click',()=>{mem.set('voice',on()?'off':'on');label();if(on())say('Voice on.')})
document.addEventListener('visibilitychange',()=>{if(document.hidden)left=Date.now();else if(left&&Date.now()-left>AWAY&&mem.get('tok')&&box.hidden)open()})
talk?.getVoices();label();if(mem.get('tok'))open()
}
