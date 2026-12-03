// events
import { closePop, menu, popEl, stack, toast } from '../ui/overlays.js';
import { hourH, setSuppressClick, snapMin, startEvDrag, suppressClick } from '../views/calendar.js';
import { findOcc } from '../data/recurrence.js';
import { ctxDefaults, deleteEventUI, dupEvent, openEvent, openQuick } from '../ui/sheets.js';
import { ACT } from './actions.js';
import { $, hhmm, today, uid } from '../core/utils.js';
import { applyTheme, go, render, route } from './shell.js';
import { openSearch } from '../ui/search.js';
import { capture, taskMenu } from '../views/task-row.js';
import { evOf, goalOf, noteOf, projOf, taskOf } from '../data/lookups.js';
import { S, UI, saveUI } from '../data/store.js';
import { save } from '../data/sync.js';
import { taskBlock } from '../data/relations.js';
import { goalProg } from '../data/progress.js';
import { weekData } from '../views/planning.js';

let ctxEl=null;
document.addEventListener('click',e=>{
  if(popEl&&!e.target.closest('.pop')&&!e.target.closest('[data-act="cal-filter"],[data-act="cal-date"]')){closePop()}
  if(performance.now()-suppressClick<350){setSuppressClick(0);return}
  const t=e.target;
  const evEl=t.closest('[data-ev]');
  if(evEl&&!t.closest('[data-act]')){const o=findOcc(evEl.dataset.ev);if(o){e.stopPropagation();openEvent(o)}return}
  const a=t.closest('[data-act]');
  if(a){const f=ACT[a.dataset.act];if(f){if(a.dataset.act!=='noop')f(a,e);else{}}}
});
/* clicking a column empty slot creates an event */
document.addEventListener('click',e=>{
  const col=e.target.closest('.col');if(!col||e.target.closest('.ev'))return;
  if(performance.now()-suppressClick<350)return;
  const r=col.getBoundingClientRect(),m=snapMin(Math.floor((e.clientY-r.top)/hourH()*60/30)*30);
  openEvent(null,{date:col.dataset.col,start:hhmm(m),end:hhmm(m+60),areaId:ctxDefaults().areaId||'',projectId:ctxDefaults().projectId||''});
});
document.addEventListener('pointerdown',e=>{
  const ev=e.target.closest('.ev');if(!ev||e.button>0)return;
  startEvDrag(e,ev,e.target.closest('[data-rz]')?'resize':'move');
});
document.addEventListener('keydown',e=>{
  if(e.target.matches&&e.target.matches('.ev,.mev,.ad')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();const o=findOcc(e.target.dataset.ev);if(o)openEvent(o);return}
  const tag=(e.target.tagName||'').toLowerCase(),typing=['input','textarea','select'].includes(tag)||e.target.isContentEditable;
  if(e.key==='Escape'){if(popEl){closePop();return}const top=stack[stack.length-1];if(top){top.close();return}if(route.name==='focus')go('today');return}
  if(typing||e.metaKey||e.ctrlKey||e.altKey||stack.length)return;
  const k=e.key.toLowerCase();
  if(k==='n'){e.preventDefault();openQuick('task')}
  else if(k==='/'||k==='k'){e.preventDefault();openSearch()}
  else if(k==='t'){go('today')}
  else if(k==='c'){go('calendar')}
  else if(k==='f'){go('focus')}
});
/* capture inputs */
document.addEventListener('keydown',e=>{
  const t=e.target;
  if(e.key==='Enter'&&t.dataset&&t.dataset.capture){
    e.preventDefault();const kind=t.dataset.capture==='inbox'?($('#cap-kind')||{}).value:'task';
    if(capture(t.value,kind||'task')){setTimeout(()=>{const n=$('#cap-in');if(n)n.focus()},30)}
  }
  if(e.key==='Enter'&&t.dataset&&t.dataset.addtask){
    e.preventDefault();const v=t.value.trim();if(!v)return;
    const proj=t.dataset.proj?projOf(t.dataset.proj):null,d=ctxDefaults();
    const view=route.name==='tasks'?route.view:'';
    S.tasks.push({id:uid(),title:v,desc:'',status:'todo',priority:0,due:'',date:view==='today'?today():'',start:'',end:'',areaId:proj?proj.areaId:(d.areaId||null),projectId:proj?proj.id:null,goalIds:[],tags:[],subtasks:[],notes:'',est:0,rec:null,created:today(),completed:'',eventId:null,reminder:null});
    save();toast(proj?`Adicionado a ${proj.name}`:'Tarefa criada');setTimeout(()=>{const n=$('[data-addtask]');if(n)n.focus()},30);
  }
  if(e.key==='Enter'&&t.matches&&t.matches('[data-note="title"]')){e.preventDefault();t.blur()}
});
/* inline field edits */
let noteTimer=null;
document.addEventListener('change',e=>{
  const t=e.target,d=t.dataset||{};
  if(d.hide!=null){const k=d.hide,i=UI.hideArea.indexOf(k);if(t.checked&&i>=0)UI.hideArea.splice(i,1);if(!t.checked&&i<0)UI.hideArea.push(k);saveUI();render();return}
  if(t.hasAttribute&&t.hasAttribute('data-showhol')){UI.showHol=t.checked;saveUI();render();return}
  if(t.hasAttribute&&t.hasAttribute('data-showcom')){UI.showCommem=t.checked;saveUI();render();return}
  if(t.hasAttribute&&t.hasAttribute('data-showtasks')){UI.showTasks=t.checked;saveUI();render();return}
  if(d.uif){UI[d.uif]=t.value;saveUI();render();return}
  if(d.tf){const x=taskOf(d.id);if(!x)return;let v=t.value;
    if(d.tf==='priority')v=+v;
    x[d.tf]=v||(d.tf==='areaId'||d.tf==='projectId'?null:'');
    if(d.tf==='projectId'&&x.projectId){const p=projOf(x.projectId);if(p&&p.areaId)x.areaId=p.areaId}
    if(d.tf==='areaId'&&x.projectId&&(projOf(x.projectId)||{}).areaId!==x.areaId)x.projectId=null;
    if(d.tf==='date'&&x.date&&x.status==='inbox'){}
    taskBlock(x);save();return}
  if(t.hasAttribute&&t.hasAttribute('data-pick-prio')||d.pickPrio!==undefined){
    if(!t.value)return;const k=d.pickPrio||today(),arr=S.priorities[k]=S.priorities[k]||[];if(arr.length<3&&!arr.includes(t.value))arr.push(t.value);save();return}
  if(d.set){
    if(d.set==='weekStart')S.settings.weekStart=+t.value;else S.settings[d.set]=t.value;
    save(d.set!=='name');if(d.set==='name'||d.set==='accent'){applyTheme()}
    if(d.set==='accent'||d.set==='weekStart'||d.set==='name')render();return}
});
document.addEventListener('input',e=>{
  const t=e.target,d=t.dataset||{};
  if(d.goalRange){const g=goalOf(d.goalRange);g.value=+t.value;const card=t.closest('.gcard');if(card){const pr=goalProg(g);const ring=$('.ring',card);ring.style.setProperty('--p',pr.frac*100);ring.dataset.l=Math.round(pr.frac*100)+'';$('.bar i',card).style.width=pr.frac*100+'%'}clearTimeout(noteTimer);noteTimer=setTimeout(()=>save(false),400);return}
  if(d.nq!==undefined){UI.nq=t.value;const pos=t.selectionStart;render();const n=$('[data-nq]');if(n){n.focus();n.setSelectionRange(pos,pos)}return}
  if(d.note){const n=noteOf(d.id);if(!n)return;n[d.note]=t.value;n.updated=today();clearTimeout(noteTimer);noteTimer=setTimeout(()=>save(false),500);return}
  if(d.pnote){
    const k=d.key;
    if(d.pnote==='daily'){S.weekly['d'+k]=S.weekly['d'+k]||{};S.weekly['d'+k].note=t.value}
    else if(d.pnote==='weekly'){weekData(k)[d.field]=t.value}
    else if(d.pnote==='weekly-prio'){weekData(k).priorities[+d.i]=t.value}
    else if(d.pnote==='weekly-refl'){weekData(k).refl[d.field]=t.value}
    else if(d.pnote==='monthly'){S.monthly[k]=S.monthly[k]||{focus:'',notes:''};S.monthly[k][d.field]=t.value}
    else if(d.pnote==='yearly-q'){S.yearly[k]=S.yearly[k]||{q:['','','','']};S.yearly[k].q[+d.i]=t.value}
    clearTimeout(noteTimer);noteTimer=setTimeout(()=>save(false),500);return}
  if(d.set==='name'){S.settings.name=t.value;clearTimeout(noteTimer);noteTimer=setTimeout(()=>{save(false);const l=$('.sb-bot .nav:last-of-type .t');if(l)l.textContent=S.settings.name||'Perfil'},400)}
});
/* inline title edit: double click */
document.addEventListener('dblclick',e=>{
  const t=e.target.closest('[data-title-edit]');if(!t)return;
  e.preventDefault();e.stopPropagation();
  const task=taskOf(t.dataset.titleEdit);if(!task)return;
  const inp=document.createElement('input');inp.className='in';inp.value=task.title;inp.style.height='28px';
  t.replaceWith(inp);inp.focus();inp.select();
  let done=false;const fin=ok=>{if(done)return;done=true;if(ok&&inp.value.trim()){task.title=inp.value.trim();const ev=task.eventId&&evOf(task.eventId);if(ev&&ev.fromTask)ev.title=task.title;save()}else render()};
  inp.onkeydown=ev=>{if(ev.key==='Enter')fin(true);if(ev.key==='Escape'){ev.stopPropagation();fin(false)}};inp.onblur=()=>fin(true);
},true);
/* context menu */
document.addEventListener('contextmenu',e=>{
  const c=e.target.closest('[data-ctx]');if(!c)return;e.preventDefault();
  const pt={x:e.clientX,y:e.clientY};
  if(c.dataset.ctx==='task')taskMenuAt(c.dataset.id,pt);
  else{const key=(c.dataset.ev||c.dataset.key);const o=findOcc(key);if(!o)return;
    menu(pt,[{l:'Abrir',i:'note',fn:()=>openEvent(o)},{l:'Duplicar',i:'copy',fn:()=>dupEvent(o.master||o.id)},{sep:1},{l:'Excluir',i:'trash',dng:1,fn:()=>deleteEventUI(o)}])}
});
function taskMenuAt(id,pt){taskMenu(id,pt)}

export { ctxEl, noteTimer, taskMenuAt };
