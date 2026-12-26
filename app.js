"use strict";{
// The token stays in this phone's storage and goes only to api.github.com.
const OWNER=location.hostname.endsWith('.github.io')?location.hostname.split('.')[0]:'test-owner',API=`https://api.github.com/repos/${OWNER}/qqq-paper-bot/`
const mem={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}},del:k=>{try{localStorage.removeItem(k)}catch{}}}
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},num=x=>Number.isFinite(+x)?+x:0
const usd=(x,d=2)=>'$'+Math.abs(num(x)).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}),sg=(x,d=2)=>{const r=+num(x).toFixed(d);return(r>0?'+':r<0?'−':'')+usd(r,d)},cls=x=>num(x)>=0?'up':'down'
const row=(a,b,c)=>{const r=el('div','row');r.append(el('span','m',a),el('span',c,b));return r}
const OFF=['2026-12-24','2026-12-25','2027-01-01','2027-01-18','2027-02-15','2027-03-26','2027-05-31','2027-06-18','2027-07-05','2027-09-06','2027-11-25','2027-11-26','2027-12-24']
const ny=d=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d).map(x=>[x.type,x.value]));return{day:`${p.year}-${p.month}-${p.day}`,h:+p.hour}}
// The trading day that is open now, or the next one: when it opens, when buying starts and when it closes.
function market(now){for(let i=0;i<12;i++){const day=ny(new Date(+now+i*864e5)).day,wd=new Date(day+'T12:00:00Z').getUTCDay();if(wd%6===0||OFF.includes(day))continue
 for(const h of['13','14']){const o=new Date(`${day}T${h}:30:00Z`),close=new Date(+o+390*6e4);if(ny(o).h===9&&close>now)return{open:o,buy:new Date(+o+60*6e4),close,on:o<=now}}}}
let same=false
function calc(){const a=Math.min(1e6,Math.max(0,num($('amt').value)));$('calc').replaceChildren(...(same?[['Average trade',-.039],['Average year',-8.2,0],['Average win (51% of trades)',.08],['Average loss (49% of trades)',-.165],['Best trade',1.64,0],['Worst trade',-.75,0]]:[['Average trade',.0115],['Average year',1.08,0],['Average win (60% of trades)',.285],['Average loss (40% of trades)',-.4],['Best trade',2.55,0],['Worst trade',-.92,0]]).map(([n,k,d=2])=>row(n,sg(a*k,d),cls(k))))}
function clock(){const m=market(new Date()),n=m?.open;$('next').textContent=m?.on?'Now, about every 10 minutes':n?n.toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' your time':'Not known yet'
 const a=Date.parse('2027-01-04'),b=Date.parse('2027-04-04'),d=Date.now(),left=Math.ceil((b-d)/864e5);$('bar').style.width=Math.min(100,Math.max(0,(d-a)/(b-a)*100))+'%';$('trial').textContent=d<a?'Starts Monday, January 4.':left>0?`${left} days left, until April 4.`:'The three months are up. Time to review the results.'}
