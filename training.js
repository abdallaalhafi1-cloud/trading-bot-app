"use strict";{
const{gh,el,$,usd,sg,cls,row,mem}=window.botApi,FIRST='2010-01-04',LAST='2026-12-11',files={}
const year=async y=>files[y]??=await gh(`contents/history/${y}.json`,{},true).catch(e=>{delete files[y];throw e})
let extra=null
async function days(from,n,after){extra??=await gh('contents/history/extra.json',{},true);const out=[];for(let y=+from.slice(0,4);y<=2026&&out.length<n;y++){const f=await year(y);for(const d of Object.keys(f).sort()){if((after?d>from:d>=from)&&out.length<n){const q=Sim.decode(d,f[d]);q.extra=extra[d]||{};out.push(q)}}}return out}
const nice=(d,o={weekday:'short',month:'short',day:'numeric',year:'numeric'})=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{...o,timeZone:'UTC'})
const at=b=>{const m=575+b*5,h=Math.floor(m/60);return`${(h+11)%12+1}:${String(m%60).padStart(2,'0')} ${h<12?'AM':'PM'}`}
let S=null,timer=0,runs=[],flash=0;try{runs=JSON.parse(mem.get('runs7'))||[]}catch{}
const play=on=>{$('tplay').className=on?'p':'p go';$('tplay').setAttribute('aria-label',on?'Pause':'Play')}
const speed=()=>+document.querySelector('input[name=sp]:checked').value,size=()=>window.botApi.size
const note=(when,text,c)=>{const v=el('div','ev');v.append(el('div','m',when),el('div',c,text));$('tlog').prepend(v)}
function order(t,c){const o=$('tord');o.textContent=t;o.className=c;o.hidden=false;clearTimeout(flash);flash=setTimeout(()=>{o.hidden=true},5000)}
function begin(ds,start){$('tord').hidden=true;S={start,days:ds,di:0,bi:-1,s:Sim.fresh(),marks:[],stops:[],usd:size(),play:true,done:false};$('tlog').replaceChildren();$('tpick').hidden=true;$('tlive').hidden=false;$('tend').hidden=true;$('tctl').hidden=false;play(true)
 note(nice(ds[0].date),`Replay starts. The bot holds nothing and can spend up to ${usd(S.usd)} on each option trade.`);scrollTo(0,0);tick()}
const other=()=>{const a=Date.parse(FIRST),b=Date.parse('2026-09-01'),d=new Date(a+Math.random()*(b-a)).toISOString().slice(0,10);$('tdate').value=d;return d}
async function pick(from,find,tries=0){const m=$('tmsg');m.className='m';m.textContent='Loading prices…';for(const b of[$('tgo'),$('trand'),...$('weeks').children])b.disabled=true
 try{let ds=await days(from,find?70:5);if(find){const s=Sim.fresh(),i=ds.findIndex(d=>Sim.day(s,d,size()).some(e=>e.a==='buy')),a=Math.max(0,i-Math.floor(Math.random()*4));if(i<0&&tries<6)return $('trand').disabled=false,void setTimeout(()=>pick(other(),true,tries+1));ds=ds.slice(a,a+5)}if(!ds.length)throw Error('There are no prices after that date.');m.textContent='';begin(ds,ds[0].date)}
 catch(e){m.textContent=e.message;m.className='down'}finally{for(const b of[$('tgo'),$('trand'),...$('weeks').children])b.disabled=false}}
