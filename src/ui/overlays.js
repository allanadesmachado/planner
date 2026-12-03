// overlays, toasts, menus
import { $, esc, today } from '../core/utils.js';
import { S, setS } from '../data/store.js';
import { save } from '../data/sync.js';
import { ic } from '../core/icons.js';

const stack=[];
let lastPt={x:0,y:0,t:0};
document.addEventListener('pointerdown',e=>{lastPt={x:e.clientX,y:e.clientY,t:performance.now()}},true);
const originNow=()=>performance.now()-lastPt.t<1200?{x:lastPt.x,y:lastPt.y}:null;
function overlay(html,cls){
  const sc=document.createElement('div');sc.className='scrim '+(cls||'');sc.innerHTML=html;document.body.appendChild(sc);
  const o={el:sc,closed:false,close(v){
    if(o.closed)return;o.closed=true;const i=stack.indexOf(o);if(i>=0)stack.splice(i,1);
    const panel=sc.querySelector('.sheet,.cmd');
    if(panel&&panel._out&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      sc.style.pointerEvents='none';
      sc.animate([{opacity:1},{opacity:0}],{duration:240,easing:'ease-in',fill:'forwards'});
      const a=panel.animate(panel._out,{duration:260,easing:'cubic-bezier(.5,0,.75,.4)',fill:'forwards'});
      a.onfinish=a.oncancel=()=>sc.remove();setTimeout(()=>sc.remove(),400);
    }else sc.remove();
    if(o.onclose)o.onclose(v)}};
  stack.push(o);
  sc.addEventListener('mousedown',e=>{if(e.target===sc)o.close()});
  return o;
}
function springIn(el,origin){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  if(innerWidth<=600){
    el._out=[{transform:'translateY(0)'},{transform:'translateY(100%)'}];
    el.animate([{transform:'translateY(100%)'},{transform:'translateY(0)'}],{duration:420,easing:'cubic-bezier(.2,1,.3,1)'});return}
  const r=el.getBoundingClientRect();let dx=0,dy=18,s=.92;
  if(origin){dx=origin.x-(r.left+r.width/2);dy=origin.y-(r.top+r.height/2);s=.3}
  el.animate([{transform:`translate(${dx}px,${dy}px) scale(${s})`,opacity:0},{transform:'translate(0,0) scale(1)',opacity:1}],{duration:origin?500:400,easing:'cubic-bezier(.2,1.28,.35,1)'});
  /* closing plays the same pop backwards: a small swell, then back to where it came from */
  el._out=[{transform:'translate(0,0) scale(1)',opacity:1,offset:0},{transform:'translate(0,0) scale(1.025)',opacity:1,offset:.22},{transform:`translate(${dx}px,${dy}px) scale(${s})`,opacity:0,offset:1}];
}
function toast(msg,o){
  o=o||{};const w=$('#toasts');if(!w)return;
  const el=document.createElement('div');el.className='toast';
  el.innerHTML=`<span>${esc(msg)}</span>${o.label?`<button>${esc(o.label)}</button>`:''}`;
  if(o.label)el.querySelector('button').onclick=()=>{if(o.fn)o.fn();el.remove()};
  w.appendChild(el);setTimeout(()=>el.remove(),o.ms||4200);
  while(w.children.length>3)w.firstChild.remove();
}
const snapshot=()=>JSON.stringify(S);
function undoable(msg,sn){toast(msg,{label:'Desfazer',fn:()=>{setS(JSON.parse(sn));save()},ms:6000})}
function choose(title,msg,choices){
  return new Promise(res=>{
    const o=overlay(`<div class="sheet" style="width:min(420px,100%)"><div class="sh-h"><div class="h2">${esc(title)}</div>${msg?`<div class="muted">${esc(msg)}</div>`:''}</div><div class="sh-f" style="flex-wrap:wrap;border-top:0;padding-top:8px"><span class="sp"></span><button class="btn" data-v="">Cancelar</button>${choices.map((c,i)=>`<button class="btn ${c.cls||''}" data-v="${i}">${esc(c.l)}</button>`).join('')}</div></div>`);
    let out=null;o.onclose=()=>res(out);
    o.el.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;out=b.dataset.v===''?null:choices[+b.dataset.v].v;o.close()});
    springIn($('.sheet',o.el),originNow());
  });
}
const confirmDel=(title,msg,label)=>choose(title,msg,[{l:label||'Excluir',v:true,cls:'pri dng'}]);
const SCOPE_CH=verb=>[{l:'Só este evento',v:'this'},{l:'Este e os próximos',v:'future'},{l:'Todos os eventos',v:'all',cls:'pri'}];

let popEl=null;
function closePop(){if(popEl){popEl.remove();popEl=null}}
function openPop(html,x,y){
  closePop();const p=document.createElement('div');p.className='pop';p.innerHTML=html;document.body.appendChild(p);popEl=p;
  const r=p.getBoundingClientRect();
  p.style.left=Math.max(8,Math.min(x,innerWidth-r.width-8))+'px';
  p.style.top=Math.max(8,Math.min(y,innerHeight-r.height-8))+'px';
  return p;
}
function menu(anchor,items){
  let x,y;
  if(anchor&&anchor.getBoundingClientRect){const r=anchor.getBoundingClientRect();x=r.left;y=r.bottom+4}else{x=anchor.x;y=anchor.y}
  const html=items.map((it,i)=>it.sep?'<hr>':it.g?`<div class="gl">${esc(it.g)}</div>`:`<button type="button" data-i="${i}" class="${it.dng?'dng':''}">${it.i?ic(it.i):''}<span>${esc(it.l)}</span></button>`).join('');
  const p=openPop(html,x,y);
  p.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;closePop();items[+b.dataset.i].fn()});
}
function datePop(anchor,cur,fn){
  const r=anchor.getBoundingClientRect?anchor.getBoundingClientRect():{left:anchor.x,bottom:anchor.y};
  const p=openPop(`<div class="gl">Escolha uma data</div><input type="date" class="in" value="${cur||today()}"><div style="display:flex;gap:6px;margin-top:6px"><button type="button" data-n="1" class="btn sm" style="width:auto">Hoje</button><button type="button" data-n="2" class="btn sm" style="width:auto">Limpar</button></div>`,r.left,r.bottom+4);
  const inp=$('input',p);inp.focus();
  inp.onchange=()=>{closePop();fn(inp.value)};
  p.addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(!b)return;closePop();fn(b.dataset.n==='1'?today():'')});
}

export { stack, lastPt, originNow, overlay, springIn, toast, snapshot, undoable, choose, confirmDel, SCOPE_CH, popEl, closePop, openPop, menu, datePop };
