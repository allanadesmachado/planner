// calendar · holidays (Brazil, computed for any year)
import { S, UI } from '../data/store.js';
import { areaOf, evOf, isOpen, projColor, projOf, taskColor, taskOf } from '../data/lookups.js';
import { goalProg, goalsFor } from '../data/progress.js';
import { PALETTE } from '../core/constants.js';
import { $$, WD, WD3, addDays, clamp, dLong, dMon, dShort, dow, dur, esc, fmtD, fmtDur, hhmm, mins, monthStart, nowMin, orderedDays, pad, parse, relD, today, wkStart } from '../core/utils.js';
import { evDone, scheduleTask, syncFromEvent, taskBlock } from '../data/relations.js';
import { eventsOn, findOcc } from '../data/recurrence.js';
import { ic } from '../core/icons.js';
import { moveOcc } from '../ui/sheets.js';
import { toast } from '../ui/overlays.js';
import { save } from '../data/sync.js';
import { reschedule } from './task-row.js';

const hourH=()=>innerWidth<=600?46:54;
const isMs=e=>false;
function milestonesOn(d){
  const out=[];
  for(const p of S.projects){
    for(const m of p.milestones||[])if(m.date===d)out.push({title:m.title,color:projColor(p),done:m.done,kind:'milestone',pid:p.id});
    if(p.deadline===d&&p.status!=='completed')out.push({title:p.name+' · prazo',color:projColor(p),kind:'deadline',pid:p.id});
  }
  for(const g of S.goals)if(g.deadline===d&&!goalProg(g).complete)out.push({title:g.title,color:(areaOf(g.areaId)||{}).color||PALETTE[1],kind:'goal',gid:g.id});
  return out;
}