function acted(r,day){const wd=nice(day.date,{weekday:'long'}),when=`${wd}, ${at(S.bi)}`,k=r.k?.toFixed(2),n=x=>x.toLocaleString('en-US',{maximumFractionDigits:1})
 if(r.a==='buy'){S.marks.push({d:S.di,b:S.bi,p:r.price,t:'Buy'});const o=S.s.pos,cost=usd(o.c*100*o.q);order(`BUY ${o.q} call option${o.q>1?'s':''} for ${cost}`,'up');note(when,`Bought ${o.q} call option${o.q>1?'s':''} for about ${cost}, with a month to run and a strike ${((o.K/Sim.QQQ-1)*100).toFixed(1)}% above the price. Nasdaq ${n(r.price)}, score ${k}. It sells if the Nasdaq falls to ${n(o.rest)}.`,'up')}
 else if(r.a==='sell'){S.marks.push({d:S.di,b:S.bi,p:r.price,t:'Sell'});order(`SOLD: ${r.pl>0?'won':'lost'} ${usd(r.pl)}`,cls(r.pl));window.botApi.saveTrade(S.s.trades.at(-1));note(`${wd}, ${at(S.bi)}`,`${r.late?'Expiry was close':'Trailing stop hit'}, sold for about ${usd(r.got)} with the Nasdaq at ${n(r.price)}. ${r.pl>0?'Won':'Lost'} ${usd(r.pl)}, saved to Trades.`,cls(r.pl))}
 else if(r.a==='hold'){const x=Sim.stop(S.s);note(`${wd}, close`,`Still holding. The option is worth about ${usd(S.s.mark*100*S.s.pos.q)}. The stop is at ${n(x)}, following a high of ${n(S.s.pos.peak)}.`)}
 else if(r.a==='avoid')note(when,`Skipped a buy. Score ${k} was low enough, but ${{trend:'the Nasdaq is below its 200-day average, so buying would fight a strong trend',news:`major news is next: the ${day.extra.news}`,cost:'no suitable option costs that little',slow:'the day had been slow so far, with the price moving less than 200 points at today’s prices'}[r.why]}.`,'warn')
 else if(r.a==='skip')note(wd,'Short day, or a gap in the price data. The bot sat out.')
 else note(`${wd}, close`,'No buy. The price was never in the bottom 20% of the day’s range when the bot checked.')}
function step(){const day=S.days[S.di];if(S.bi<day.c.length-1)return one(S.bi+1)
 else if(S.di<S.days.length-1){S.di++;return one(0)}else return'end'}
function one(b){S.bi=b;const day=S.days[S.di],r=Sim.bar(S.s,day,b,S.usd);if(r)acted(r,day);const p=S.s.pos;if(p?.rest)S.stops.push([S.di,b,p.rest]);return r&&(r.a==='buy'||r.a==='sell')?'order':b===day.c.length-1?'close':''}
// At the last loaded day: load more while a trade is open, or while looking for the next one.
async function ended(){const me=S;if((S.s.pos||(S.seek&&S.s.trades.length===S.base))&&S.days.at(-1).date<LAST){let n;try{n=await days(S.days.at(-1).date,1,true)}catch(e){if(S===me){finish();$('tmsg2').textContent=e.message}return false}if(S!==me)return false;if(n.length){S.days.push(...n);return true}}finish();return false}
function tick(){clearTimeout(timer);if(!S||!S.play||S.done)return;const r=step();draw();if(r==='end')ended().then(m=>m&&tick());else timer=setTimeout(tick,r==='order'?2500:r==='close'?Math.min(1200,speed()*10):speed())}
function draw(){const day=S.days[S.di],p=day.c[S.bi],k=day.short?null:Sim.score(day,Math.min(S.bi,76)),pl=Sim.pnl(S.s,p,S.usd)
 $('twhen').textContent=`${nice(day.date)}, ${at(S.bi)} New York`;ui.money($('tprice'),p.toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:1}))
 $('tpl').textContent=sg(pl);$('tpl').className=cls(pl);$('thold').textContent=S.s.pos?'Yes, since '+nice(S.s.pos.date,{weekday:'short',month:'short',day:'numeric'}):'No'
 ui.dial($('tdial'),k);$('tscore').textContent=k==null?'The bot sits this day out.':S.s.pos?`Holding an option. It sells if the Nasdaq falls to ${Sim.stop(S.s).toLocaleString('en-US',{maximumFractionDigits:0})}.`:S.s.day?.bought?'It already bought once today, so it waits until tomorrow.':S.bi<Sim.FIRST?'It watches until 10:30 AM, then it can buy at any check.':'It buys if this is below 0.20 at a check, unless something on its avoid list applies.';chart()}
