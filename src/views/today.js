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
  const hl0=holidaysOn(t).map(h=>h.title).join(' · ');const sub=`${esc(dLong(t))}${hl0?' · '+esc(hl0):''} · ${upcoming?`${upcoming} event${upcoming>1?'s':''} still ahead`:'no more events today'}, ${tasks.length-done} task${tasks.length-done===1?'':'s'} to go`;
  return `<div class="page">${head(`${greet()}, <em>${esc(S.settings.name||'you')}</em>.`,sub,`<button class="btn" data-act="focus-go">${ic('focus')}Focus</button><button class="btn pri" data-act="quick">${ic('plus')}Quick add</button>`)}
  <div class="stats"><div class="stat"><span class="lbl">Tasks today</span><b class="tnum">${tasks.length}</b></div><div class="stat"><span class="lbl">Completed</span><b class="tnum">${done}</b></div><div class="stat"><span class="lbl">Events ahead</span><b class="tnum">${upcoming}</b></div><div class="stat" style="display:flex;align-items:center;justify-content:space-between"><div><span class="lbl">Day progress</span><b class="tnum">${Math.round(frac*100)}%</b></div>${ringH(frac,'',null,46)}</div></div>
  <div class="grid2"><div class="stack">
    <div class="card"><div class="ch"><span class="lbl">Today's timeline</span>${plusBtn('new-event','Event','data-date="'+t+'"').replace('class="btn"','class="btn sm"')}</div>${timelineHTML(evs)}</div>
    <div class="card"><div class="ch"><span class="lbl">Capture</span></div><div class="addrow" style="padding:0">${ic('inbox')}<input id="cap-in" data-capture="task" placeholder="Capture a thought and press Enter…" aria-label="Capture to inbox"></div></div>
   </div><div class="stack">
    <div class="card"><div class="ch"><span class="lbl">Today's priorities</span><span class="xs muted">${pr.length}/3</span></div>
      ${pr.map(x=>taskRow(x,{noDate:true})).join('')}
      ${pr.length<3?`<select class="in" data-pick-prio style="margin-top:8px"><option value="">Choose a priority…</option>${cands.map(x=>`<option value="${x.id}">${esc(x.title)}</option>`).join('')}</select>`:''}
      ${!pr.length&&!cands.length?empty('Choose what matters most','Pick up to three tasks for today.'):''}</div>
    <div class="card"><div class="ch"><span class="lbl">Today's tasks</span>${plusBtn('new-task','Task','data-date="'+t+'"').replace('class="btn"','class="btn sm"')}</div>
      <div class="tl">${tasks.map(x=>taskRow(x,{noDate:true})).join('')||empty('A clear day','No tasks scheduled for today.')}</div></div>
    ${od.length?`<div class="card"><div class="ch"><span class="lbl">Overdue</span><span class="chip warn">${od.length}</span></div><div class="tl">${od.slice(0,6).map(x=>taskRow(x)).join('')}</div></div>`:''}
  </div></div></div>`;
}
function timelineHTML(evs){
  if(!evs.length)return empty('Nothing scheduled','Add an event or drag a task onto the calendar.');
  const nm=nowMin();
  return `<div class="tline">${evs.map(e=>{
    const c=e.color||PALETTE[0],past=!e.allDay&&mins(e.end)<=nm,now=!e.allDay&&mins(e.start)<=nm&&mins(e.end)>nm;
    const p=projOf(e.projectId),a=areaOf(e.areaId);
    return `<div class="te ${past?'past':''} ${now?'now':''}" data-act="open-event" data-key="${e.key}" data-ctx="event"><div class="tm tnum">${e.allDay?'All day':esc(e.start)}</div><div class="bx" style="--c:${esc(c)}"><b>${esc(e.title)}</b> ${evDone(e)?ic('check'):''}<div class="xs muted tnum">${e.allDay?'':esc(e.start)+'–'+esc(e.end)}${e.location?' · '+esc(e.location):''}${e.isOcc?' · '+ic('repeat'):''}</div>${e.desc?`<div class="sm" style="margin-top:2px">${esc(e.desc)}</div>`:''}<div style="margin-top:5px;display:flex;gap:5px;flex-wrap:wrap">${p?chipProj(p):chipArea(a)}</div></div></div>`}).join('')}</div>`;
}

export { viewToday, timelineHTML };