/* ---- holidays (Brazil, computed for any year) ---- */
function easterOf(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1;return `${y}-${pad(mo)}-${pad(da)}`}
function nthWd(y,m,wd,n){const first=`${y}-${pad(m)}-01`;const off=(wd-dow(first)+7)%7;return addDays(first,off+7*(n-1))}
const HOL_C={holiday:'#80D2F9',optional:'#80D2F9',regional:'#FEA8BF',commem:'#FEC30B'};
const HOLMEMO={};
function holidaysFor(y){
  if(HOLMEMO[y])return HOLMEMO[y];
  const m={},add=(d,t,k)=>{(m[d]=m[d]||[]).push({title:t,kind:k,color:HOL_C[k]})};
  const E=easterOf(y);
  add(`${y}-01-01`,'Confraternização Universal','holiday');
  add(`${y}-02-02`,'Nossa Sra. dos Navegantes (Porto Alegre)','regional');
  add(addDays(E,-48),'Carnaval (ponto facultativo)','optional');
  add(addDays(E,-47),'Carnaval','optional');
  add(addDays(E,-2),'Sexta-feira Santa','holiday');
  add(E,'Páscoa','commem');
  add(`${y}-04-21`,'Tiradentes','holiday');
  add(`${y}-05-01`,'Dia do Trabalho','holiday');
  add(addDays(E,60),'Corpus Christi (ponto facultativo)','optional');
  add(`${y}-03-08`,'Dia Internacional da Mulher','commem');
  add(nthWd(y,5,0,2),'Dia das Mães','commem');
  add(`${y}-06-12`,'Dia dos Namorados','commem');
  add(nthWd(y,8,0,2),'Dia dos Pais','commem');
  add(`${y}-09-07`,'Independência do Brasil','holiday');
  add(`${y}-09-20`,'Dia do Gaúcho (Rio Grande do Sul)','regional');
  add(`${y}-10-12`,'Nossa Sra. Aparecida · Dia das Crianças','holiday');
  add(`${y}-11-02`,'Finados','holiday');
  add(`${y}-11-15`,'Proclamação da República','holiday');
  if(y>=2024)add(`${y}-11-20`,'Consciência Negra','holiday');
  add(addDays(nthWd(y,11,4,4),1),'Black Friday','commem');
  add(`${y}-12-24`,'Véspera de Natal','commem');
  add(`${y}-12-25`,'Natal','holiday');
  add(`${y}-12-31`,'Véspera de Ano Novo','commem');
  return HOLMEMO[y]=m;
}
function holidaysOn(d){
  const out=(holidaysFor(+d.slice(0,4))[d]||[]);
  return out.filter(h=>h.kind==='commem'?UI.showCommem:UI.showHol!==false);
}
function tasksOn(d){return UI.showTasks?S.tasks.filter(t=>isOpen(t)&&!t.eventId&&(t.date===d||(!t.date&&t.due===d))):[]}
function layout(evs){
  const L=evs.filter(e=>!e.allDay).map(e=>({e,s:mins(e.start),en:Math.max(mins(e.end),mins(e.start)+20)})).sort((a,b)=>a.s-b.s||b.en-a.en);
  const groups=[];let cur=null,end=-1;
  for(const x of L){if(!cur||x.s>=end){cur=[];groups.push(cur);end=-1}cur.push(x);end=Math.max(end,x.en)}
  for(const g of groups){const cols=[];for(const x of g){let i=cols.findIndex(c=>c<=x.s);if(i<0){i=cols.length;cols.push(0)}cols[i]=x.en;x.col=i}g.forEach(x=>x.n=cols.length)}
  return L;
}
function evBlock(x,hh){
  const e=x.e,top=x.s/60*hh,h=Math.max(20,(x.en-x.s)/60*hh-1),w=100/x.n,short=h<34;
  const dn=evDone(e);
  return `<div class="ev ${dn?'dn':''}" style="--c:${esc(e.color)};top:${top}px;height:${h}px;left:calc(${x.col*w}% + 2px);width:calc(${w}% - 4px)" data-ev="${e.key}" data-ctx="event" tabindex="0" role="button" aria-label="${esc(e.title)} ${esc(e.start)} até ${esc(e.end)}"><b>${esc(e.title)}</b>${short?'':`<span class="t2 tnum">${esc(e.start)}–${esc(e.end)}${e.location?' · '+esc(e.location):''}</span>`}${h>66&&e.desc?`<span class="t2">${esc(e.desc)}</span>`:''}<span class="rz" data-rz="1"></span></div>`;
}
function timeGrid(days,single){
  const hh=hourH(),t0=today(),nm=nowMin();
  const dnames=days.map(d=>{const dt=parse(d);return `<div class="wk-dh ${d===t0?'today':''}" data-act="goday" data-date="${d}"><small>${WD3[dt.getDay()]}</small><b>${dt.getDate()}</b></div>`}).join('');
  const all=days.map(d=>{const ev=eventsOn(d).filter(e=>e.allDay),ms=milestonesOn(d),tk=[];return `<div class="c" data-dropday="${d}">${ev.map(e=>`<div class="ad" style="--c:${esc(e.color)}" data-ev="${e.key}" data-ctx="event" role="button" tabindex="0">${esc(e.title)}</div>`).join('')}${holidaysOn(d).map(h=>`<div class="ad hol" style="--c:${esc(h.color)}" title="${esc(h.title)}">${esc(h.title)}</div>`).join('')}${ms.map(m=>`<div class="ad ms" style="--c:${esc(m.color)}" title="${esc(m.kind)}">${esc(m.title)}</div>`).join('')}</div>`}).join('');
  const hours=Array.from({length:24},(_,h)=>h?`<span style="top:${h*hh}px">${pad(h)}:00</span>`:'').join('');
  const cols=days.map(d=>{
    const L=layout(eventsOn(d));
    const taskPills=tasksOn(d).filter(t=>!t.start);
    return `<div class="col ${d===t0?'today':''}" data-col="${d}" style="--hh:${hh}px;height:${24*hh}px">${L.map(x=>evBlock(x,hh)).join('')}${d===t0?`<div class="nowl" style="top:${nm/60*hh}px"></div>`:''}</div>`}).join('');
  return `<div class="cal-main"><div class="wk-head"><div class="wk-gut"></div>${dnames}</div><div class="wk-all"><div class="wk-gut" style="display:grid;place-items:center;font-size:10px;color:var(--muted)">dia inteiro</div>${all}</div>
  <div class="wk-scroll"><div class="wk-body" style="height:${24*hh}px"><div class="gut">${hours}</div>${cols}</div></div></div>`;
}
function dayTasksSide(d){
  const L=S.tasks.filter(t=>isOpen(t)&&!t.start&&(t.date===d||t.due===d||(!t.date&&t.priority>=3))).slice(0,12);
  const un=S.tasks.filter(t=>isOpen(t)&&!t.start&&!L.includes(t)).sort((a,b)=>b.priority-a.priority).slice(0,10);
  const row=t=>`<div class="trow" draggable="true" data-dragtask="${t.id}" style="padding:7px 4px;cursor:grab"><span class="dot" style="--c:${taskColor(t)};margin-top:5px"></span><div class="tmain" data-act="edit-task" data-id="${t.id}"><div class="ttl sm">${esc(t.title)}</div><div class="xs muted">${t.est?fmtDur(t.est):'Sem estimativa'}</div></div></div>`;
  return `<div class="cal-side"><div class="lbl" style="margin:4px 4px 6px">Tarefas para agendar</div><div class="xs muted" style="margin:0 4px 8px">Arraste uma tarefa para a grade para criar um bloco de horário.</div>${L.map(row).join('')||'<div class="muted xs" style="padding:4px">Nothing for this day.</div>'}${un.length?`<div class="lbl" style="margin:16px 4px 6px">Outras tarefas abertas</div>${un.map(row).join('')}`:''}</div>`;
}
function viewCalendar(){
  const v=UI.cal.view,cur=UI.cal.cursor;
  let title='',body='';
  if(v==='day'){title=dLong(cur);body=timeGrid([cur],true)+(UI.panel?dayTasksSide(cur):'')}
  else if(v==='week'){const ws=wkStart(cur),we=addDays(ws,6);title=parse(ws).getMonth()===parse(we).getMonth()?`${fmtD(ws,{month:'long'})} ${parse(ws).getDate()}–${parse(we).getDate()}`:`${dShort(ws)} – ${dShort(we)}`;body=timeGrid(Array.from({length:7},(_,i)=>addDays(ws,i)))+(UI.panel?dayTasksSide(cur):'')}
  else if(v==='month'){title=dMon(cur);body=`<div class="cal-main mcw">${monthGrid(monthStart(cur),{})}</div>`}
  else{title=String(parse(cur).getFullYear());body=`<div class="cal-main mcw" style="padding:6px 24px 100px">${yearGrid(parse(cur).getFullYear())}</div>`}
  const [ttl]=[title];
  const filt=`<button class="btn ${UI.hideArea.length?'pri':''}" data-act="cal-filter">${ic('layers')}Calendários</button>`;
  return `<div class="cal"><div class="cal-h"><h1 class="h1">${esc(ttl)}</h1><div class="cal-ctl">
    <div class="seg">${['day','week','month','year'].map(k=>`<button class="${v===k?'on':''}" data-act="cal-view" data-id="${k}">${({day:'Dia',week:'Semana',month:'Mês',year:'Ano'})[k]}</button>`).join('')}</div>
    <div style="display:flex;gap:4px"><button class="btn" data-act="cal-nav" data-d="-1" aria-label="Anterior">${ic('cl')}</button><button class="btn" data-act="cal-today">Hoje</button><button class="btn" data-act="cal-nav" data-d="1" aria-label="Próximo">${ic('cr')}</button></div>
    <button class="btn" data-act="cal-date" aria-label="Escolha uma data">${ic('calendar')}</button><button class="btn" data-act="search" aria-label="Buscar">${ic('search')}</button>${filt}
    ${v==='day'||v==='week'?`<button class="btn ${UI.panel?'on':''}" data-act="cal-panel" aria-label="Painel de tarefas">${ic('list')}</button>`:''}<button class="btn pri" data-act="new-event" data-date="${cur}">${ic('plus')}Evento</button></div></div>
    <div class="cal-body">${body}</div></div>`;
}
function monthGrid(m0,o){
  o=o||{};const first=m0,ws=wkStart(first),t0=today(),f=o.filter;
  const days=Array.from({length:42},(_,i)=>addDays(ws,i));if(days[35].slice(0,7)!==first.slice(0,7)&&days[28].slice(0,7)!==first.slice(0,7))days.length=35;else if(days[35].slice(0,7)!==first.slice(0,7))days.length=35;
  const hd=orderedDays().map(d=>`<div class="dn">${WD3[d]}</div>`).join('');
  const cells=days.map(d=>{
    let evs=eventsOn(d);if(f)evs=evs.filter(f);const ms=f?[]:milestonesOn(d),tk=f?[]:tasksOn(d),hl=f?[]:holidaysOn(d);
    const items=[...hl.map(h=>`<div class="mev hol" style="--c:${esc(h.color)}" title="${esc(h.title)}">${esc(h.title)}</div>`),...evs.map(e=>`<div class="mev" style="--c:${esc(e.color)}" draggable="true" data-ev="${e.key}" data-ctx="event" role="button" tabindex="0">${e.allDay?'':esc(e.start)+' '}${esc(e.title)}</div>`),...ms.map(m=>`<div class="mev ms" style="--c:${esc(m.color)}" title="${esc(m.kind)}">◆ ${esc(m.title)}</div>`)];
    const shown=items.slice(0,o.compact?2:3),more=items.length-shown.length;
    return `<div class="mc ${d.slice(0,7)!==first.slice(0,7)?'out':''} ${d===t0?'today':''} ${hl.some(h=>h.kind!=='commem')?'hd':''}" data-mcell="${d}" data-act="mc-click" data-date="${d}"><div class="n tnum">${parse(d).getDate()}</div><button class="add" data-act="new-event" data-date="${d}" aria-label="Adicionar evento">${ic('plus')}</button>${shown.join('')}${more>0?`<div class="mind">+${more} mais</div>`:''}${tk.length?`<div class="mind">${ic('check')} ${tk.length} tarefa${tk.length>1?'s':''}</div>`:''}</div>`}).join('');
  const nav=o.pid?`<div style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px"><b style="font:600 16px var(--sans)">${esc(dMon(first))}</b><span><button class="btn sm" data-act="pcal" data-id="${o.pid}" data-d="-1" aria-label="Anterior">${ic('cl')}</button> <button class="btn sm" data-act="pcal" data-id="${o.pid}" data-d="1" aria-label="Próximo">${ic('cr')}</button></span></div>`:'';
  return `${nav}<div class="mg ${o.compact?'compact':''}" style="${o.pid?'':'flex:none'}">${hd}${cells}</div>`;
}
function miniMonth(y,m,markers){
  const first=`${y}-${pad(m+1)}-01`,ws=wkStart(first),t0=today();
  const hd=orderedDays().map(d=>`<i>${WD[d][0]}</i>`).join('');
  const cells=Array.from({length:42},(_,i)=>addDays(ws,i)).map(d=>{
    if(d.slice(0,7)!==first.slice(0,7))return '<s></s>';
    const mk=markers(d);return `<s class="${d===t0?'t':''} ${mk.h?'h':''} ${mk.m?'m':''}" data-act="goday-d" data-date="${d}">${parse(d).getDate()}</s>`}).join('');
  return `<div class="yd">${hd}${cells}</div>`;
}
const yMarks=d=>({h:eventsOn(d).length>0||S.tasks.some(t=>t.due===d&&isOpen(t)),m:milestonesOn(d).length>0});
function yearGrid(y){
  return `<div class="ygrid">${Array.from({length:12},(_,m)=>{
    const ms=`${y}-${pad(m+1)}`,cur=today().slice(0,7)===ms;
    const goals=goalsFor('month',ms),dl=S.projects.filter(p=>(p.deadline||'').startsWith(ms)&&p.status!=='completed');
    return `<div class="ymo ${cur?'cur':''}" data-act="go-month" data-date="${ms}-01"><h4>${fmtD(ms+'-01',{month:'long'})}</h4>${miniMonth(y,m,yMarks)}${(goals.length||dl.length)?`<div class="xs muted" style="margin-top:8px;display:flex;flex-direction:column;gap:2px">${goals.slice(0,2).map(g=>`<span>◎ ${esc(g.title)}</span>`).join('')}${dl.slice(0,2).map(p=>`<span>◆ ${esc(p.name)} · prazo ${parse(p.deadline).getDate()}</span>`).join('')}</div>`:''}</div>`}).join('')}</div>`;
}

