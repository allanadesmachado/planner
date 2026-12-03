// Life at a glance — one calm overview of every life area.
import { S } from '../data/store.js';
import { addDays, esc, today } from '../core/utils.js';
import { ic } from '../core/icons.js';
import { isOpen } from '../data/lookups.js';
import { goalProg, projProg } from '../data/progress.js';
import { eventsOn } from '../data/recurrence.js';
import { barH, head, ringH } from '../app/shell.js';

function areaStats(a) {
  const t0 = today(), in14 = addDays(t0, 14);
  const tasks = S.tasks.filter(t => t.areaId === a.id && t.status !== 'archived');
  const done = tasks.filter(t => t.status === 'done').length;
  const projects = S.projects.filter(p => p.areaId === a.id);
  const active = projects.filter(p => p.status !== 'completed');
  const goals = S.goals.filter(g => g.areaId === a.id);
  const gp = goals.length ? goals.reduce((s, g) => s + goalProg(g).frac, 0) / goals.length : null;
  const pp = active.length ? active.reduce((s, p) => s + projProg(p).frac, 0) / active.length : null;
  let events = 0;
  for (let i = 0; i < 7; i++) events += eventsOn(addDays(t0, i)).filter(e => e.areaId === a.id).length;
  const dueSoon = tasks.filter(t => isOpen(t) && t.due && t.due >= t0 && t.due <= in14).length;
  const parts = [gp, pp, tasks.length ? done / tasks.length : null].filter(x => x != null);
  const score = parts.length ? parts.reduce((s, x) => s + x, 0) / parts.length : 0;
  return { tasks: tasks.length, done, open: tasks.length - done, active: active.length, goals: goals.length, gp, pp, events, dueSoon, score };
}

function glanceCards() {
  return S.areas.map(a => {
    const s = areaStats(a);
    return `<a class="card gl-card" href="#area-${a.id}" style="--c:${esc(a.color)}">
      <div class="ch"><span class="gl-ic">${ic(a.icon || 'star')}</span>${ringH(s.score, Math.round(s.score * 100) + '%', a.color, 46)}</div>
      <div class="gl-name">${esc(a.name)}</div>
      <div class="gl-meta"><span>${s.open} tarefa${s.open === 1 ? '' : 's'} aberta${s.open === 1 ? '' : 's'}</span><span>${s.active} projeto${s.active === 1 ? '' : 's'} ativo${s.active === 1 ? '' : 's'}</span><span>${s.events} evento${s.events === 1 ? '' : 's'} na semana</span>${s.dueSoon ? `<span class="chip warn">${s.dueSoon} vencendo</span>` : ''}</div>
      <div class="gl-bars">${s.gp != null ? `<div class="xs muted">Metas</div>${barH(s.gp, a.color)}` : ''}${s.pp != null ? `<div class="xs muted">Projetos</div>${barH(s.pp, a.color)}` : ''}</div>
    </a>`;
  }).join('');
}

function viewGlance() {
  const all = S.areas.map(areaStats);
  const avg = all.length ? all.reduce((s, x) => s + x.score, 0) / all.length : 0;
  const open = S.tasks.filter(isOpen).length;
  const done = S.tasks.filter(t => t.status === 'done').length;
  const goalsReached = S.goals.filter(g => goalProg(g).complete).length;
  return `<div class="page">${head('Vida <em>em resumo</em>.', 'Como cada área da sua vida está andando agora.', `<a class="btn" href="#reset">${ic('repeat')}Revisão semanal</a>`)}
  <div class="stats">
    <div class="stat"><span class="lbl">Equilíbrio geral</span><b>${Math.round(avg * 100)}%</b></div>
    <div class="stat"><span class="lbl">Tarefas abertas</span><b>${open}</b></div>
    <div class="stat"><span class="lbl">Tarefas concluídas</span><b>${done}</b></div>
    <div class="stat"><span class="lbl">Metas alcançadas</span><b>${goalsReached}/${S.goals.length}</b></div>
  </div>
  <div class="grid3">${glanceCards() || '<div class="muted">Crie uma área da vida para vê-la aqui.</div>'}</div></div>`;
}

export { viewGlance, glanceCards };
