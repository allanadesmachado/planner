// area page
import { areaOf, byDate, isOpen } from '../data/lookups.js';
import { empty, head, plusBtn, ringH, route } from '../app/shell.js';
import { S } from '../data/store.js';
import { addDays, dShort, esc, today } from '../core/utils.js';
import { eventsOn } from '../data/recurrence.js';
import { ic } from '../core/icons.js';
import { goalCard, projCard } from './projects.js';
import { taskRow } from './task-row.js';

function viewArea(){
  const a=areaOf(route.id);if(!a)return `<div class="page">${head('Não encontrado.','Esta área não existe mais.','')}</div>`;
  const projs=S.projects.filter(p=>p.areaId===a.id),act=projs.filter(p=>p.status!=='completed');
  const ts=S.tasks.filter(t=>t.areaId===a.id&&isOpen(t)).sort((x,y)=>byDate(x.date||x.due,y.date||y.due));
  const goals=S.goals.filter(g=>g.areaId===a.id),notes=S.notes.filter(n=>n.areaId===a.id);
  const t0=today(),evs=[];for(let i=0;i<30;i++)eventsOn(addDays(t0,i)).filter(e=>e.areaId===a.id).forEach(e=>evs.push(e));
  const all=S.tasks.filter(t=>t.areaId===a.id&&t.status!=='archived'),dn=all.filter(t=>t.status==='done').length,frac=all.length?dn/all.length:0;
  return `<div class="page">${head(`<span style="color:color-mix(in srgb,${a.color} 70%,var(--fg))">${esc(a.name)}</span>.`,esc(a.desc||''),`<button class="btn" data-act="edit-area" data-id="${a.id}">${ic('palette')}Personalizar</button><button class="btn pri" data-act="new-project" data-id="${a.id}">${ic('plus')}Projeto</button>`)}
  <div class="stats"><div class="stat"><span class="lbl">Projetos ativos</span><b>${act.length}</b></div><div class="stat"><span class="lbl">Tarefas abertas</span><b>${ts.length}</b></div><div class="stat"><span class="lbl">Eventos, 30 dias</span><b>${evs.length}</b></div><div class="stat" style="display:flex;align-items:center;justify-content:space-between"><div><span class="lbl">Progresso</span><b>${Math.round(frac*100)}%</b></div>${ringH(frac,'',a.color,46)}</div></div>
  <div class="grid2"><div class="stack">
   <div class="card"><div class="ch"><span class="lbl">Projetos ativos</span></div><div class="grid3" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr))">${act.map(projCard).join('')||empty('Nenhum projeto ainda','Projetos agrupam as tarefas de um objetivo maior.',plusBtn('new-project','Novo projeto','data-id="'+a.id+'"'))}</div></div>
   <div class="card"><div class="ch"><span class="lbl">Próximas tarefas</span>${plusBtn('new-task','Tarefa','data-area="'+a.id+'"').replace('class="btn"','class="btn sm"')}</div><div class="tl">${ts.slice(0,8).map(t=>taskRow(t)).join('')||empty('Nada em aberto','Nenhuma tarefa aberta nesta área.')}</div></div>
   <div class="card"><div class="ch"><span class="lbl">Notas</span>${plusBtn('new-note','Nota','data-area="'+a.id+'"').replace('class="btn"','class="btn sm"')}</div>${notes.map(n=>`<div class="nrow" data-act="open-note" data-id="${n.id}"><b>${esc(n.title)}</b></div>`).join('')||'<div class="muted sm">Nenhuma nota ainda.</div>'}</div>
  </div><div class="stack">
   <div class="card"><div class="ch"><span class="lbl">Calendário</span>${plusBtn('new-event','Evento','data-area="'+a.id+'"').replace('class="btn"','class="btn sm"')}</div>${evs.slice(0,6).map(e=>`<div class="te" data-act="open-event" data-key="${e.key}" style="margin-bottom:6px"><div class="tm" style="width:62px">${esc(dShort(e.date))}</div><div class="bx" style="--c:${esc(e.color)}"><b>${esc(e.title)}</b><div class="xs muted tnum">${e.allDay?'Dia inteiro':esc(e.start)+'–'+esc(e.end)}</div></div></div>`).join('')||empty('Nenhum evento','Os eventos desta área aparecem aqui.')}</div>
   <div class="card"><div class="ch"><span class="lbl">Metas</span>${plusBtn('new-goal','Meta','data-area="'+a.id+'"').replace('class="btn"','class="btn sm"')}</div><div class="stack" style="gap:10px">${goals.map(g=>goalCard(g)).join('')||'<div class="muted sm">Nenhuma meta ainda.</div>'}</div></div>
  </div></div></div>`;
}

export { viewArea };