/* ---- drag & resize (events on the timeline) ---- */
let drag=null;
function snapMin(m){return clamp(Math.round(m/15)*15,0,24*60-15)}
function startEvDrag(e,el,mode){
  const key=el.dataset.ev,occ=findOcc(key);if(!occ||occ.allDay)return;
  const col=el.closest('.col');if(!col)return;
  const hh=hourH(),s=mins(occ.start),en=mins(occ.end);
  drag={el,occ,mode,hh,x0:e.clientX,y0:e.clientY,s,en,moved:false,col0:col,date:col.dataset.col,top0:parseFloat(el.style.top),ns:s,ne:en,pid:e.pointerId};
  el.setPointerCapture(e.pointerId);
}
document.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.pid)return;
  const dy=e.clientY-drag.y0,dx=e.clientX-drag.x0;
  if(!drag.moved&&Math.abs(dy)<4&&Math.abs(dx)<4)return;
  if(!drag.moved){drag.moved=true;drag.el.classList.add('drag')}
  const dm=Math.round(dy/drag.hh*60/15)*15;
  if(drag.mode==='resize'){drag.ne=clamp(drag.en+dm,drag.s+15,24*60);drag.el.style.height=Math.max(20,(drag.ne-drag.s)/60*drag.hh-1)+'px'}
  else{
    drag.ns=clamp(drag.s+dm,0,24*60-(drag.en-drag.s));drag.ne=drag.ns+(drag.en-drag.s);
    drag.el.style.top=(drag.ns/60*drag.hh)+'px';
    const under=document.elementsFromPoint(e.clientX,e.clientY).find(x=>x.classList&&x.classList.contains('col'));
    if(under&&under!==drag.col0){under.appendChild(drag.el);drag.col0=under;drag.date=under.dataset.col}
  }
},true);
document.addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.pid)return;
  const d=drag;drag=null;d.el.classList.remove('drag');
  if(!d.moved)return;
  suppressClick=performance.now();
  if(d.mode==='resize'){const o=d.occ;moveOcc(o,o.date,hhmm(d.s),hhmm(d.ne));toast('Duração '+fmtDur(d.ne-d.s))}
  else{moveOcc(d.occ,d.date,hhmm(d.ns),hhmm(d.ne));toast(`Movido para ${relD(d.date)} às ${hhmm(d.ns)}`)}
},true);
let suppressClick=0;
const setSuppressClick=v=>{suppressClick=v};

