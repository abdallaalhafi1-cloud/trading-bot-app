"use strict";{
// Live view: the bot sends a snapshot about every 15 minutes in market hours, then about once a minute before its buying decision.
const{gh,el,$,usd,sg,cls,num,nextCheck}=window.botApi,A=window.botApi
let d=null,timer=0,shown=false,err=''
const age=()=>d?(Date.now()-Date.parse(d.updated))/1000:1e9,awake=()=>d&&d.stage==='watching'&&age()<240,chk=()=>d&&d.stage==='trail'&&d.open&&age()<2700,fin=()=>d&&(d.stage==='done'||d.stage==='missed')&&age()<3*3600
const gap=ms=>{const s=Math.max(0,Math.floor(ms/1000)),D=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60),p=x=>String(x).padStart(2,'0');return D?`${D}d ${h}h ${m}m`:h?`${h}h ${p(m)}m`:`${m}:${p(s%60)}`}
const when=t=>t.toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
function draw(){const n=nextCheck(new Date()),on=awake(),f=fin(),c=chk(),wake=n&&new Date(n-378*6e4),soon=wake&&wake<=new Date()&&!on&&!f&&!c
 $('lcard').className='card lcard'+(on||c?' on':'');$('lct').textContent=on||c?'The bot is live':f?'Today’s check is finished':soon?'Waiting for the next check':'Live view';$('lcs').textContent=on?'Watch it work':c?(d.pos?'Following the price with its stop':'Watching, not holding anything'):f?'See what it did':soon?'About every 15 minutes, sometimes late':wake?`Next: ${when(wake)}`:'';if(!shown)return
 $('lchip').textContent=on?'LIVE':c?'Checks every 15 min':f?'Finished for today':'Asleep';$('lchip').className='chip'+(on||c||f?' on':'')+(on?' pulse':'');const s=on||c||f?d.signal:null,px=s?s.price:c?d.price:0,has=!!px,tr=d?.pos&&d.trail
 $('lnow').hidden=!has;$('lsleep').hidden=!!has;$('ldialc').hidden=!s
 if(has){ui.money($('lprice'),usd(px));ui.line($('lline'),(d.pts||[]).map(num));$('lhold').textContent=d.pos?`${usd(d.pos.value)} (${sg(d.pos.pl)})`:'Nothing';$('lhold').className=d.pos?cls(d.pos.pl):'';if(s)ui.dial($('ldial'),num(s.score))
  const k=s?num(s.score):1;$('lsay').textContent=f?'This was the score when it decided.':d.pos?(tr?`It’s holding, and sells if QQQ falls to ${usd(tr.stop)}.`:'It’s holding. The stop starts next trading day.'):k<.2?(d.buying?`If it stays here, the bot buys ${usd(d.usd)}.`:'This would be a buy, but buying is paused.'):'If it stays here, the bot does nothing today.'
  $('lrange').textContent=(tr?`Stop at ${usd(tr.stop)}, following a high of ${usd(tr.peak)}. `:'')+(s?`Today’s low ${usd(s.low)}, high ${usd(s.high)}`:'')}
 else{$('lbig').textContent=soon?'Waiting for a check':'The bot is asleep';$('lwhy').textContent=soon?'The bot checks about every 15 minutes while the market is open. GitHub sometimes runs it late.':'It starts checking just after the market opens, then you can watch it here.';$('lwake').textContent=wake?(soon?`Buying decision in ${gap(n-Date.now())}`:`Wakes in ${gap(wake-Date.now())}`):'';$('lwhen').textContent=wake&&!soon?`Around ${when(wake)} your time`:''}
 const left=d?Date.parse(d.decide)-Date.now():0;$('lleft').textContent=f?'Decided':left>0?gap(left):'Deciding now';$('lup').textContent=err||(has?`Updated ${age()<90?'just now':Math.round(age()/60)+' minutes ago'}. New prices come about ${on?'once a minute':'every 15 minutes'}.`:'')
 const st=f?4:on?3:c?(d.pos?2:1):0;for(const[i,x]of[...$('lsteps').children].entries())x.className=i+1<st||f?'ok':i+1===st?'now':'';$('lres').textContent=f&&d.last?d.last.m:'';$('lres').hidden=!f}
async function poll(){clearTimeout(timer);const n=nextCheck(new Date()),near=n&&n-Date.now()<70*6e4
 if(!document.hidden){try{d=await gh('contents/live.json?ref=live',{},true);err=''}catch(e){err=shown&&(awake()||d)?e.message:''}draw()}
 if(shown||near||awake())timer=setTimeout(poll,20000)}
setInterval(()=>{if(!document.hidden&&(shown||new Date().getSeconds()%30===0))draw()},1000)
A.showLive=on=>{shown=on;if(on)poll()}
A.startLive=()=>poll()
$('lcard').addEventListener('click',()=>A.tab('live'));$('lback').addEventListener('click',()=>A.tab('bot'));$('lreplay').addEventListener('click',()=>$('n-train').click())
document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});draw()
}
