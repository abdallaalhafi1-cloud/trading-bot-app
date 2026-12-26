"use strict";
// The bot's rule, replayed on past days. Same rule as bot.py. No page code here, so it can be tested alone.
// Checks every 10 minutes. From 10:30am it buys when the score is below 0.2, at most once a day and not on a day it sold for a win. On a day with no trade by 2:30pm it buys anyway. It buys a call option about a month
// from expiry, at the strike nearest the price that the order amount covers. From the next day it sells when the index
// gets back to the day before's high, if that's above the buy. It also sells when the index is 600 points below its
// high since the buy, or 5 trading days before expiry. 600 points is 2.28% of the late-2026 Nasdaq-100, so older, lower prices use 2.28%.
// Below the 200-day average that buy is a put, a bet on a fall. A put sells at the day before's low, or 600 points above its
// low since the buy. The daily trade is always a call. Old option prices aren't stored. They're estimated with the Black-Scholes formula from the VXN index,
// matched to real QQQ option prices of 23 December 2026 (LEVEL and SLOPE, puts PLEVEL and PSLOPE from 24 December), and each trade is
// scaled to QQQ at $678, so $200 buys what it would buy now.
const Sim={BUY:.2,TRAIL:600/26300,SLOW:200/26300,LEVEL:.79,SLOPE:.45,RATE:.02,QQQ:678,LIFE:20,OUT:5,PLEVEL:.71,PSLOPE:1,RULE:'puts',FIRST:11,LAST:75,FORCE:59,
 // {o, b:"close change,high above close,low below close ..."} in tenths of a point
 decode(date,x){let c=x.o;const h=[],l=[],cl=[];for(const t of x.b.split(' ')){const[a,b,e]=t.split(',').map(Number);c+=a;cl.push(c/10);h.push((c+b)/10);l.push((c-e)/10)}return{date,open:x.o/10,h,l,c:cl,short:!!x.short}},
 score(day,upto){let hi=-Infinity,lo=Infinity;for(let i=0;i<=upto;i++){hi=Math.max(hi,day.h[i]);lo=Math.min(lo,day.l[i])}return hi>lo?(day.c[upto]-lo)/(hi-lo):.5},
 fresh(){return{pos:null,ph:0,hi:0,plo:0,lo:0,real:0,trades:[],n:0,mark:0}},
 // extra = {avg: 200-day average before that day, news: major report on the next trading day}
 down(day,b){const x=day.extra||{};return!!(x.avg&&day.c[b]<x.avg)},
 avoid(day,b){const x=day.extra||{},p=day.c[b];if(x.news)return'news';let hi=-Infinity,lo=Infinity;for(let i=0;i<=b;i++){hi=Math.max(hi,day.h[i]);lo=Math.min(lo,day.l[i])}return(hi-lo)/p<Sim.SLOW?'slow':null},
 kind(b){return b<29?'Morning':b<59?'Midday':'Late day'},
 norm(x){const t=1/(1+.2316419*Math.abs(x)),p=Math.exp(-x*x/2)*.3989422804*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return x>0?1-p:p},
 // Estimated price of one call per share: price S, strike K, days left in trading days, yearly volatility v.
 call(S,K,left,v){if(left<=0)return Math.max(0,S-K);const q=v*Math.sqrt(left/252),d=Math.log(S/K)/q+q/2;return S*Sim.norm(d)-K*Sim.norm(d-q)},
 vol(day,b){const[a,z]=day.extra?.iv||[.2,.2];return a+(z-a)*(b+1)/78},
 est(S,K,left,v,put){const F=S*Math.exp(Sim.RATE*Math.max(0,left)/252),x=Math.log(K/S);if(!put)return Sim.call(F,K,left,Math.max(.06,v*Sim.LEVEL-Sim.SLOPE*x));
  return Math.max(0,Sim.call(F,K,left,Math.max(.06,v*Sim.PLEVEL-(x<0?Sim.PSLOPE:Sim.SLOPE)*x))-F+K)},
 cost(x){return .02+.004*x},                         // half the gap between buying and selling price
 pick(day,b,usd,put){const S=Sim.QQQ,left=Sim.LIFE+1-(b+1)/78,v=Sim.vol(day,b);for(let i=0;i<=S*.35;i++){const K=put?Math.floor(S)-i:Math.ceil(S)+i,m=Sim.est(S,K,left,v,put),c=m+Sim.cost(m);if(c*100<=usd)return c>=.05?{K,c,q:Math.floor(usd/(c*100))}:null}return null},
 // What the option could be sold for now, per share.
 worth(s,day,b){const p=s.pos;const m=Sim.est(Sim.QQQ*day.c[b]/p.price,p.K,Sim.LIFE+1-(s.n-p.n)-(b+1)/78,Sim.vol(day,b),p.put);return Math.max(0,m-Sim.cost(m))},
 pnl(s){return s.real+(s.pos?(s.mark-s.pos.c)*100*s.pos.q:0)},
 stop(s){return s.pos?s.pos.peak*(s.pos.put?1+Sim.TRAIL:1-Sim.TRAIL):null},
 // One 5-minute bar. Returns a buy, a sell, a new reason for skipping a buy, what happened at the close, or null.
 bar(s,day,b,usd){const n=day.c.length,p=s.pos,check=b%2===1,f=(x,d)=>+x.toFixed(d);if(!b){s.ph=s.hi;s.hi=0;s.plo=s.lo;s.lo=Infinity;s.n++;s.day={bought:false,why:[],held:!!p,won:false};s.want=null}
  s.hi=Math.max(s.hi,day.h[b]);s.lo=Math.min(s.lo,day.l[b])
  if(p){if(!b)p.days++
   p.peak=p.put?Math.min(p.peak,day.l[b]):Math.max(p.peak,day.h[b]);s.mark=Sim.worth(s,day,b);const g=s.mark/p.c-1;p.dip=Math.min(p.dip,g);p.top=Math.max(p.top,g)
   if(check){const S=day.c[b],late=Sim.LIFE+1-(s.n-p.n)-(b+1)/78<=Sim.OUT;p.rest=Sim.stop(s);const hit=p.put?S>=p.rest:S<=p.rest,high=!(hit||late)&&p.days>0&&(p.put?S<=s.plo&&S<p.price:S>=s.ph&&S>p.price)
    if(hit||late||high){const pl=(s.mark-p.c)*100*p.q;s.real+=pl;s.pos=null;s.day.won=pl>0;s.trades.push({in:p.date,out:day.date,pct:f(pl/p.usd*100,4),usd:p.usd,pl:f(pl,4),buy:p.price,sell:f(S,1),scoreIn:f(p.k,3),scoreOut:f(Math.min(1,Math.max(0,Sim.score(day,b))),3),days:p.days,dip:f(p.dip*100,2),top:f(p.top*100,2),dayMove:f(p.move*100,2),rule:Sim.RULE,kind:p.kind});return{a:'sell',price:f(S,1),got:s.mark*100*p.q,late,high,put:p.put,pl,b}}}}
  else if(s.want){const w=s.want,price=day.c[b],o=Sim.pick(day,b,usd,w.put);s.want=null                                     // filled one bar after the check
   if(!o){if(w.put)s.day.noput=true;else s.day.why.push('cost');return{a:'avoid',k:w.k,why:w.put?'putcost':'cost',b}}
   s.day.bought=true;s.pos={price,...o,put:w.put,usd,n:s.n,kind:w.kind,date:day.date,k:w.k,days:0,dip:0,top:0,peak:price,rest:price*(w.put?1+Sim.TRAIL:1-Sim.TRAIL),move:price/day.open-1};s.mark=Sim.worth(s,day,b);return{a:'buy',k:w.k,price,b,put:w.put,forced:w.kind==='Daily trade'}}
  else if(check&&!day.short&&!s.day.bought&&!s.day.won&&!s.day.why.includes('cost')&&b>=Sim.FIRST&&b<=Sim.LAST){const k=Sim.score(day,b)
   const why=k<Sim.BUY?Sim.avoid(day,b):'none'
   const put=Sim.down(day,b);if(!why&&!(put&&s.day.noput)){s.want={k,put,kind:put?'Put':Sim.kind(b)}}else if(b>=Sim.FORCE&&!s.day.held)s.want={k,put:false,kind:'Daily trade'};else if(why&&why!=='none'){if(!s.day.why.includes(why)){s.day.why.push(why);return{a:'avoid',k,why,b}}}}
  if(b<n-1)return null
  if(s.pos)return{a:'hold',b}
  if(day.short)return{a:'skip',b}
  return s.day.bought||s.day.why.length?null:{a:'wait',b}},
 day(s,day,usd){const o=[];for(let b=0;b<day.c.length;b++){const r=Sim.bar(s,day,b,usd);if(r)o.push(r)}return o}}
if(typeof module!=='undefined')module.exports=Sim