function chart(){const c=$('tchart'),w=c.clientWidth,h=c.clientHeight,q=devicePixelRatio||1;if(!w)return;if(c.width!==Math.round(w*q)||c.height!==Math.round(h*q)){c.width=Math.round(w*q);c.height=Math.round(h*q)}const g=c.getContext('2d');g.setTransform(q,0,0,q,0,0);g.clearRect(0,0,w,h)
 const from=Math.floor(S.di/5)*5,W=S.days.slice(from,from+5),top=26,bot=h-26,cw=w/5,X=(d,b)=>(d+(b+1)/78)*cw,pts=[]
 W.forEach((y,d)=>{const last=from+d<S.di?y.c.length-1:from+d===S.di?S.bi:-1;for(let b=0;b<=last;b++)pts.push([d,b,y.c[b]])})
 let lo=Infinity,hi=-Infinity;for(const[,,p]of pts){lo=Math.min(lo,p);hi=Math.max(hi,p)}const sp=S.stops.filter(x=>x[0]>=from&&x[0]<from+5);if(sp.length)lo=Math.min(lo,...sp.map(x=>x[2]));const mid=(lo+hi)/2,half=Math.max((hi-lo)/2,mid*.004)*1.12,Y=p=>bot-(p-mid+half)/(2*half)*(bot-top)
 g.font='13px Geist,system-ui,sans-serif';g.textAlign='center';W.forEach((y,d)=>{if(d){g.fillStyle='#ffffff24';g.fillRect(d*cw,top,1,bot-top)}g.fillStyle=from+d===S.di?'#ffffff':'#b4ccc0';g.fillText(nice(y.date,{weekday:'short'}),(d+.5)*cw,h-7)})
 if(pts.length>1){const G=g.createLinearGradient(0,top,0,bot);G.addColorStop(0,'#c5f04a3d');G.addColorStop(1,'#c5f04a00');g.fillStyle=G;g.beginPath();g.moveTo(X(pts[0][0],pts[0][1]),bot);for(const p of pts)g.lineTo(X(p[0],p[1]),Y(p[2]));g.lineTo(X(pts.at(-1)[0],pts.at(-1)[1]),bot);g.fill()}
 g.lineWidth=2.5;g.lineJoin='round';let prev=null;for(const p of pts){const x=X(p[0],p[1]),y=Y(p[2]);if(prev){const a=from+prev[2],held=S.marks.reduce((v,m)=>m.d<from+p[0]||(m.d===from+p[0]&&m.b<p[1])?m.t==='Buy':v,false);g.strokeStyle=held?'#c5f04a':'#e6f0ea';g.beginPath();g.moveTo(prev[0],prev[1]);g.lineTo(x,y);g.stroke()}prev=[x,y,p[0]]}
 g.strokeStyle='#ffb0a3';g.lineWidth=1.5;let q0=null;for(const t of sp){const x=X(t[0]-from,t[1]),y=Y(t[2]);if(q0&&q0[2]===t[0]&&t[1]-q0[3]===1){g.beginPath();g.moveTo(q0[0],q0[1]);g.lineTo(x,y);g.stroke()}q0=[x,y,t[0],t[1]]}
 for(const m of S.marks){if(m.d<from)continue;const x=X(m.d-from,m.b),y=Y(m.p),up=m.t==='Buy';g.fillStyle=up?'#c5f04a':'#ffb0a3';g.beginPath();g.arc(x,y,6,0,7);g.fill();g.font='600 14px Geist,system-ui,sans-serif';g.textAlign=x>w-40?'right':'center';const lx=x>w-40?w-4:x,ly=up?Math.min(bot-2,y+24):Math.max(14,y-13);g.strokeStyle='#0d3527';g.lineWidth=5;g.strokeText(m.t,lx,ly);g.lineWidth=2;g.fillText(m.t,lx,ly)}
 if(prev&&!S.done){g.fillStyle='#fff';g.beginPath();g.arc(prev[0],prev[1],4,0,7);g.fill()}}
function finish(){S.done=true;S.play=false;const a=S.days[0],z=S.days.at(-1),end=z.c.at(-1),pl=Sim.pnl(S.s,end,S.usd),hold=S.usd*(end/a.open-1)
 runs=[{d:S.start,n:S.days.length,pl:+pl.toFixed(4),hold:+hold.toFixed(4),t:S.s.trades.length+(S.s.pos?1:0),usd:S.usd},...runs.filter(r=>r.d!==S.start)].slice(0,300);mem.set('runs7',JSON.stringify(runs))
 $('tctl').hidden=true;$('tend').hidden=false;const n=S.s.trades.length;$('tsum').textContent=S.s.pos?`${sg(pl)} so far, still holding`:n?`${n} trade${n>1?'s':''}, ${sg(pl)}`:'No trades this week'
 $('tcmp').replaceChildren(row('The bot',sg(pl),cls(pl)),row('Just holding the Nasdaq',sg(hold),cls(hold)));$('tmore').hidden=z.date>=LAST;$('tmore').textContent=n?'Play until the next trade':'Play until it trades';board();window.botApi.sync()}
