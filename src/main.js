// boot
import './styles/app.css';
// Load every module so that their top-level listeners (clicks, drag & drop, keyboard) are registered.
import './app/actions.js';
import './app/events.js';
import './app/notifications.js';
import './app/shell.js';
import './core/constants.js';
import './core/icons.js';
import './core/utils.js';
import './data/api.js';
import './data/lookups.js';
import './data/progress.js';
import './data/recurrence.js';
import './data/relations.js';
import './data/store.js';
import './data/sync.js';
import './ui/forms.js';
import './ui/overlays.js';
import './ui/search.js';
import './ui/sheets.js';
import './views/area.js';
import './views/calendar.js';
import './views/focus.js';
import './views/glance.js';
import './views/goals.js';
import './views/inbox.js';
import './views/notes.js';
import './views/planning.js';
import './views/projects.js';
import './views/reset.js';
import './views/settings.js';
import './views/task-row.js';
import './views/tasks.js';
import './views/today.js';
import { UI, loadState } from './data/store.js';
import { closePop, toast } from './ui/overlays.js';
import { render, route } from './app/shell.js';
import { checkReminders } from './app/notifications.js';
import { $, nowMin } from './core/utils.js';
import { hourH } from './views/calendar.js';
import { ic } from './core/icons.js';
import { connect } from './data/sync.js';
import { registerResetActions } from './views/reset.js';

window.addEventListener('hashchange',()=>{UI.drawer=false;closePop();render()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
setInterval(()=>{checkReminders();const nl=$('.nowl');if(nl)nl.style.top=(nowMin()/60*hourH())+'px'},30000);
let rz;window.addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(route.name==='calendar')render()},150)});
// Show unexpected errors instead of failing silently, so they can be reported.
window.addEventListener('error',e=>{try{if(e.message)toast('Algo deu errado: '+e.message,{ms:8000})}catch(_){}});
window.addEventListener('unhandledrejection',e=>{try{toast('Algo deu errado: '+((e.reason&&e.reason.message)||e.reason),{ms:8000})}catch(_){}});
registerResetActions();
loadState();
document.body.insertAdjacentHTML('afterbegin','<div class="app" id="app"><aside class="sb" id="sb" aria-label="Barra lateral"></aside><main class="main" id="main"></main></div><button class="fab" data-act="quick" aria-label="Adicionar">'+ic('plus')+'</button><div class="toasts" id="toasts" role="status" aria-live="polite"></div>');
render();
setTimeout(checkReminders,1500);
connect();

