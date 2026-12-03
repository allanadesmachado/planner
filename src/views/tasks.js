// tasks page
import { NEUTRAL } from '../core/constants.js';
import { dShort, esc, relD, today } from '../core/utils.js';
import { S, UI } from '../data/store.js';
import { areaOf, byDate, isOpen, projColor, projOf } from '../data/lookups.js';
import { empty, head, overdue, route, todayTasks } from '../app/shell.js';
import { taskRow } from './task-row.js';
import { ic } from '../core/icons.js';
import { optsHTML } from '../ui/forms.js';
import { optsArea } from '../ui/sheets.js';

const TVIEWS=[['all','Todas as tarefas'],['inbox','Entrada'],['today','Hoje'],['upcoming','Próximas'],['overdue','Atrasadas'],['completed','Concluídas'],['project','Por projeto'],['area','Por área']];
function taskList(view){
  const t0=today();let L=S.tasks.slice();
  if(UI.tarea)L=L.filter(t=>t.areaId===UI.tarea);if(UI.tproj)L=L.filter(t=>t.projectId===UI.tproj);if(UI.tpri)L=L.filter(t=>t.priority>=+UI.tpri);
  const open=L.filter(isOpen);
  switch(view){
    case 'inbox':return open.filter(t=>t.status==='inbox');
    case 'today':return todayTasks(t0).filter(t=>L.includes(t));
    case 'upcoming':return open.filter(t=>t.date>t0||(!t.date&&t.due>t0));
    case 'overdue':return open.filter(overdue);
    case 'completed':return L.filter(t=>t.status==='done'||t.status==='archived');
    default:return open;
  }
}
function sortTasks(L){
  const s=UI.tsort,F={due:(a,b)=>byDate(a.due||a.date,b.due||b.date),date:(a,b)=>byDate(a.date,b.date),priority:(a,b)=>b.priority-a.priority,created:(a,b)=>b.created.localeCompare(a.created),title:(a,b)=>a.title.localeCompare(b.title)};
  return L.sort(F[s]||F.due);
}
function viewTasks(){
  const v=route.view,L=sortTasks(taskList(v==='project'||v==='area'?'all':v));
  let body='';
  if(v==='project'){
    const gs=S.projects.map(p=>[p.name,projColor(p),L.filter(t=>t.projectId===p.id)]);gs.push(['Sem projeto',NEUTRAL,L.filter(t=>!t.projectId||!projOf(t.projectId))]);
    body=gs.filter(g=>g[2].length).map(g=>`<div class="card" style="margin-bottom:14px"><div class="ch"><span class="lbl" style="display:flex;align-items:center;gap:8px"><span class="dot" style="--c:${g[1]}"></span>${esc(g[0])}</span><span class="xs muted">${g[2].length}</span></div><div class="tl">${g[2].map(t=>taskRow(t,{noProj:true})).join('')}</div></div>`).join('');
  }else if(v==='area'){
    const gs=S.areas.map(a=>[a.name,a.color,L.filter(t=>t.areaId===a.id)]);gs.push(['Sem área',NEUTRAL,L.filter(t=>!t.areaId||!areaOf(t.areaId))]);
    body=gs.filter(g=>g[2].length).map(g=>`<div class="card" style="margin-bottom:14px"><div class="ch"><span class="lbl" style="display:flex;align-items:center;gap:8px"><span class="dot" style="--c:${g[1]}"></span>${esc(g[0])}</span><span class="xs muted">${g[2].length}</span></div><div class="tl">${g[2].map(t=>taskRow(t)).join('')}</div></div>`).join('');
  }else if(v==='upcoming'){
    const days={};L.forEach(t=>{const k=t.date||t.due;(days[k]=days[k]||[]).push(t)});
    body=Object.keys(days).sort().map(k=>`<div class="card" style="margin-bottom:14px"><div class="ch"><span class="lbl">${esc(relD(k))} · ${esc(dShort(k))}</span></div><div class="tl">${days[k].map(t=>taskRow(t,{noDate:true})).join('')}</div></div>`).join('');
  }else if(v==='completed'){
    const dn=L.filter(t=>t.status==='done'),ar=L.filter(t=>t.status==='archived');
    body=(dn.length?`<div class="card"><div class="tl">${dn.map(t=>taskRow(t)).join('')}</div></div>`:'')+(ar.length?`<div class="lbl" style="margin:20px 0 8px">Arquivada</div><div class="card"><div class="tl">${ar.map(t=>taskRow(t)).join('')}</div></div>`:'');
  }else body=L.length?`<div class="card"><div class="tl">${L.map(t=>taskRow(t)).join('')}</div></div>`:'';
  if(!body)body=`<div class="card">${empty(v==='overdue'?'Nada atrasado':v==='completed'?'Nada concluído ainda':'Nenhuma tarefa aqui','Adicione uma acima ou mude os filtros.')}</div>`;
  const counts=Object.fromEntries(TVIEWS.map(([k])=>[k,k==='project'||k==='area'?0:taskList(k).length]));
  return `<div class="page">${head('Tarefas.',`${taskList('all').length} em aberto`,`<button class="btn pri" data-act="new-task">${ic('plus')}Nova tarefa</button>`)}
  <div class="seg" style="margin-bottom:16px">${TVIEWS.map(([k,l])=>`<button class="${v===k?'on':''}" data-act="tview" data-id="${k}">${l}${counts[k]?` <span class="xs muted">${counts[k]}</span>`:''}</button>`).join('')}</div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px"><select class="in" data-uif="tarea" style="width:auto">${optsHTML(optsArea().map(x=>x[0]===''?['','Todas as áreas']:x),UI.tarea)}</select><select class="in" data-uif="tproj" style="width:auto">${optsHTML([['','Todos os projetos'],...S.projects.map(p=>[p.id,p.name])],UI.tproj)}</select><select class="in" data-uif="tpri" style="width:auto">${optsHTML([['','Qualquer prioridade'],['1','Baixa ou mais'],['2','Média ou mais'],['3','Alta ou mais'],['4','Só urgentes']],UI.tpri)}</select><select class="in" data-uif="tsort" style="width:auto">${optsHTML([['due','Ordenar: vencimento'],['date','Ordenar: data agendada'],['priority','Ordenar: prioridade'],['created','Ordenar: mais recentes'],['title','Ordenar: A–Z']],UI.tsort)}</select></div>
  <div class="card" style="margin-bottom:14px;padding:8px 14px"><div class="addrow">${ic('plus')}<input data-addtask="1" placeholder="Adicione uma tarefa e aperte Enter…" aria-label="Adicionar tarefa"></div></div>${body}</div>`;
}

export { TVIEWS, taskList, sortTasks, viewTasks };
