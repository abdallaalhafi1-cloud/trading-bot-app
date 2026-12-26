"use strict";{
// Live view: the bot sends a snapshot about every 10 minutes in market hours.
const{gh,el,$,usd,sg,cls,num,market,ny}=window.botApi,A=window.botApi
let d=null,timer=0,shown=false,err=''
const age=()=>d?(Date.now()-Date.parse(d.updated))/1000:1e9
const gap=ms=>{const s=Math.max(0,Math.floor(ms/1000)),D=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60),p=x=>String(x).padStart(2,'0');return D?`${D}d ${h}h ${m}m`:h?`${h}h ${p(m)}m`:`${m}:${p(s%60)}`}
const when=t=>t.toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
function draw(){const now=new Date(),m=market(now),c=!!(d&&m?.on&&d.open&&age()<2700),soon=!!m?.on&&!c,today=ny(now).day,f=!!(d&&m&&!m.on&&ny(new Date(d.updated)).day===today),wake=m&&!m.on?m.open:null,early=m?.on&&now<m.buy
 $('lcard').className='card lcard'+(c?' on':'');$('lct').textContent=c?'The bot is live':f?'Finished for today':soon?'Waiting for the next check':'Live view';$('lcs').textContent=c?(d.pos?(d.trail?.put?'Holding a put, and watching for a low to sell at':'Holding, and watching for a high to sell at'):d.off?`Day off: ${d.off}`:early?'Buying starts at 10:30 AM New York':'Looking for a buy'):f?'See what it did':soon?'About every 10 minutes, sometimes late':wake?`Next: ${when(wake)}`:'';if(!shown)return
 $('lchip').textContent=c?'LIVE':f?'Finished for today':'Asleep';$('lchip').className='chip'+(c||f?' on':'')+(c?' pulse':'');const s=c||f?d.signal:null,px=s?s.price:c?d.price:0,has=!!px,tr=d?.pos&&d.trail
 $('lnow').hidden=!has;$('lsleep').hidden=!!has;$('ldialc').hidden=!s
 if(has){ui.money($('lprice'),usd(px));ui.line($('lline'),(d.pts||[]).map(num));$('lhold').textContent=d.pos?`${usd(d.pos.value)} (${sg(d.pos.pl)})`:'Nothing';$('lhold').className=d.pos?cls(d.pos.pl):'';if(s)ui.dial($('ldial'),num(s.score))
  const k=s?num(s.score):1,did=d.last&&String(d.last.t).startsWith(today)?d.last.m:'';$('lsay').textContent=f?'This was the score at the last check.':d.pos?(tr?`It’s holding, and sells if QQQ ${tr.put?'rises':'falls'} to ${usd(tr.stop)}${tr.target?` or gets back to ${usd(tr.target)}, ${tr.put?'a recent low':d.style==='day'?'a recent high':'the high of the day before'}`:''}.${d.style==='day'?' It sells before the close whatever happens.':''}`:'It’s holding.'):d.off?`Day off: ${d.off}. The bot never buys today.`:early?'It watches only until 10:30 AM New York, then it can buy at any check.':k<.2?(d.buying?'Low enough to buy, but it hasn’t yet. The reason is below.':'This is low enough to buy, but buying is paused.'):'Not low enough to buy yet. If it has no trade by '+(d.style==='day'?'11 AM':'2:30 PM')+' New York, it buys anyway.'
  $('lrange').textContent=(tr?`Stop at ${usd(tr.stop)}, following a ${tr.put?'low':'high'} of ${usd(tr.peak)}. `:'')+(s?`Today’s low ${usd(s.low)}, high ${usd(s.high)}`:'');$('lres').textContent=did;$('lres').hidden=!did}
 else{$('lres').hidden=true;$('lbig').textContent=soon?'Waiting for a check':'The bot is asleep';$('lwhy').textContent=soon?'The bot checks about every 10 minutes while the market is open. GitHub sometimes runs it late.':'It starts checking just after the market opens, then you can watch it here.';$('lwake').textContent=wake?`Wakes in ${gap(wake-now)}`:'';$('lwhen').textContent=wake?`Around ${when(wake)} your time`:''}
 const left=d?Date.parse(d.updated)+num(d.every||10)*6e4-now:0;$('lleft').textContent=f?'Tomorrow or later':left>0?gap(left):'Any moment';$('lup').textContent=err||(has?`Updated ${age()<90?'just now':age()<5400?Math.round(age()/60)+' minutes ago':'at '+new Date(d.updated).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}. New prices come about every 10 minutes.`:'')
 const st=f?4:c?(d.pos?3:early?1:2):0;for(const[i,x]of[...$('lsteps').children].entries())x.className=i+1<st||f?'ok':i+1===st?'now':''}
async function poll(){clearTimeout(timer);const on=market(new Date())?.on
 if(!document.hidden){try{d=await gh('contents/live.json?ref=live',{},true);err=''}catch(e){err=shown&&d?e.message:''}draw()}
 if(shown||on)timer=setTimeout(poll,shown?20000:60000)}
setInterval(()=>{if(!document.hidden&&(shown||new Date().getSeconds()%30===0))draw()},1000)
A.showLive=on=>{shown=on;if(on)poll()}
A.startLive=()=>poll()
$('lcard').addEventListener('click',()=>A.tab('live'));$('lback').addEventListener('click',()=>A.tab('bot'));$('lreplay').addEventListener('click',()=>$('n-train').click())
document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});draw()
}
