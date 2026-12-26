"use strict";{
// Finished replay trades: saved on the phone at once, then sent in batches to the private repository by its "record" job.
const A=window.botApi,{gh,el,$,usd,sg,cls,row,mem,num}=A,key=t=>t.in+t.out+(t.rule||''),GAP=30*60e3
let mine=[],repo=null,all={},shown=30,sending=false;try{mine=JSON.parse(mem.get('tdb'))||[]}catch{}
const store=()=>mem.set('tdb',JSON.stringify(mine)),pend=()=>mine.filter(t=>!t.ok),val=n=>document.querySelector(`input[name=${n}]:checked`).value
A.saveTrade=t=>{mine=[{...t},...mine.filter(x=>key(x)!==key(t))].slice(0,2000);if(!store())$('dstat').textContent='This phone’s storage is full, so that trade wasn’t saved.'}
function status(t,c=''){const n=pend().length;$('dstat').textContent=t||(n?`${n} trade${n>1?'s':''} waiting to be sent.`:mine.length?'Everything is saved to the database.':'No replay trades yet.');$('dstat').className=c;$('dsend').hidden=!n;$('dsend').disabled=sending}
A.sync=async force=>{const b=pend().slice(0,200);if(!b.length||sending||(!force&&Date.now()-num(mem.get('synced'))<GAP))return status()
 sending=true;status('Saving to the database…');let msg='',c=''
 try{const runs=async()=>(await gh('actions/workflows/record.yml/runs?per_page=1')).workflow_runs?.[0],old=(await runs())?.id||0
  await gh('actions/workflows/record.yml/dispatches',{method:'POST',body:JSON.stringify({ref:'main',inputs:{trades:JSON.stringify(b.map(({ok,...t})=>t))}})});mem.set('synced',String(Date.now()))
  let done=null;for(let i=0;i<30&&!done;i++){await new Promise(r=>setTimeout(r,4000));const r=await runs();if(r&&r.id>old&&r.status==='completed')done=r.conclusion}
  if(done==='success'){const s=new Map(b.map(t=>[key(t),t.pct]));for(const t of mine)if(s.get(key(t))===t.pct)t.ok=1;store();repo=null}else{msg='The database didn’t confirm the save. Your trades are still on this phone.';c='warn'}}
 catch(e){msg=e.message+' Your trades are still on this phone.';c='warn'}finally{sending=false;status(msg,c)}}
$('dsend').addEventListener('click',()=>A.sync(true))
const nice=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}),avg=(a,k)=>a.reduce((s,t)=>s+num(t[k]),0)/a.length,pc=x=>(x>0?'+':x<0?'−':'')+Math.abs(x).toFixed(2)+'%'
async function rows(src){if(src==='paper')return A.paper.map(t=>({in:t.in,out:t.out,pct:t.pl/t.cost*100,pl:t.pl,kind:t.kind,what:t.what}))
 const f=A.same?'history-day':'history';if(src==='all')return all[f]??=await gh(`contents/trades/${f}.json`,{},true)
 repo??=await gh('contents/trades/replays.json',{},true);const m=new Map(repo.map(t=>[key(t),t]));for(const t of mine)m.set(key(t),t);return[...m.values()].filter(t=>t.rule===(A.same?Sim.SAME:Sim.RULE))}
