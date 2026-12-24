"use strict";{
// Small drawing helpers shared by the tabs.
const NS='http://www.w3.org/2000/svg',s=(t,a,...k)=>{const e=document.createElementNS(NS,t);for(const n in a)e.setAttribute(n,a[n]);e.append(...k);return e}
const arc=(a,b)=>{const p=k=>{const r=Math.PI*(1-k);return`${(100+84*Math.cos(r)).toFixed(2)} ${(100-84*Math.sin(r)).toFixed(2)}`};return`M${p(a)}A84 84 0 0 1 ${p(b)}`}
let uid=0
window.ui={
 // Half-circle score dial: 0 on the left (buy), 1 on the right (sell). null hides the needle.
 dial(e,k){if(!e.firstChild){const z=(a,b,c)=>s('path',{d:arc(a,b),style:`stroke:${c}`});e.append(s('svg',{viewBox:'0 0 200 122','aria-hidden':'true'},z(0,.19,'var(--up)'),z(.21,.79,'var(--line)'),z(.81,1,'var(--down)'),s('g',{class:'n'},s('path',{d:'M100 34V9',style:'stroke:var(--ink);stroke-width:6;stroke-linecap:round'}))),document.createElement('b'))}
  const n=e.querySelector('.n'),v=k==null?null:Math.min(1,Math.max(0,+k||0));n.style.display=v==null?'none':'';if(v!=null)n.style.transform=`rotate(${v*180-90}deg)`;const b=e.querySelector('b');b.textContent=v==null?'–':v.toFixed(2);b.style.color=v==null?'':v<.2?'var(--up)':v>.8?'var(--down)':''},
 // Line with a soft fill. Fewer than two points draws a dashed line.
 line(e,p,color='var(--lime)'){e.setAttribute('viewBox','0 0 100 100');e.setAttribute('preserveAspectRatio','none');e.setAttribute('aria-hidden','true');const st={fill:'none','vector-effect':'non-scaling-stroke','stroke-linejoin':'round','stroke-linecap':'round'}
  if(!p||p.length<2)return e.replaceChildren(s('path',{...st,d:'M0 60H100',style:`stroke:${color};stroke-width:2.5;opacity:.6`,'stroke-dasharray':'2 8'}))
  const lo=Math.min(...p),hi=Math.max(...p),y=v=>hi>lo?94-(v-lo)/(hi-lo)*88:50,d='M'+p.map((v,i)=>`${(i/(p.length-1)*100).toFixed(2)} ${y(v).toFixed(2)}`).join('L'),id='g'+ ++uid
  e.replaceChildren(s('defs',{},s('linearGradient',{id,x1:0,y1:0,x2:0,y2:1},s('stop',{offset:0,style:`stop-color:${color};stop-opacity:.32`}),s('stop',{offset:1,style:`stop-color:${color};stop-opacity:0`}))),s('path',{d:d+'L100 100L0 100Z',fill:`url(#${id})`}),s('path',{...st,d,style:`stroke:${color};stroke-width:2.5`}))},
 svg:()=>s('svg',{}),
 icon:d=>s('svg',{class:'i',viewBox:'0 0 24 24','aria-hidden':'true'},s('path',{d})),
 ring(w,n){const c=2*Math.PI*44,e=document.createElement('div'),t=document.createElement('div'),m=document.createElement('small');e.className='ring';t.append(Math.round(w/n*100)+'%',m);m.textContent='won';e.append(s('svg',{viewBox:'0 0 100 100','aria-hidden':'true'},s('circle',{cx:50,cy:50,r:44,style:'stroke:var(--down)'}),s('circle',{cx:50,cy:50,r:44,style:'stroke:var(--up)','stroke-dasharray':`${c*w/n} ${c}`})),t);return e},
 money(e,t){const i=t.lastIndexOf('.'),m=document.createElement('small');if(i<0){e.textContent=t;return}m.textContent=t.slice(i);e.replaceChildren(t.slice(0,i),m)}}
}
