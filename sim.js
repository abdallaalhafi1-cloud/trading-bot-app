"use strict";
// The bot's rule, replayed on past days. Same rule as bot.py. No page code here, so it can be tested alone.
// Buys at 3:55pm when the score is below 0.2, then follows the price with a trailing stop. 200 points is 0.76% of the
// late-2026 Nasdaq-100, so older, lower prices use the same 0.76%: 200 whole points would have been 10% back in 2010.
const Sim={BUY:.2,TRAIL:200/26300,COST:.0001,RULE:'lessons',
 // {o, b:"close change,high above close,low below close ..."} in tenths of a point
 decode(date,x){let c=x.o;const h=[],l=[],cl=[];for(const t of x.b.split(' ')){const[a,b,e]=t.split(',').map(Number);c+=a;cl.push(c/10);h.push((c+b)/10);l.push((c-e)/10)}return{date,open:x.o/10,h,l,c:cl,short:!!x.short}},
 score(day,upto){let hi=-Infinity,lo=Infinity;for(let i=0;i<=upto;i++){hi=Math.max(hi,day.h[i]);lo=Math.min(lo,day.l[i])}return hi>lo?(day.c[upto]-lo)/(hi-lo):.5},
 fresh(){return{pos:null,real:0,trades:[]}},
 // extra = {avg: 200-day average before that day, news: major report on the next trading day}
 avoid(day){const x=day.extra||{},p=day.c[76];if(x.avg&&p<x.avg)return'trend';if(x.news)return'news';let hi=-Infinity,lo=Infinity;for(let i=0;i<=76;i++){hi=Math.max(hi,day.h[i]);lo=Math.min(lo,day.l[i])}return(hi-lo)/p<Sim.TRAIL?'slow':null},
 kind(day){return day.c[76]/day.open<=.98?'Big drop day':day.c[76]<day.c[70]?'Still falling':'Bouncing'},
 pnl(s,price,usd){return s.real+(s.pos?usd*(price/s.pos.price-1)-usd*Sim.COST:0)},
 stop(s){return s.pos?s.pos.peak*(1-Sim.TRAIL):null},
 // One 5-minute bar. Returns a buy or sell, what happened at the close, or null.
 bar(s,day,b,usd){const n=day.c.length,p=s.pos
  if(p){if(!b){p.days++;p.rest=null}
   const from=b?day.c[b-1]:day.open;let price=null
   p.dip=Math.min(p.dip,day.l[b]/p.price-1)
   if(p.rest!=null&&day.l[b]<=p.rest)price=Math.min(p.rest,from)           // the resting stop order fills
   else{p.peak=Math.max(p.peak,day.h[b]);if(b%3===1||b>=70){const v=Sim.stop(s);if(day.c[b]<=v)price=day.c[b];else p.rest=Math.max(p.rest??0,v)}}   // checks about every 15 minutes
   if(price!=null){const pl=usd*(price/p.price-1)-usd*Sim.COST*(1+price/p.price),f=(x,d)=>+x.toFixed(d);s.real+=pl;s.pos=null;s.trades.push({in:p.date,out:day.date,pct:f(pl/usd*100,4),usd,pl:f(pl,4),buy:p.price,sell:f(price,1),scoreIn:f(p.k,3),scoreOut:f(Math.min(1,Math.max(0,Sim.score(day,b))),3),days:p.days,dip:f(p.dip*100,2),top:f((p.peak/p.price-1)*100,2),dayMove:f(p.move*100,2),rule:Sim.RULE,kind:p.kind});return{a:'sell',price:f(price,1),pl,b}}}
  if(b<n-1)return null
  if(s.pos)return{a:'hold',b}
  if(day.short)return{a:'skip',b}
  const k=Sim.score(day,76),price=day.c[77]
  if(k<Sim.BUY){const why=Sim.avoid(day);if(why)return{a:'avoid',k,why,b};s.pos={price,kind:Sim.kind(day),date:day.date,k,days:0,dip:0,peak:price,rest:null,move:price/day.open-1};return{a:'buy',k,price,b}}
  return{a:'wait',k,b}},
 day(s,day,usd){const o=[];for(let b=0;b<day.c.length;b++){const r=Sim.bar(s,day,b,usd);if(r)o.push(r)}return o}}
if(typeof module!=='undefined')module.exports=Sim
