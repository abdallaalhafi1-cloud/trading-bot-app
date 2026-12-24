"use strict";{
// Live view: reads the snapshot the bot sends about once a minute while it is awake (last hour of the trading day).
const{gh,el,$,usd,sg,cls,num,nextCheck}=window.botApi,A=window.botApi
let d=null,timer=0,shown=false,err=''
const age=()=>d?(Date.now()-Date.parse(d.updated))/1000:1e9,awake=()=>d&&d.stage==='watching'&&age()<240,fin=()=>d&&(d.stage==='done'||d.stage==='missed')&&age()<3*3600
const gap=ms=>{const s=Math.max(0,Math.floor(ms/1000)),D=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60),p=x=>String(x).padStart(2,'0');return D?`${D}d ${h}h ${m}m`:h?`${h}h ${p(m)}m`:`${m}:${p(s%60)}`}
const when=t=>t.toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
function draw(){const n=nextCheck(new Date()),on=awake(),f=fin(),wake=n&&new Date(n-36e5),soon=wake&&wake<=new Date()&&!on&&!f
 $('lcard').className='card lcard'+(on?' on':'');$('lct').textContent=on?'The bot is live':f?'Today’s check is finished':soon?'The bot should wake up any minute':'Live view';$('lcs').textContent=on?'Watch it work':f?'See what it did':soon?'It sometimes starts late':wake?`Next: ${when(wake)}`:'';if(!shown)return
 $('lchip').textContent=on?'LIVE':f?'Finished for today':'Asleep';$('lchip').className='chip'+(on||f?' on':'')+(on?' pulse':'');const has=(on||f)&&d.signal,s=has?d.signal:null
 $('lnow').hidden=!has;$('lsleep').hidden=!!has;$('ldialc').hidden=!has
 if(has){ui.money($('lprice'),usd(s.price));ui.line($('lline'),(d.pts||[]).map(num));$('lhold').textContent=d.pos?`${usd(d.pos.value)} (${sg(d.pos.pl)})`:'Nothing';$('lhold').className=d.pos?cls(d.pos.pl):'';ui.dial($('ldial'),num(s.score))
  const k=num(s.score);$('lsay').textContent=f?'This was the score when it decided.':d.pos?(k>.8?'If it stays here, the bot sells.':'If it stays here, the bot keeps holding.'):k<.2?(d.buying?`If it stays here, the bot buys ${usd(d.usd)}.`:'This would be a buy, but buying is paused.'):'If it stays here, the bot does nothing today.'
  $('lrange').textContent=`Today’s low ${usd(s.low)}, high ${usd(s.high)}`}
 else{$('lbig').textContent=soon?'Waking up…':'The bot is asleep';$('lwhy').textContent=soon?'It should connect any minute. GitHub sometimes starts it late.':'It wakes up about an hour before its daily decision, then you can watch it here.';$('lwake').textContent=wake?(soon?`Decides in ${gap(n-Date.now())}`:`Wakes in ${gap(wake-Date.now())}`):'';$('lwhen').textContent=wake&&!soon?`Around ${when(wake)} your time`:''}
 const left=d?Date.parse(d.decide)-Date.now():0;$('lleft').textContent=f?'Decided':left>0?gap(left):'Deciding now';$('lup').textContent=err||(has?`Updated ${age()<90?'just now':Math.round(age()/60)+' minutes ago'}. New prices come about once a minute.`:'')
 const st=f?4:on?(left>0?2:3):0;for(const[i,x]of[...$('lsteps').children].entries())x.className=i+1<st||f?'ok':i+1===st?'now':'';$('lres').textContent=f&&d.last?d.last.m:'';$('lres').hidden=!f}
async function poll(){clearTimeout(timer);const n=nextCheck(new Date()),near=n&&n-Date.now()<70*6e4
 if(!document.hidden){try{d=await gh('contents/live.json?ref=live',{},true);err=''}catch(e){err=shown&&(awake()||d)?e.message:''}draw()}
 if(shown||near||awake())timer=setTimeout(poll,20000)}
setInterval(()=>{if(!document.hidden&&(shown||new Date().getSeconds()%30===0))draw()},1000)
A.showLive=on=>{shown=on;if(on)poll()}
A.startLive=()=>poll()
$('lcard').addEventListener('click',()=>A.tab('live'));$('lback').addEventListener('click',()=>A.tab('bot'));$('lreplay').addEventListener('click',()=>$('n-train').click())
document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});draw()
}
