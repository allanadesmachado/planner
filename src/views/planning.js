// daily · weekly · monthly · yearly
import { S, UI } from '../data/store.js';
import { WD3, addDays, dLong, dShort, dow, esc, fmtD, monthStart, pad, parse, today, wkStart } from '../core/utils.js';
import { eventsOn } from '../data/recurrence.js';
import { barH, empty, head, plusBtn, ringH, todayTasks } from '../app/shell.js';
import { byDate, goalOf, isOpen, projColor, taskOf } from '../data/lookups.js';
import { ic } from '../core/icons.js';
import { timelineHTML } from './today.js';
import { taskRow } from './task-row.js';
import { goalsFor } from '../data/progress.js';
import { goalCard } from './projects.js';
import { monthGrid, yearGrid } from './calendar.js';

function viewDaily(){
  const d=UI.dCur||today(),evs=eventsOn(d),tasks=todayTasks(d),pr=(S.priorities[d]||[]).map(taskOf).filter(Boolean);
  const done=tasks.filter(t=>t.status==='done').length;
  const nav=`<button class="btn" data-act="dnav" data-d="-1" aria-label="Previous day">${ic('cl')}</button><button class="btn" data-act="dnav" data-d="0">Today</button><button class="btn" data-act="dnav" data-d="1" aria-label="Next day">${ic('cr')}</button>`;
  return `<div class="page">${head(d===today()?'Your day.':esc(fmtD(d,{weekday:'long'}))+'.',esc(dLong(d)),nav+`<button class="btn" data-act="goday-d" data-date="${d}">${ic('calendar')}Open in calendar</button>`)}
  <div class="grid2"><div class="stack"><div class="card"><div class="ch"><span class="lbl">Schedule</span>${plusBtn('new-event','Event','data-date="'+d+'"').replace('class="btn"','class="btn sm"')}</div>${timelineHTML(evs)}</div>
  <div class="card"><div class="ch"><span class="lbl">Notes for the day</span></div><textarea class="in" data-pnote="daily" data-key="${d}" rows="4" placeholder="Anything to remember about this day…" aria-label="Day notes">${esc((S.weekly['d'+d]||{}).note||'')}</textarea></div></div>
  <div class="stack"><div class="card"><div class="ch"><span class="lbl">Priorities</span><span class="xs muted">${pr.length}/3</span></div>${pr.map(x=>taskRow(x,{noDate:true})).join('')}${pr.length<3?`<select class="in" data-pick-prio="${d}" style="margin-top:8px"><option value="">Choose a priority…</option>${S.tasks.filter(x=>isOpen(x)&&!pr.includes(x)).map(x=>`<option value="${x.id}">${esc(x.title)}</option>`).join('')}</select>`:''}</div>
  <div class="card"><div class="ch"><span class="lbl">Tasks · ${done}/${tasks.length}</span>${plusBtn('new-task','Task','data-date="'+d+'"').replace('class="btn"','class="btn sm"')}</div><div class="tl">${tasks.map(x=>taskRow(x,{noDate:true})).join('')||empty('Nothing planned','Add tasks to this day.')}</div></div></div></div></div>`;
}


