// Weekly Reset — review what is pending, clear the inbox and plan the next week.
import { S, UI } from '../data/store.js';
import { addDays, dShort, esc, today, wkStart } from '../core/utils.js';
import { ic } from '../core/icons.js';
import { isOpen, taskOf } from '../data/lookups.js';
import { goalProg, goalsFor } from '../data/progress.js';
import { taskBlock } from '../data/relations.js';
import { save } from '../data/sync.js';
import { toast } from '../ui/overlays.js';
import { ACT, ds } from '../app/actions.js';
import { empty, head, overdue } from '../app/shell.js';
import { taskRow } from './task-row.js';
import { goalCard } from './projects.js';
import { weekData } from './planning.js';

/** The week being reviewed is the current one; the plan is for the next one. */
const weeks = () => {
  const ws = wkStart(today());
  return { ws, we: addDays(ws, 6), next: addDays(ws, 7) };
};

function step(n, title, sub, body, done) {
  return `<section class="card rs-step ${done ? 'ok' : ''}"><div class="rs-h"><span class="rs-n">${done ? ic('check') : n}</span><div><h2 class="rs-t">${title}</h2>${sub ? `<div class="muted sm">${sub}</div>` : ''}</div></div>${body}</section>`;
}

function viewReset() {
  const { ws, we, next } = weeks();
  const od = S.tasks.filter(overdue);
  const thisWeekOpen = S.tasks.filter(t => isOpen(t) && t.date >= ws && t.date <= we && !od.includes(t));
  const inboxN = S.tasks.filter(t => t.status === 'inbox').length + S.inbox.filter(x => !x.archived).length;
  const backlog = S.tasks.filter(t => isOpen(t) && t.status !== 'inbox' && !t.date && !t.due);
  const goals = goalsFor('week', ws);
  const W = S.weekly[ws] || { refl: {} };
  const N = S.weekly[next] || { focus: '', priorities: ['', '', ''] };
  const doneWeek = S.tasks.filter(t => t.status === 'done' && t.completed >= ws && t.completed <= we).length;
  const finished = !!(S.weekly[next] && S.weekly[next].resetAt);

  const moveBtns = t => `<div class="rs-acts"><button class="btn sm" data-act="reset-move" data-id="${t.id}" data-to="today">Hoje</button><button class="btn sm" data-act="reset-move" data-id="${t.id}" data-to="next">Próxima semana</button><button class="btn sm ghost" data-act="reset-move" data-id="${t.id}" data-to="backlog">Backlog</button></div>`;
  const rowWithActs = t => `<div class="rs-row">${taskRow(t)}${moveBtns(t)}</div>`;
  const rf = (k, l) => `<div style="margin-bottom:10px"><label class="lbl" for="rr-${k}">${l}</label><textarea id="rr-${k}" class="in" rows="2" data-pnote="weekly-refl" data-key="${ws}" data-field="${k}" style="margin-top:4px">${esc((W.refl || {})[k] || '')}</textarea></div>`;

  return `<div class="page" style="max-width:880px">${head('Revisão <em>semanal</em>.', `Revisar ${esc(dShort(ws))} – ${esc(dShort(we))} e planeje a semana de ${esc(dShort(next))}. ${doneWeek} tarefa${doneWeek === 1 ? '' : 's'} concluída${doneWeek === 1 ? '' : 's'} nesta semana.`, `<a class="btn" href="#weekly">${ic('rows')}Visão semanal</a>`)}
  <div class="stack">
  ${step(1, 'Resolver tarefas atrasadas', od.length ? `${od.length} tarefa${od.length > 1 ? 's' : ''} atrasaram. Mova ou conclua cada uma.` : 'Nada atrasado. Que ótimo.',
    od.length ? `<div class="tl">${od.map(rowWithActs).join('')}</div><div style="margin-top:10px"><button class="btn sm" data-act="reset-all" data-to="next">${ic('repeat')}Mover todas para a próxima semana</button></div>` : '', !od.length)}
  ${step(2, 'Veja o que ainda está aberto na semana', thisWeekOpen.length ? 'Decida o que ainda cabe antes da semana acabar.' : 'Tudo o que estava planejado para a semana foi resolvido.',
    thisWeekOpen.length ? `<div class="tl">${thisWeekOpen.map(rowWithActs).join('')}</div>` : '', !thisWeekOpen.length)}
  ${step(3, 'Esvazie a Entrada', inboxN ? `${inboxN} ${inboxN > 1 ? 'itens esperando' : 'item esperando'} organização.` : 'Entrada zerada.',
    inboxN ? `<a class="btn sm" href="#inbox">${ic('inbox')}Processar Entrada</a>` : '', !inboxN)}
  ${step(4, 'Confira as metas da semana', goals.length ? `${goals.filter(g => goalProg(g).complete).length} de ${goals.length} alcançadas.` : 'Nenhuma meta semanal foi definida.',
    goals.length ? `<div class="grid3" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">${goals.map(g => goalCard(g, { noPeriod: 1 })).join('')}</div>` : '', goals.length && goals.every(g => goalProg(g).complete))}
  ${step(5, 'Reflita', 'Algumas linhas sinceras bastam.', rf('well', 'O que deu certo?') + rf('notdone', 'O que ficou para trás, e por quê?') + rf('improve', 'O que vou fazer diferente?'), !!((W.refl || {}).well))}
  ${step(6, 'Planeje a próxima semana', `Semana de ${esc(dShort(next))}.`, `<label class="lbl" for="rs-focus">Foco</label><input id="rs-focus" class="in" style="margin:4px 0 12px" data-pnote="weekly" data-key="${next}" data-field="focus" value="${esc(N.focus || '')}" placeholder="Qual é o foco da próxima semana?">
    <div class="lbl" style="margin-bottom:6px">3 main priorities</div>${[0, 1, 2].map(i => `<div class="cli" style="margin-bottom:6px"><span class="lbl" style="width:14px">${i + 1}</span><input class="in" data-pnote="weekly-prio" data-key="${next}" data-i="${i}" value="${esc((N.priorities || [])[i] || '')}" placeholder="Prioridade ${i + 1}"></div>`).join('')}
    ${backlog.length ? `<div class="lbl" style="margin:16px 0 6px">Do backlog</div><div class="tl">${backlog.slice(0, 8).map(t => `<div class="rs-row">${taskRow(t)}<div class="rs-acts"><button class="btn sm" data-act="reset-move" data-id="${t.id}" data-to="next">Planejar para a próxima semana</button></div></div>`).join('')}</div>` : ''}`, !!N.focus)}
  <div style="display:flex;justify-content:flex-end;gap:8px;align-items:center">${finished ? `<span class="muted sm">Revisão feita ${esc(dShort(S.weekly[next].resetAt))}</span>` : ''}<button class="btn pri" data-act="reset-finish">${ic('check')}${finished ? 'Concluir de novo' : 'Concluir revisão'}</button></div>
  </div></div>`;
}

function moveTask(t, to) {
  const { next } = weeks();
  if (to === 'today') t.date = today();
  else if (to === 'next') t.date = next;
  else { t.date = ''; t.start = ''; t.end = ''; }
  if (to !== 'backlog' && t.due && t.due < t.date) t.due = t.date;
  if (t.status === 'inbox') t.status = 'todo';
  taskBlock(t);
}

/** Called once at start-up (after every module is loaded) to add the reset actions. */
function registerResetActions() {
Object.assign(ACT, {
  'reset-move'(el) {
    const t = taskOf(ds(el).id); if (!t) return;
    moveTask(t, ds(el).to); save();
    toast(ds(el).to === 'backlog' ? 'Movida para o backlog' : ds(el).to === 'today' ? 'Movida para hoje' : 'Planejada para a próxima semana');
  },
  'reset-all'(el) {
    const od = S.tasks.filter(overdue);
    od.forEach(t => moveTask(t, ds(el).to)); save();
    toast(`${od.length} tarefa${od.length === 1 ? '' : 's'} movida${od.length === 1 ? '' : 's'} para a próxima semana`);
  },
  'reset-finish'() {
    const { next } = weeks();
    weekData(next).resetAt = today(); save();
    toast('Revisão semanal concluída. Boa semana!');
    UI.wCur = next; location.hash = 'weekly';
  },
});
}

export { viewReset, registerResetActions };