// Each finished paper trade, graded by the bot. Reports only: nothing here changes how it trades.
let less={},many=3;const VERDICT={win:['Normal win','up'],loss:['Normal loss','down'],fix:['Needs fixing','warn']},day=x=>new Date(x+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
function lessons(x){less=x;const n=num(x.n),L=x.list||[],off=(v,hi,lo)=>v==null?'No estimate yet':Math.abs(num(v))<.5?'About the same':`${Math.abs(num(v)).toFixed(0)}% ${num(v)>0?hi:lo}`
 $('lnote').textContent=!n?'After each paper trade closes, the bot explains why it bought and sold, and grades it here. No trades have finished yet.':n<20?`${n} of 20 trades. Too few to change the rules on, but anything marked “Needs fixing” should be looked at right away.`:'Enough trades to look for patterns. Ask Claude to review them.'
 $('lsum').replaceChildren(...(n?[row('Normal wins',String(num(x.win)),'up'),row('Normal losses',String(num(x.loss)),'down'),row('Needs fixing',String(num(x.fix)),num(x.fix)?'warn':''),row('Paid, compared with estimates',off(x.paid,'more','less')),row('Got, compared with estimates',off(x.got,'more','less'))]:[]))
 $('llist').replaceChildren(...L.slice(0,many).map(t=>{const[w,c]=VERDICT[t.verdict]||VERDICT.fix,v=el('div','ev'),h=el('div','row');h.append(el('b',c,w),el('b',cls(num(t.pl)),sg(t.pl)));v.append(h,el('div','m',`${day(t.in)} to ${day(t.out)}: ${t.what}`),el('p','',t.lesson));for(const[k,y]of[['Bought',t.bought],['Sold',t.sold],['Price',t.prices]])if(y)v.append(el('div','m',`${k}: ${y}`));return v}));$('lmore').hidden=L.length<=many}
$('lmore').addEventListener('click',()=>{many+=10;lessons(less)})
function show(d){const A=window.botApi;A.same=same=d.style==='day';for(const e of document.querySelectorAll('[data-style]'))e.hidden=(e.dataset.style==='day')!==A.same;calc();const r=d.res||{},s=d.signal,age=(Date.now()-Date.parse(d.updated))/36e5
 $('head').textContent=d.buying?'Buying is on':'Buying is paused';$('head').className=d.buying?'chip on':'chip';$('sub').textContent='Updated '+new Date(d.updated).toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});$('sub').className=age>100?'warn':'m';if(age>100)$('sub').textContent+='. This may be out of date.'
 ui.money($('profit'),sg(r.total));let sum=0;const pts=[...(r.trades||[])].reverse().map(t=>sum+=num(t.pl));if(d.pos)pts.push(num(r.total));ui.line($('curve'),pts.length?[0,...pts]:null,num(r.total)<0?'var(--down)':'var(--lime)');$('cnote').textContent=pts.length?'':'Your line starts with the bot’s first trade.';$('hold').textContent=d.pos?`${d.pos.what||'QQQ'}, worth ${usd(d.pos.value)} (${sg(d.pos.pl)})`:'Nothing';$('closed').textContent=num(r.closed)?`${num(r.closed)}, ${num(r.wins)} won`:'None yet'
 ui.dial($('dial'),s?num(s.score):null)
 $('sigt').textContent=s?'Last check':'No check yet';$('sig').textContent=s?`QQQ was ${usd(s.price)} on ${s.time} New York. Below 0.20, the bot looks to buy.`:'The bot scores where the price sits in the day’s range, from low to high.'
 $('tlabel').textContent=d.buying?'Pause buying':'Start buying';$('toggle').querySelector('path').setAttribute('d',d.buying?'M9 5v14M15 5v14':'M8 5l11 7-11 7z');$('toggle').dataset.a=d.buying?'pause':'start'
 $('rules').textContent=`Up to ${usd(d.usd)} on one option trade at a time, with a trade every full trading day except its days off, and no more buying that day after a win. New buys stop after ${usd(d.maxloss)} of total losses. ${A.same?`It buys and sells on the same day. It buys a call, a bet on a rise, or a put, a bet on a fall, if QQQ is down 1% or more. A call sells when QQQ gets back to a recent high, or falls 600 Nasdaq points (about ${usd(d.gap||14.6)}) below its highest price since the buy. A put sells at a recent low, or 600 points above the lowest price. Either sells in the last 20 minutes of the day.`:`From the day after a buy, it sells when QQQ gets back to the high of the day before, if that’s above where it bought. It also sells if QQQ falls 600 Nasdaq points (about ${usd(d.gap||14.6)}) below its highest price since the buy, or a week before the option expires.`} An option can lose everything it cost.`
 if(d.name)mem.set('name',String(d.name).slice(0,40));$('olive').textContent=usd(d.usd);window.botApi.paper=r.trades||[]
 lessons(d.lessons||{});$('offs').replaceChildren(...(d.off||[]).slice(0,8).map(x=>row(new Date(x.day+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'}),x.why[0].toUpperCase()+x.why.slice(1))))
 $('log').replaceChildren(...((d.log||[]).length?d.log.map(x=>{const v=el('div','ev');v.append(el('div','m',x.t),el('div','',x.m));return v}):[el('p','m','Nothing yet.')]))}
const CH=[200,500,1000,5000],mark=()=>{for(const b of $('chips').children)b.setAttribute('aria-pressed',String(+b.dataset.v===+$('amt').value));$('amt').style.width=Math.max(2,$('amt').value.length+.4)*.62+'em'}
$('chips').append(...CH.map(v=>{const b=el('button','',usd(v,0));b.dataset.v=v;b.onclick=()=>{$('amt').value=v;calc();mark()};return b}))
ui.line($('art'),[20,26,22,38,34,30,46,58,52,66,60,74,88,82,96]);ui.dial($('dial'),null);$('amt').addEventListener('input',()=>{calc();mark()});calc();clock();setInterval(clock,60000)
class Err extends Error{constructor(m,auth){super(m);this.auth=auth}}
async function gh(path,opt={},raw){let r;try{r=await fetch(API+path,{...opt,cache:'no-store',headers:{Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',Authorization:'Bearer '+tok}})}catch{throw new Err('Can’t reach GitHub. Check your connection.')}
 if(r.status===401)throw new Err('GitHub didn’t accept the token. It may have expired or been copied incompletely.',true)
 if(r.status===403||r.status===404)throw new Err('The token doesn’t have the access it needs to qqq-paper-bot.')
 if(!r.ok)throw new Err(`GitHub had a problem (${r.status}). Try again shortly.`);return r.status===204?null:r.json()}
let tok=mem.get('tok')||'',busy=false,have=false
const wait=ms=>new Promise(r=>setTimeout(r,ms)),say=(t,c='')=>{for(const i of['msg','omsg']){$(i).textContent=t;$(i).className=c}},lock=b=>{busy=b;for(const i of['toggle','check','sell','opaper'])$(i).disabled=b||!have}
function screen(on){$('main').hidden=!on;$('setup').hidden=on}
async function load(){const d=await gh('contents/data.json',{},true);const first=!have;have=true;show(d);lock(busy);if(first){window.botApi.startLive?.();if(!mem.get("welcome"))window.botApi.loadVoices?.()}}
const last=async()=>(await gh('actions/workflows/bot.yml/runs?event=workflow_dispatch&per_page=1')).workflow_runs?.[0]
const DONE={start:'Buying is on.',pause:'Buying is paused.',close:'Done. Check the log below for the sale.',check:'Up to date.',size:'The paper bot will use this from its next buy.'}
async function act(a,more={}){if(busy)return;lock(true);say('Sending to your bot…');let sent=false
 try{const old=(await last())?.id||0;await gh('actions/workflows/bot.yml/dispatches',{method:'POST',body:JSON.stringify({ref:'main',inputs:{action:a,...more}})});sent=true;say('Your bot is working on it. This takes about 30 seconds.')
  for(let i=0;i<45;i++){await wait(4000);const r=await last();if(r&&r.id>old&&r.status==='completed'){await load();if(r.conclusion==='success')say(DONE[a],'up');else say(a==='size'?'The bot refused that amount, so it hasn’t changed. It may be more than the paper account holds.':'Your bot reported a problem, so this may not have worked. Check the status and log.','down');return}}
  say('This is taking longer than usual. Tap Check now in a few minutes.','warn')}
 catch(e){say(sent?e.message+' Your request was sent, so check the status before trying again.':e.message+' Nothing was sent to your bot.','down')}
 finally{lock(false)}}
$('toggle').addEventListener('click',()=>act($('toggle').dataset.a));$('check').addEventListener('click',()=>act('check'))
$('sell').addEventListener('click',()=>$('dlg').showModal());$('no').addEventListener('click',()=>$('dlg').close());$('yes').addEventListener('click',()=>{$('dlg').close();act('close')})
async function open(){screen(true);try{await load()}catch(e){if(e.auth){screen(false);$('cmsg').textContent=e.message}else if(!have){$('head').textContent='Can’t load your bot';$('sub').textContent=e.message}else say(e.message,'down')}}
$('cf').addEventListener('submit',async e=>{e.preventDefault();const v=$('tok').value.trim();if(!v)return;tok=v;$('cmsg').textContent='';try{await last();await load();$('tok').value='';if(!mem.set('tok',v))say('This phone won’t save the token, so you’ll need to paste it again next time.','warn');screen(true)}catch(x){tok='';$('cmsg').textContent=x.message}})
$('out').addEventListener('click',()=>{mem.del('tok');location.reload()})
let ideas=[];try{ideas=JSON.parse(mem.get('ideas'))||[]}catch{}
function draw(){$('ideas').replaceChildren(...ideas.map((t,i)=>{const r=el('div','row'),b=el('button','x','×');b.setAttribute('aria-label','Delete idea');b.onclick=()=>{ideas.splice(i,1);mem.set('ideas',JSON.stringify(ideas));draw()};r.append(el('span','',t),b);return r}));$('copy').hidden=!ideas.length}
$('f').addEventListener('submit',e=>{e.preventDefault();const t=$('idea').value.trim();if(!t)return;ideas.unshift(t);$('imsg').textContent=mem.set('ideas',JSON.stringify(ideas))?'Saved on this phone.':'This phone won’t save ideas. Copy them now.';$('idea').value='';draw()})
$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText('Ideas for my trading bot app:\n'+ideas.map(x=>'- '+x).join('\n'));$('imsg').textContent='Copied.'}catch{$('imsg').textContent='Copying didn’t work.'}})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&tok&&have&&!busy)open()})
const good=v=>Number.isFinite(v)&&v>=20&&v<=100000
{const v=+mem.get('amt');window.botApi={market,ny,gh,el,$,usd,sg,cls,row,mem,num,paper:[],size:good(v)?v:200}}
$('amt').value=window.botApi.size;mark();$('otrain').textContent=usd(window.botApi.size);calc()
function saveAmt(){const v=Math.round(+$('amt').value*100)/100;if(!good(v)){say('Enter an amount from $20 to $100,000.','down');return 0}window.botApi.size=v;mem.set('amt',String(v));$('otrain').textContent=usd(v);return v}
$('osave').addEventListener('click',()=>{if(busy)return;const v=saveAmt();if(v)say(`Training will use ${usd(v)} from the next replay.`,'up')})
$('opaper').addEventListener('click',()=>{const v=busy?0:saveAmt();if(v)act('size',{amount:String(v)})})
draw();if(tok)addEventListener('load',open,{once:true});else screen(false)
}
