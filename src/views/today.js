// today
import { dLong, esc, mins, nowMin, today } from '../core/utils.js';
import { eventsOn } from '../data/recurrence.js';
import { chipArea, chipProj, empty, greet, head, overdue, plusBtn, ringH, todayTasks } from '../app/shell.js';
import { S } from '../data/store.js';
import { areaOf, isOpen, projOf, taskOf } from '../data/lookups.js';
import { holidaysOn } from './calendar.js';
import { ic } from '../core/icons.js';
import { taskRow } from './task-row.js';
import { PALETTE } from '../core/constants.js';
import { evDone } from '../data/relations.js';

function viewToday(){
  const t=today(),evs=eventsOn(t),tasks=todayTasks(t),done=tasks.filter(x=>x.status==='done').length,od=S.tasks.filter(overdue).filter(x=>!tasks.includes(x));
  const upcoming=evs.filter(e=>!e.allDay&&mins(e.end)>nowMin()).length,frac=tasks.length?done/tasks.length:0;
  const pr=(S.priorities[t]||[]).map(taskOf).filter(Boolean);
  const cands=S.tasks.filter(x=>isOpen(x)&&!pr.includes(x)&&(x.date===t||x.due===t||tasks.includes(x)||x.priority>=3));
  const hl0=holidaysOn(t).map(h=>h.title).join(' · ');const sub=`${esc(dLong(t))}${hl0?' · '+esc(hl0):''} · ${upcoming?`${upcoming} evento${upcoming>1?'s':''} pela frente`:'nenhum outro evento hoje'}, ${tasks.length-done} tarefa${tasks.length-done===1?'':'s'} pendente${tasks.length-done===1?'':'s'}`;
  return `<div class="page">${head(S.settings.name?`${greet()}, <em>${esc(S.settings.name)}</em>.`:`${greet()}<em>.</em>`,sub,`<button class="btn" data-act="focus-go">${ic('focus')}Foco</button><button class="btn pri" data-act="quick">${ic('plus')}Adicionar</button>`)}
  <div class="stats"><div class="stat"><span class="lbl">Tarefas de hoje</span><b class="tnum">${tasks.length}</b></div><div class="stat"><span class="lbl">Concluídas</span><b class="tnum">${done}</b></div><div class="stat"><span class="lbl">Próximos eventos</span><b class="tnum">${upcoming}</b></div><div class="stat" style="display:flex;align-items:center;justify-content:space-between"><div><span class="lbl">Progresso do dia</span><b class="tnum">${Math.round(frac*100)}%</b></div>${ringH(frac,'',null,46)}</div></div>
  <div class="grid2"><div class="stack">
    <div class="card"><div class="ch"><span class="lbl">Linha do tempo de hoje</span>${plusBtn('new-event','Evento','data-date="'+t+'"').replace('class="btn"','class="btn sm"')}</div>${timelineHTML(evs)}</div>
    <div class="card"><div class="ch"><span class="lbl">Capturar</span></div><div class="addrow" style="padding:0">${ic('inbox')}<input id="cap-in" data-capture="task" placeholder="Anote uma ideia e aperte Enter…" aria-label="Capturar na Entrada"></div></div>
   </div><div class="stack">
    <div class="card"><div class="ch"><span class="lbl">Prioridades de hoje</span><span class="xs muted">${pr.length}/3</span></div>
      ${pr.map(x=>taskRow(x,{noDate:true})).join('')}
      ${pr.length<3?`<select class="in" data-pick-prio style="margin-top:8px"><option value="">Escolha uma prioridade…</option>${cands.map(x=>`<option value="${x.id}">${esc(x.title)}</option>`).join('')}</select>`:''}
      ${!pr.length&&!cands.length?empty('Escolha o que mais importa','Escolha até três tarefas para hoje.'):''}</div>
    <div class="card"><div class="ch"><span class="lbl">Tarefas de hoje</span>${plusBtn('new-task','Tarefa','data-date="'+t+'"').replace('class="btn"','class="btn sm"')}</div>
      <div class="tl">${tasks.map(x=>taskRow(x,{noDate:true})).join('')||empty('Um dia livre','Nenhuma tarefa para hoje.')}</div></div>
    ${od.length?`<div class="card"><div class="ch"><span class="lbl">Atrasadas</span><span class="chip warn">${od.length}</span></div><div class="tl">${od.slice(0,6).map(x=>taskRow(x)).join('')}</div></div>`:''}
  </div></div></div>`;
}
function timelineHTML(evs){
  if(!evs.length)return empty('Nada agendado','Adicione um evento ou arraste uma tarefa para o calendário.');
  const nm=nowMin();
  return `<div class="tline">${evs.map(e=>{
    const c=e.color||PALETTE[0],past=!e.allDay&&mins(e.end)<=nm,now=!e.allDay&&mins(e.start)<=nm&&mins(e.end)>nm;
    const p=projOf(e.projectId),a=areaOf(e.areaId);
    return `<div class="te ${past?'past':''} ${now?'now':''}" data-act="open-event" data-key="${e.key}" data-ctx="event"><div class="tm tnum">${e.allDay?'Dia inteiro':esc(e.start)}</div><div class="bx" style="--c:${esc(c)}"><b>${esc(e.title)}</b> ${evDone(e)?ic('check'):''}<div class="xs muted tnum">${e.allDay?'':esc(e.start)+'–'+esc(e.end)}${e.location?' · '+esc(e.location):''}${e.isOcc?' · '+ic('repeat'):''}</div>${e.desc?`<div class="sm" style="margin-top:2px">${esc(e.desc)}</div>`:''}<div style="margin-top:5px;display:flex;gap:5px;flex-wrap:wrap">${p?chipProj(p):chipArea(a)}</div></div></div>`}).join('')}</div>`;
}

export { viewToday, timelineHTML };