let turn=0;A.showTrades=async()=>{const me=++turn,src=val('src'),w=val('win');status();$('dsync').hidden=src!=='mine';let list,err='';$('dsrc').className='m'
 try{list=await rows(src)}catch(e){err=e.message;list=src==='mine'?mine.filter(t=>t.rule===(A.same?Sim.SAME:Sim.RULE)):[]}if(me!==turn)return
 list=[...list].sort((a,b)=>b.out<a.out?-1:b.out>a.out?1:0);const won=list.filter(t=>num(t.pct)>0),lost=list.filter(t=>num(t.pct)<=0),pl=t=>src==='paper'?num(t.pl):num(t.pct)/100*A.size
 $('dsrc').textContent=err||(src==='all'?`Every trade the paper bot’s rules would have made from 2010 to December 2026, up to ${usd(A.size)} each. Option prices are estimates.`:src==='paper'?'Trades from your real paper account.':`${A.same?'Same-day trades':'Trades'} from your replays, shown at up to ${usd(A.size)} each. Option prices are estimates, and each trade counts once.`);if(err)$('dsrc').className='down'
 let tot=0;const pts=[...list].reverse().map(t=>tot+=pl(t));$('dhead').hidden=!list.length;if(list.length){ui.money($('dtot'),sg(tot));ui.line($('dcurve'),[0,...pts],tot<0?'var(--down)':'var(--lime)')
  const w=el('div','sum'),r=el('div');r.append(row('Finished trades',String(list.length)),row('Won',String(won.length),'up'),row('Lost',String(lost.length),'down'));w.append(ui.ring(won.length,list.length),r);$('dsum').replaceChildren(w)}
 else $('dsum').replaceChildren(el('p','',src==='paper'?'No finished trades yet. '+(A.same?'Expect about 16 a month.':'Expect about five a month.'):err?'Nothing to show.':'No trades yet. Play a random week in Training.'))
 const cmp=src!=='paper'&&won.length&&lost.length;$('dcmp').hidden=!cmp
 if(cmp){$('dtab').replaceChildren(...[['Result',k=>pc(avg(k,'pct'))],['Days held',k=>avg(k,'days').toFixed(1)],['Option’s highest',k=>pc(avg(k,'top'))],['Option’s lowest',k=>pc(avg(k,'dip'))],['Score at buy',k=>avg(k,'scoreIn').toFixed(2)],['Nasdaq that day',k=>pc(avg(k,'dayMove'))]].map(([n,f])=>{const r=el('tr');r.append(el('td','m',n),el('td','up',f(won)),el('td','down',f(lost)));return r}))
  $('dnote').textContent=list.length<100?`${list.length} trades is too few to change the rules on. Since 2010 has more.`:'Differences here are clues, not proof. We test any rule change on all years before using it.'}
 const kinds=['Morning','Midday','Late day','Daily trade','Put'].map(k=>[k,list.filter(t=>t.kind===k)]).filter(x=>x[1].length);$('dkind').hidden=!kinds.length
 $('dkt').replaceChildren(...kinds.map(([k,a])=>{const r=el('tr'),m=avg(a,'pct');r.append(el('td','m',k),el('td','',String(a.length)),el('td','',Math.round(a.filter(t=>num(t.pct)>0).length/a.length*100)+'%'),el('td',cls(m),pc(m)));return r}))
 const L=w==='both'?list:w==='won'?won:lost;$('dlist').replaceChildren(...L.slice(0,shown).map(t=>{const v=el('div','tr'),good=num(t.pct)>0,i=el('i',good?'':'l'),d=el('div');i.append(ui.icon(good?'M7 17L17 7M9 7h8v8':'M7 7l10 10M17 9v8H9'));d.append(el('b','',`${nice(t.in)}`),el('div','m',src==='paper'?`Sold ${nice(t.out)}`:`${num(t.days)?`Held ${num(t.days)} day${num(t.days)===1?'':'s'}`:'Same day'}, lowest ${pc(num(t.dip))}`),el('div','m',src==='paper'&&t.what?t.what:t.kind||''));const e=el('div');e.style.textAlign='right';e.append(el('b',cls(pl(t)),sg(pl(t))),el('div','m',pc(num(t.pct))));v.append(i,d,e);return v}));if(!L.length&&list.length)$('dlist').replaceChildren(el('p','m','None.'));$('dmore').hidden=L.length<=shown}
for(const i of document.querySelectorAll('input[name=src],input[name=win]'))i.addEventListener('change',()=>{shown=30;A.showTrades()})
$('dmore').addEventListener('click',()=>{shown+=60;A.showTrades()});status()
}