/* ---- weekly ---- */
function weekData(ws){return S.weekly[ws]=S.weekly[ws]||{focus:'',priorities:['','',''],notes:'',refl:{well:'',done:'',notdone:'',carry:'',improve:''}}}
function viewWeekly(){
  const ws=UI.wCur||wkStart(today()),we=addDays(ws,6),W=S.weekly[ws]||{focus:'',priorities:['','',''],notes:'',refl:{}},t0=today();
  const days=Array.from({length:7},(_,i)=>addDays(ws,i));
  const tasks=S.tasks.filter(t=>t.status!=='archived'&&((t.date>=ws&&t.date<=we)||(!t.date&&t.due>=ws&&t.due<=we)));
  const dn=tasks.filter(t=>t.status==='done').length,frac=tasks.length?dn/tasks.length:0;
  const goals=goalsFor('week',ws),cur=t0>=ws&&t0<=we;
  const rf=(k,l)=>`<div style="margin-bottom:10px"><label class="lbl" for="rf-${k}">${l}</label><textarea id="rf-${k}" class="in" rows="2" data-pnote="weekly-refl" data-key="${ws}" data-field="${k}" style="margin-top:4px">${esc((W.refl||{})[k]||'')}</textarea></div>`;
  return `<div class="page">${head(cur?'Your week.':'Week of '+esc(dShort(ws))+'.',`${esc(dShort(ws))} – ${esc(dShort(we))} · ${dn} of ${tasks.length} tasks done`,`<button class="btn" data-act="wnav" data-d="-1" aria-label="Previous week">${ic('cl')}</button><button class="btn" data-act="wnav" data-d="0">This week</button><button class="btn" data-act="wnav" data-d="1" aria-label="Next week">${ic('cr')}</button><a class="btn pri" href="#reset">${ic('repeat')}Weekly reset</a>`)}
  <div class="grid2" style="margin-bottom:24px"><div class="card"><div class="ch"><span class="lbl">Weekly focus</span></div><input class="in" data-pnote="weekly" data-key="${ws}" data-field="focus" value="${esc(W.focus||'')}" placeholder="What is this week about?" aria-label="Weekly focus"><div class="ch" style="margin-top:16px"><span class="lbl">3 main priorities</span></div>${[0,1,2].map(i=>`<div class="cli" style="margin-bottom:6px"><span class="lbl" style="width:14px">${i+1}</span><input class="in" data-pnote="weekly-prio" data-key="${ws}" data-i="${i}" value="${esc((W.priorities||[])[i]||'')}" placeholder="Priority ${i+1}" aria-label="Priority ${i+1}"></div>`).join('')}</div>
  <div class="card"><div class="ch"><span class="lbl">Progress</span>${ringH(frac,Math.round(frac*100)+'%',null,52)}</div>${barH(frac)}<div class="xs muted" style="margin-top:8px">${dn} done, ${tasks.length-dn} to go</div><div class="ch" style="margin-top:18px"><span class="lbl">Weekly goals</span>${plusBtn('new-goal','Goal','data-scope="week" data-anchor="'+ws+'"').replace('class="btn"','class="btn sm"')}</div><div class="stack" style="gap:10px">${goals.map(g=>goalCard(g,{noPeriod:1})).join('')||'<div class="muted sm">No weekly goals yet.</div>'}</div></div></div>
  <div class="lbl" style="margin-bottom:8px">Calendar overview</div><div class="wkgrid" style="margin-bottom:24px">${days.map(d=>{const evs=eventsOn(d),tk=tasks.filter(t=>t.date===d||(!t.date&&t.due===d));return `<div class="wkd ${d===t0?'today':''}" data-dropday="${d}"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font:600 14px var(--sans)">${WD3[dow(d)]} ${parse(d).getDate()}</b><button class="ibtn" style="width:22px;height:22px" data-act="new-event" data-date="${d}" aria-label="Add event">${ic('plus')}</button></div>${evs.slice(0,4).map(e=>`<div class="mev" style="--c:${esc(e.color)}" data-ev="${e.key}" role="button" tabindex="0">${e.allDay?'':esc(e.start)+' '}${esc(e.title)}</div>`).join('')}${evs.length>4?`<div class="mind">+${evs.length-4} more</div>`:''}${tk.slice(0,3).map(t=>`<div class="mind" data-act="edit-task" data-id="${t.id}" style="cursor:pointer;${t.status==='done'?'text-decoration:line-through':''}">${ic('check')}${esc(t.title)}</div>`).join('')}</div>`}).join('')}</div>
  <div class="grid2"><div class="card"><div class="ch"><span class="lbl">Tasks this week</span>${plusBtn('new-task','Task','data-date="'+(cur?t0:ws)+'"').replace('class="btn"','class="btn sm"')}</div><div class="tl">${tasks.sort((a,b)=>byDate(a.date,b.date)).map(t=>taskRow(t)).join('')||empty('A calm week','Nothing planned yet.')}</div></div>
  <div class="stack"><div class="card"><div class="ch"><span class="lbl">Notes</span></div><textarea class="in" rows="5" data-pnote="weekly" data-key="${ws}" data-field="notes" placeholder="Loose thoughts for the week…" aria-label="Week notes">${esc(W.notes||'')}</textarea></div>
  <div class="card"><div class="ch"><span class="lbl">Weekly reflection</span><span class="xs muted">optional</span></div>${rf('well','What went well?')}${rf('done','What did I accomplish?')}${rf('notdone',"What didn't get done?")}${rf('carry','What needs to be carried over?')}${rf('improve','What should I improve next week?')}<button class="btn sm" data-act="carry-over" data-key="${ws}">${ic('repeat')}Carry open tasks to next week</button></div></div></div></div>`;
}


/* ---- monthly ---- */
function viewMonthly(){
  const m0=UI.mCur||monthStart(today()),key=m0.slice(0,7),M=S.monthly[key]||{focus:'',notes:''};
  const goals=goalsFor('month',key);
  const tasks=S.tasks.filter(t=>t.status!=='archived'&&((t.date||'').startsWith(key)||(!t.date&&(t.due||'').startsWith(key)))).sort((a,b)=>byDate(a.date||a.due,b.date||b.due));
  const dl=S.projects.filter(p=>(p.deadline||'').startsWith(key)).map(p=>({d:p.deadline,t:p.name+' deadline',c:projColor(p)}));
  const ms=S.projects.flatMap(p=>(p.milestones||[]).filter(m=>(m.date||'').startsWith(key)).map(m=>({d:m.date,t:m.title,c:projColor(p)})));
  const important=[...dl,...ms,...Array.from({length:31},(_,i)=>addDays(m0,i)).filter(d=>d.startsWith(key)).flatMap(d=>eventsOn(d).filter(e=>e.priority>=3||e.allDay).map(e=>({d,t:e.title,c:e.color})))].sort((a,b)=>a.d.localeCompare(b.d));
  return `<div class="page">${head(esc(fmtD(m0,{month:'long'}))+' <em>overview</em>.',esc(String(parse(m0).getFullYear())),`<button class="btn" data-act="mnav" data-d="-1" aria-label="Previous month">${ic('cl')}</button><button class="btn" data-act="mnav" data-d="0">This month</button><button class="btn" data-act="mnav" data-d="1" aria-label="Next month">${ic('cr')}</button>`)}
  <div class="card" style="padding:0;overflow:hidden;margin-bottom:24px">${monthGrid(m0,{})}</div>
  <div class="grid2"><div class="stack"><div class="card"><div class="ch"><span class="lbl">Monthly goals</span>${plusBtn('new-goal','Goal','data-scope="month" data-anchor="'+m0+'"').replace('class="btn"','class="btn sm"')}</div><div class="stack" style="gap:10px">${goals.map(g=>goalCard(g,{noPeriod:1})).join('')||empty('No goals for this month','Set a few targets you can measure.')}</div></div>
  <div class="card"><div class="ch"><span class="lbl">Tasks · ${tasks.length}</span>${plusBtn('new-task','Task','data-date="'+(today().startsWith(key)?today():m0)+'"').replace('class="btn"','class="btn sm"')}</div><div class="tl">${tasks.slice(0,12).map(t=>taskRow(t)).join('')||empty('No tasks this month','')}</div></div></div>
  <div class="stack"><div class="card"><div class="ch"><span class="lbl">Monthly focus</span></div><input class="in" data-pnote="monthly" data-key="${key}" data-field="focus" value="${esc(M.focus||'')}" placeholder="One theme for the month" aria-label="Monthly focus"><textarea class="in" rows="4" data-pnote="monthly" data-key="${key}" data-field="notes" placeholder="Notes" style="margin-top:8px" aria-label="Month notes">${esc(M.notes||'')}</textarea></div>
  <div class="card"><div class="ch"><span class="lbl">Important dates</span></div>${important.map(x=>`<div class="cli" style="padding:5px 0"><span class="dot" style="--c:${esc(x.c)}"></span><span style="flex:1">${esc(x.t)}</span><span class="xs muted">${esc(dShort(x.d))}</span></div>`).join('')||'<div class="muted sm">No deadlines or milestones this month.</div>'}</div></div></div></div>`;
}


/* ---- yearly ---- */
function viewYearly(){
  const y=+(UI.yCur||today().slice(0,4)),ys=String(y),Y=S.yearly[ys]||{q:['','','','']};
  const goals=goalsFor('year',ys),projs=S.projects.filter(p=>(p.start||'').slice(0,4)<=ys&&(p.deadline||ys+'-12-31').slice(0,4)>=ys);
  const mk=(p)=>{const s=(p.start||ys+'-01-01'),e=(p.deadline||ys+'-12-31');const a=s.slice(0,4)<ys?0:parse(s).getMonth(),b=e.slice(0,4)>ys?11:parse(e).getMonth();return [a,b]};
  const tree=g=>{const kids=S.goals.filter(x=>x.parentId===g.id);return `<div>${goalCard(g)}${kids.length?`<div class="tree" style="margin-top:10px">${kids.map(tree).join('')}</div>`:''}</div>`};
  return `<div class="page">${head(`<em>${y}</em>, in progress.`,'Year → quarter → month → week → task. Use as much of it as helps.',`<button class="btn" data-act="ynav" data-d="-1" aria-label="Previous year">${ic('cl')}</button><button class="btn" data-act="ynav" data-d="0">This year</button><button class="btn" data-act="ynav" data-d="1" aria-label="Next year">${ic('cr')}</button>`)}
  <div class="card" style="margin-bottom:24px">${yearGrid(y)}</div>
  <div class="card" style="margin-bottom:24px"><div class="ch"><span class="lbl">Annual goals</span>${plusBtn('new-goal','Goal','data-scope="year" data-anchor="'+ys+'-01-01"').replace('class="btn"','class="btn sm"')}</div><div class="stack" style="gap:12px">${goals.filter(g=>!g.parentId||!goalOf(g.parentId)).map(tree).join('')||empty('No annual goals yet','Start with what you want this year to look like.')}</div></div>
  <div class="grid2" style="margin-bottom:24px">${[0,1,2,3].map(q=>{const qk=`${ys}-Q${q+1}`,qg=goalsFor('quarter',qk),mons=[0,1,2].map(i=>q*3+i);return `<div class="card"><div class="ch"><span class="lbl">Q${q+1} · ${fmtD(`${ys}-${pad(q*3+1)}-01`,{month:'short'})}–${fmtD(`${ys}-${pad(q*3+3)}-01`,{month:'short'})}</span>${plusBtn('new-goal','Goal','data-scope="quarter" data-anchor="'+ys+'-'+pad(q*3+1)+'-01"').replace('class="btn"','class="btn sm"')}</div><input class="in" data-pnote="yearly-q" data-key="${ys}" data-i="${q}" value="${esc((Y.q||[])[q]||'')}" placeholder="Quarterly focus" aria-label="Quarter ${q+1} focus" style="margin-bottom:10px"><div class="stack" style="gap:8px">${qg.map(g=>goalCard(g,{noPeriod:1})).join('')}${mons.map(mi=>{const mg=goalsFor('month',`${ys}-${pad(mi+1)}`);return mg.length?`<div class="xs muted" style="margin-top:4px">${fmtD(`${ys}-${pad(mi+1)}-01`,{month:'long'})} · ${mg.map(g=>esc(g.title)).join(', ')}</div>`:''}).join('')}</div></div>`}).join('')}</div>
  <div class="card"><div class="ch"><span class="lbl">Projects through the year</span></div><div class="gantt"><span></span>${Array.from({length:12},(_,i)=>`<span class="m">${fmtD(`${ys}-${pad(i+1)}-01`,{month:'short'})}</span>`).join('')}${projs.map(p=>{const [a,b]=mk(p);return `<a href="#project-${p.id}" style="text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-right:8px">${esc(p.name)}</a><span style="grid-column:${a+2}/${b+3};display:block" class="b" title="${esc(p.name)}" style="--c:${projColor(p)}"></span>`.replace('class="b" title','class="b" style="--c:'+projColor(p)+'" title')}).join('')}</div>${projs.length?'':empty('No projects this year','')}</div></div>`;
}

export { viewDaily, weekData, viewWeekly, viewMonthly, viewYearly };