async function more(){const b=$('tmore');b.disabled=true;$('tmsg2').textContent='';try{const n=await days(S.days.at(-1).date,1,true);if(!n.length)throw Error('That’s the end of the price data.');S.days.push(...n);S.done=false;S.seek=true;S.base=S.s.trades.length;S.play=true;$('tend').hidden=true;$('tctl').hidden=false;play(true);scrollTo(0,0);tick()}catch(e){$('tmsg2').textContent=e.message}finally{b.disabled=false}}
function board(){const n=runs.length;$('tboard').hidden=!n;if(!n)return;const sum=k=>runs.reduce((a,r)=>a+r[k]/r.usd*size(),0),up=runs.filter(r=>r.pl>.005).length,dn=runs.filter(r=>r.pl<-.005).length
 $('tstats').replaceChildren(row('Replays',String(n)),row('Made / lost / flat',`${up} / ${dn} / ${n-up-dn}`),row('The bot, total',sg(sum('pl')),cls(sum('pl'))),row('Just holding, total',sg(sum('hold')),cls(sum('hold'))))
 $('truns').replaceChildren(...runs.slice(0,12).map(r=>row(nice(r.d)+(r.n>5?` (${r.n} days)`:''),r.t?sg(r.pl/r.usd*size()):'No trade',r.t?cls(r.pl):'m')))}
$('tgo').addEventListener('click',()=>{const v=$('tdate').value;if(!v||v<FIRST||v>LAST){$('tmsg').className='down';$('tmsg').textContent='Pick a date from January 4, 2010 to December 11, 2026.';return}pick(v)})
$('trand').addEventListener('click',()=>pick(other(),true))
$('tplay').addEventListener('click',()=>{S.play=!S.play;play(S.play);tick()})
$('tday').addEventListener('click',()=>{let r;do r=step();while(!r);draw();clearTimeout(timer);if(r==='end'){ended().then(m=>{if(m)tick()});return}if(S.play)timer=setTimeout(tick,r==='order'?2500:600)})
$('tskip').addEventListener('click',async()=>{clearTimeout(timer);S.play=false;const b=$('tskip');b.disabled=true;try{do{while(step()!=='end');draw()}while(await ended())}finally{b.disabled=false}})
$('tmore').addEventListener('click',more);const back=()=>{clearTimeout(timer);S=null;$('tpick').hidden=false;$('tlive').hidden=true;scrollTo(0,0)};$('tnew').addEventListener('click',back);$('tquit').addEventListener('click',back)
let arm=0;$('tclear').addEventListener('click',()=>{if(Date.now()-arm<4000){runs=[];mem.del('runs7');$('tclear').textContent='Clear results';arm=0;board()}else{arm=Date.now();$('tclear').textContent='Tap again to clear';setTimeout(()=>{$('tclear').textContent='Clear results'},4000)}})
new ResizeObserver(()=>S&&S.bi>=0&&chart()).observe($('tchart'))
const tab=t=>{for(const x of['bot','train','trades','order','live']){$('p-'+x).hidden=x!==t;$('n-'+x)?.setAttribute('aria-current',x===t||(t==='live'&&x==='bot')?'page':'false')}window.botApi.showLive(t==='live');if(t!=='train'&&S&&S.play&&!S.done){S.play=false;clearTimeout(timer);play(false)}scrollTo(0,0)}
window.botApi.tab=tab;$('n-bot').addEventListener('click',()=>tab('bot'));$('n-train').addEventListener('click',()=>{tab('train');board()});$('n-order').addEventListener('click',()=>tab('order'));for(const i of['n-trades','tosee'])$(i).addEventListener('click',()=>{tab('trades');window.botApi.showTrades()})
$('weeks').append(...window.WEEKS.map(([d,n,p,q])=>{const b=el('button'),v=ui.svg();ui.line(v,q,p<0?'var(--down)':'var(--up)');b.append(v,el('b','',n),el('span','m',`${nice(d,{month:'short',year:'numeric'})}, ${p>0?'+':'−'}${Math.abs(p).toFixed(1)}%`));b.addEventListener('click',()=>{$('tdate').value=d;scrollTo(0,0);pick(d)});return b}));$('tdate').value='2020-03-16';board()
}
