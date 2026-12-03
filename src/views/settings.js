// settings pages
import { head } from '../app/shell.js';
import { esc } from '../core/utils.js';
import { S } from '../data/store.js';
import { ic } from '../core/icons.js';
import { statusText } from '../data/sync.js';
import { ACCENTS, PALETTE, PNAME } from '../core/constants.js';

function viewPrefs(){
  const np='Notification' in window?Notification.permission:'unsupported';
  return `<div class="page" style="max-width:760px">${head('Settings.','Everything saves as you type.','')}
  <div class="card stack" style="gap:18px"><div><div class="lbl" style="margin-bottom:6px">Your name</div><input class="in" data-set="name" value="${esc(S.settings.name)}" aria-label="Your name"></div>
  <div><div class="lbl" style="margin-bottom:6px">Week starts on</div><select class="in" data-set="weekStart" style="width:auto"><option value="0" ${S.settings.weekStart===0?'selected':''}>Sunday</option><option value="1" ${S.settings.weekStart===1?'selected':''}>Monday</option></select></div>
  <div><div class="lbl" style="margin-bottom:6px">Reminders</div><div class="muted sm" style="margin-bottom:8px">Reminders show a message in the app while it is open${np==='granted'?', and as browser notifications':''}. ${np==='unsupported'?'This browser does not support notifications.':np==='denied'?'Notifications are blocked in your browser settings.':''}</div>${np==='default'?`<button class="btn" data-act="ask-notify">${ic('bell')}Enable browser notifications</button>`:np==='granted'?`<span class="chip c" style="--c:var(--ok)">Browser notifications on</span>`:''}</div></div>
  <div class="card stack" style="gap:12px;margin-top:18px"><div class="lbl">Your data</div><div class="muted sm">${statusText()}. Data is cached in this browser and saved to the Planner database whenever the server is running, so it follows you across devices.</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="export">${ic('copy')}Copy backup</button><button class="btn" data-act="import">Restore from backup</button><button class="btn dng" data-act="clear-tasks">${ic('trash')}Delete all tasks</button><button class="btn dng" data-act="clear-all">Start from scratch</button><button class="btn dng" data-act="reset">Reset to sample data</button></div><div id="bk"></div></div></div>`;
}
function viewLook(){
  return `<div class="page" style="max-width:760px">${head('Appearance.','Make it feel like yours.','')}
  <div class="card stack" style="gap:20px"><div><div class="lbl" style="margin-bottom:8px">Accent color</div><div class="sw" style="justify-content:flex-start">${ACCENTS.map(c=>`<button class="swb ${S.settings.accent===c?'on':''}" style="--c:${c}" data-act="accent" data-id="${c}" aria-label="Accent ${c}"></button>`).join('')}<label class="swb custom ${ACCENTS.includes(S.settings.accent)?'':'on'}" title="Custom"><input type="color" data-set="accent" value="${/^#[0-9a-f]{6}$/i.test(S.settings.accent)?S.settings.accent:'#68002C'}"></label></div></div>
  <div><div class="lbl" style="margin-bottom:8px">Palette</div><div style="display:flex;gap:10px;flex-wrap:wrap">${PALETTE.map((c,i)=>`<div style="text-align:center"><div class="swb" style="--c:${c};width:40px;height:40px"></div><div class="xs muted" style="margin-top:4px">${PNAME[i]}</div></div>`).join('')}</div><div class="muted sm" style="margin-top:8px">Event, project and area colors can be set from their own editors, including any custom color.</div></div></div></div>`;
}
function viewMe(){
  const done=S.tasks.filter(t=>t.status==='done').length;
  return `<div class="page" style="max-width:760px">${head(esc(S.settings.name||'Profile')+'.','Your planner at a glance.','')}
  <div class="stats"><div class="stat"><span class="lbl">Areas</span><b>${S.areas.length}</b></div><div class="stat"><span class="lbl">Projects</span><b>${S.projects.length}</b></div><div class="stat"><span class="lbl">Tasks done</span><b>${done}</b></div><div class="stat"><span class="lbl">Goals</span><b>${S.goals.length}</b></div></div>
  <div class="card"><div class="lbl" style="margin-bottom:6px">Name</div><input class="in" data-set="name" value="${esc(S.settings.name)}" aria-label="Your name"></div></div>`;
}

export { viewPrefs, viewLook, viewMe };