/* ---- drop of tasks / events (HTML5 DnD) ---- */
let dragTask=null,dragEvKey=null;
document.addEventListener('dragstart',e=>{
  const tr=e.target.closest&&e.target.closest('[data-dragtask]');
  if(tr){dragTask=tr.dataset.dragtask;e.dataTransfer.setData('text/plain','task');e.dataTransfer.effectAllowed='move';tr.classList.add('dragging');return}
  const me=e.target.closest&&e.target.closest('.mev[data-ev]');
  if(me){dragEvKey=me.dataset.ev;e.dataTransfer.setData('text/plain','event');e.dataTransfer.effectAllowed='move';return}
  const ar=e.target.closest&&e.target.closest('[data-area]');
  if(ar){dragArea=ar.dataset.area;e.dataTransfer.setData('text/plain','area');e.dataTransfer.effectAllowed='move'}
});
let dragArea=null;
document.addEventListener('dragend',()=>{dragTask=dragEvKey=dragArea=null;$$('.dragging,.dropt').forEach(x=>x.classList.remove('dragging','dropt'))});
const dropTargets='[data-col],[data-mcell],[data-dropday],[data-drop-area],[data-drop-project],[data-drop-nav]';
document.addEventListener('dragover',e=>{
  const t=e.target.closest&&e.target.closest(dropTargets);
  $$('.dropt').forEach(x=>{if(x!==t)x.classList.remove('dropt')});
  if(!t)return;
  if(dragArea&&t.dataset.dropArea&&t.dataset.dropArea!==dragArea){e.preventDefault();t.classList.add('dropt');return}
  if(dragTask||dragEvKey){
    if(dragEvKey&&!(t.dataset.col||t.dataset.mcell||t.dataset.dropday))return;
    e.preventDefault();t.classList.add('dropt');
  }
});
document.addEventListener('drop',e=>{
  const t=e.target.closest&&e.target.closest(dropTargets);if(!t)return;
  e.preventDefault();$$('.dropt').forEach(x=>x.classList.remove('dropt'));
  if(dragArea&&t.dataset.dropArea){const from=S.areas.findIndex(a=>a.id===dragArea),to=S.areas.findIndex(a=>a.id===t.dataset.dropArea);if(from>=0&&to>=0&&from!==to){const [a]=S.areas.splice(from,1);S.areas.splice(to,0,a);save()}dragArea=null;return}
  if(dragTask){
    const id=dragTask,tk=taskOf(id);dragTask=null;if(!tk)return;
    if(t.dataset.col){const r=t.getBoundingClientRect();const m=snapMin((e.clientY-r.top)/hourH()*60);scheduleTask(id,t.dataset.col,m)}
    else if(t.dataset.mcell||t.dataset.dropday)reschedule(id,t.dataset.mcell||t.dataset.dropday);
    else if(t.dataset.dropArea){tk.areaId=t.dataset.dropArea;if(tk.projectId&&(projOf(tk.projectId)||{}).areaId!==tk.areaId)tk.projectId=null;save();toast('Movido para '+areaOf(tk.areaId).name)}
    else if(t.dataset.dropProject){const p=projOf(t.dataset.dropProject);tk.projectId=p.id;tk.areaId=p.areaId||tk.areaId;save();toast('Adicionado a '+p.name)}
    else if(t.dataset.dropNav==='today')reschedule(id,today());
    else if(t.dataset.dropNav==='inbox'){tk.status='inbox';tk.date='';tk.start='';tk.end='';taskBlock(tk);save();toast('Movido para a Entrada')}
    return;
  }
  if(dragEvKey){
    const occ=findOcc(dragEvKey);dragEvKey=null;if(!occ)return;
    const nd=t.dataset.mcell||t.dataset.dropday||t.dataset.col;
    if(t.dataset.col&&!occ.allDay){const r=t.getBoundingClientRect();const m=snapMin((e.clientY-r.top)/hourH()*60);moveOcc(occ,nd,hhmm(m),hhmm(m+dur(occ)))}
    else{const ev=evOf(occ.master||occ.id);if(occ.isOcc){ev.ex=ev.ex||{};ev.ex[occ.occ]=Object.assign({},ev.ex[occ.occ]||{},{date:nd})}else{ev.date=nd;syncFromEvent(ev)}save()}
    toast('Movido para '+relD(nd));
  }
});

export { setSuppressClick, hourH, isMs, milestonesOn, easterOf, nthWd, HOL_C, HOLMEMO, holidaysFor, holidaysOn, tasksOn, layout, evBlock, timeGrid, dayTasksSide, viewCalendar, monthGrid, miniMonth, yMarks, yearGrid, drag, snapMin, startEvDrag, suppressClick, dragTask, dragEvKey, dragArea, dropTargets };
