// inbox
import { S } from '../data/store.js';
import { empty, head } from '../app/shell.js';
import { ic } from '../core/icons.js';
import { esc, relD } from '../core/utils.js';
import { optsHTML } from '../ui/forms.js';
import { optsArea, optsProj } from '../ui/sheets.js';
import { PRI } from '../core/constants.js';

const KIND={task:['Task','list'],idea:['Idea','sparkle'],note:['Note','note'],reminder:['Reminder','bell'],project:['Project','folder']};
function viewInbox(){
  const tasks=S.tasks.filter(t=>t.status==='inbox').sort((a,b)=>b.created.localeCompare(a.created));
  const items=S.inbox.filter(x=>!x.archived);
  const total=tasks.length+items.length;
  return `<div class="page">${head('Inbox.',total?`${total} thing${total>1?'s':''} waiting to be organized`:'Everything is in its place',``)}
  <div class="card" style="margin-bottom:20px"><div class="addrow" style="padding:0;gap:8px"><select class="in" id="cap-kind" style="width:auto;flex:none">${Object.entries(KIND).map(([k,[l]])=>`<option value="${k}">${l}</option>`).join('')}</select><input id="cap-in" data-capture="inbox" placeholder="Dump anything here, then press Enter…" aria-label="Capture" style="height:34px"><button class="btn pri" data-act="capture-btn">${ic('plus')}Add</button></div></div>
  <div class="stack" style="gap:10px">
  ${tasks.map(t=>`<div class="card" style="padding:12px 16px"><div style="display:flex;align-items:center;gap:10px"><span style="color:var(--muted)">${ic('list')}</span><div class="tmain ttl" data-act="edit-task" data-id="${t.id}">${esc(t.title)}</div><button class="ibtn" data-act="inbox-task-menu" data-id="${t.id}" aria-label="Convert">${ic('more')}</button><button class="btn sm" data-act="inbox-file" data-id="${t.id}">${ic('check')}File it</button></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"><select class="in" data-tf="areaId" data-id="${t.id}" style="width:auto;height:30px">${optsHTML(optsArea(),t.areaId||'')}</select><select class="in" data-tf="projectId" data-id="${t.id}" style="width:auto;height:30px">${optsHTML(optsProj({areaId:t.areaId||'',projectId:t.projectId||''}),t.projectId||'')}</select><input type="date" class="in" data-tf="date" data-id="${t.id}" value="${esc(t.date)}" style="width:auto;height:30px"><select class="in" data-tf="priority" data-id="${t.id}" style="width:auto;height:30px">${optsHTML(PRI.map((p,i)=>[i,'Priority: '+p]),t.priority)}</select></div></div>`).join('')}
  ${items.map(x=>`<div class="card" style="padding:12px 16px;display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span style="color:var(--muted)">${ic((KIND[x.kind]||KIND.idea)[1])}</span><div style="flex:1;min-width:140px"><div class="ttl">${esc(x.text)}</div><div class="xs muted">${(KIND[x.kind]||KIND.idea)[0]} · ${esc(relD(x.created))}</div></div>
    <button class="btn sm" data-act="inbox-to" data-to="task" data-id="${x.id}">Task</button><button class="btn sm" data-act="inbox-to" data-to="event" data-id="${x.id}">Event</button><button class="btn sm" data-act="inbox-to" data-to="note" data-id="${x.id}">Note</button><button class="btn sm" data-act="inbox-to" data-to="project" data-id="${x.id}">Project</button><button class="ibtn" data-act="inbox-arch" data-id="${x.id}" title="Archive" aria-label="Archive">${ic('inbox')}</button><button class="ibtn" data-act="inbox-del" data-id="${x.id}" title="Delete" aria-label="Delete">${ic('trash')}</button></div>`).join('')}
  ${total?'':empty('Inbox zero','Capture ideas, tasks and reminders as they come.')}</div></div>`;
}

export { KIND, viewInbox };
