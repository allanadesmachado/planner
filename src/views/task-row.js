// task row
import { areaOf, projOf, taskColor, taskOf } from '../data/lookups.js';
import { chipArea, chipProj, go } from '../app/shell.js';
import { addDays, esc, hhmm, mins, relD, today, uid, wkStart } from '../core/utils.js';
import { PRI } from '../core/constants.js';
import { ic } from '../core/icons.js';
import { recLabel } from '../data/recurrence.js';
import { S, UI, saveUI } from '../data/store.js';
import { dupTask, nextHalf, openTask } from '../ui/sheets.js';
import { startFocus } from './focus.js';
import { save } from '../data/sync.js';
import { datePop, menu, snapshot, toast, undoable } from '../ui/overlays.js';
import { delTask, taskBlock } from '../data/relations.js';

function taskRow(t,o){
  o=o||{};const done=t.status==='done',col=taskColor(t),p=projOf(t.projectId),a=areaOf(t.areaId);
  const m=[];
  if(p&&!o.noProj)m.push(chipProj(p));else if(a&&!o.noProj)m.push(chipArea(a));
  if(t.date&&!o.noDate)m.push(`<span>${relD(t.date)}${t.start?` · ${t.start}${t.end?'–'+t.end:''}`:''}</span>`);
  if(t.due)m.push(`<span class="${!done&&t.due<today()?'chip warn':''}">Vence ${relD(t.due)}</span>`);
  if(t.priority)m.push(`<span class="pflag pri-${t.priority}"><i></i>${PRI[t.priority]}</span>`);
  const sd=(t.subtasks||[]).filter(s=>s.done).length;if((t.subtasks||[]).length)m.push(`<span>${ic('check')}${sd}/${t.subtasks.length}</span>`);
  if(t.rec)m.push(`<span title="${esc(recLabel(t.rec))}">${ic('repeat')}</span>`);
  if(t.eventId)m.push(`<span title="Bloco no calendário">${ic('calendar')}</span>`);
  (t.tags||[]).forEach(g=>m.push(`<span>#${esc(g)}</span>`));
  const pr=(S.priorities[today()]||[]).includes(t.id);
  return `<div class="trow ${done?'done':''}" draggable="true" data-dragtask="${t.id}" data-ctx="task" data-id="${t.id}">
   <button class="ck ${done?'on':''}" style="--c:${col}" data-act="toggle-task" data-id="${t.id}" aria-label="Concluir">${ic('check')}</button>
   <div class="tmain" data-act="edit-task" data-id="${t.id}"><div class="ttl" data-title-edit="${t.id}">${esc(t.title)}</div>${m.length?`<div class="tmeta">${m.join('')}</div>`:''}</div>
   <div class="tacts"><button class="ibtn ${pr?'on':''}" data-act="prio-today" data-id="${t.id}" title="Prioridade de hoje" aria-label="Prioridade de hoje">${ic('star')}</button><button class="ibtn" data-act="task-menu" data-id="${t.id}" aria-label="Mais">${ic('more')}</button></div></div>`;
}
function taskMenu(id,anchor){
  const t=taskOf(id);if(!t)return;
  const items=[{l:'Editar',i:'note',fn:()=>openTask(t)},{l:'Focar nisto',i:'focus',fn:()=>startFocus(id)},{l:'Adicionar bloco de horário',i:'clock',fn:()=>addBlock(id)}];
  if(t.projectId)items.push({l:'Abrir projeto',i:'folder',fn:()=>go('project-'+t.projectId)});
  items.push({g:'Prioridade'});PRI.forEach((p,i)=>items.push({l:(t.priority===i?'✓ ':'')+p,fn:()=>{t.priority=i;save()}}));
  items.push({g:'Mover para'},{l:'Hoje',i:'sun',fn:()=>reschedule(id,today())},{l:'Amanhã',i:'sun',fn:()=>reschedule(id,addDays(today(),1))},{l:'Próxima semana',i:'calendar',fn:()=>reschedule(id,addDays(wkStart(addDays(today(),7)),(1-S.settings.weekStart+7)%7))},{l:'Escolha uma data…',i:'calendar',fn:()=>datePop(anchor,t.date,d=>reschedule(id,d))});
  if(t.date)items.push({l:'Remover data',i:'x',fn:()=>reschedule(id,'')});
  items.push({sep:1},{l:'Duplicar',i:'copy',fn:()=>dupTask(id)},{l:t.status==='archived'?'Desarquivar':'Arquivar',i:'inbox',fn:()=>{t.status=t.status==='archived'?'todo':'archived';taskBlock(t);save();toast(t.status==='archived'?'Tarefa arquivada':'Tarefa restaurada')}},{l:'Excluir',i:'trash',dng:1,fn:()=>{const sn=snapshot();delTask(id);save();undoable('Tarefa excluída',sn)}});
  menu(anchor,items);
}
function reschedule(id,date){
  const t=taskOf(id);if(!t)return;t.date=date;if(!date){t.start='';t.end=''}
  if(t.status==='inbox'&&date)t.status='todo';
  taskBlock(t);save();toast(date?'Movido para '+relD(date):'Data removida');
}
function addBlock(id){
  const t=taskOf(id);if(!t)return;
  if(!t.date)t.date=today();
  if(!t.start){t.start=t.date===today()?nextHalf():'09:00';t.end=hhmm(mins(t.start)+(t.est||60))}
  if(t.status==='inbox')t.status='todo';
  taskBlock(t);save();toast('Bloco de horário criado',{label:'Ver',fn:()=>{UI.cal.cursor=t.date;UI.cal.view='day';saveUI();go('calendar')}});
}
function capture(text,kind){
  text=(text||'').trim();if(!text)return false;
  if(kind==='task'||!kind){S.tasks.push({id:uid(),title:text,desc:'',status:'inbox',priority:0,due:'',date:'',start:'',end:'',areaId:null,projectId:null,goalIds:[],tags:[],subtasks:[],notes:'',est:0,rec:null,created:today(),completed:'',eventId:null,reminder:null})}
  else S.inbox.unshift({id:uid(),kind,text,created:today()});
  save();toast('Capturado na Entrada');return true;
}

export { taskRow, taskMenu, reschedule, addBlock, capture };
