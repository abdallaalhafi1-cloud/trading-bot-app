"use strict";
// The bot's rule, replayed on past days. Same thresholds as bot.py. No page code here, so it can be tested alone.
const Sim={BUY:.2,SELL:.8,COST:.0001,
 // {o, b:"close change,high above close,low below close ..."} in tenths of a point
 decode(date,x){let c=x.o;const h=[],l=[],cl=[];for(const t of x.b.split(' ')){const[a,b,e]=t.split(',').map(Number);c+=a;cl.push(c/10);h.push((c+b)/10);l.push((c-e)/10)}return{date,open:x.o/10,h,l,c:cl,short:!!x.short}},
 score(day,upto){let hi=-Infinity,lo=Infinity;for(let i=0;i<=upto;i++){hi=Math.max(hi,day.h[i]);lo=Math.min(lo,day.l[i])}return hi>lo?(day.c[upto]-lo)/(hi-lo):.5},
 fresh(){return{pos:null,real:0,trades:[]}},
 pnl(s,price,usd){return s.real+(s.pos?usd*(price/s.pos.price-1)-usd*Sim.COST:0)},
 // Decide at 3:55pm (after bar 76), trade at the 4pm close (bar 77). Changes s and returns what happened.
 decide(s,day,usd){if(day.short)return{a:'skip'};const k=Sim.score(day,76),price=day.c[77]
  if(s.pos&&k>Sim.SELL){const pl=usd*(price/s.pos.price-1)-usd*Sim.COST*(1+price/s.pos.price);s.real+=pl;s.trades.push({in:s.pos.date,out:day.date,pl});s.pos=null;return{a:'sell',k,price,pl}}
  if(!s.pos&&k<Sim.BUY){s.pos={price,date:day.date};return{a:'buy',k,price}}
  return{a:'wait',k,price}}}
if(typeof module!=='undefined')module.exports=Sim
