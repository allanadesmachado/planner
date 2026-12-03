// router + shell
import { viewReset } from '../views/reset.js';
import { viewGlance } from '../views/glance.js';
import { S, UI } from '../data/store.js';
import { ACCENTS } from '../core/constants.js';
import { isOpen, projColor } from '../data/lookups.js';
import { $, addDays, esc, mins, nowMin, today, wkStart } from '../core/utils.js';
import { ic } from '../core/icons.js';
import { statusText } from '../data/sync.js';
import { hourH, viewCalendar } from '../views/calendar.js';
import { viewInbox } from '../views/inbox.js';
import { viewDaily, viewMonthly, viewWeekly, viewYearly } from '../views/planning.js';
import { viewGoals } from '../views/goals.js';
import { viewArea } from '../views/area.js';
import { viewProject, viewProjects } from '../views/projects.js';
import { viewTasks } from '../views/tasks.js';
import { viewNotes } from '../views/notes.js';
import { viewFocus } from '../views/focus.js';
import { viewLook, viewMe, viewPrefs } from '../views/settings.js';
import { viewToday } from '../views/today.js';

let route={name:'today'};
function parseRoute(){
  const h=(location.hash||'').replace(/^#/,'')||'today';const p=h.split('-'),n=p[0];
  // ids may contain hyphens (imported files): everything after the route name is the id,
  // except a trailing project tab.
  if(n==='area')return{name:'area',id:p.slice(1).join('-')};
  if(n==='project'){const rest=p.slice(1),tabs=['overview','tasks','calendar','notes'],tab=rest.length>1&&tabs.includes(rest[rest.length-1])?rest.pop():'overview';return{name:'project',id:rest.join('-'),tab}}
  if(n==='tasks')return{name:'tasks',view:p[1]||UI.tview||'all'};
  if(n==='goals')return{name:p[1]==='weekly'?'goalsw':p[1]==='monthly'?'goalsm':p[1]==='annual'?'goalsy':'goals'};
  if(n==='projects')return{name:'projects',filter:p[1]||'all'};
  if(['today','inbox','calendar','daily','weekly','monthly','yearly','notes','focus','prefs','look','me','reset','glance'].includes(n))return{name:n};
  return{name:'today'};
}
const go=h=>{if(location.hash==='#'+h)render();else location.hash=h};
function applyTheme(){
  const r=document.documentElement;r.removeAttribute('data-theme');
  r.style.setProperty('--accent',S.settings.accent||ACCENTS[0]);
}
const greet=()=>{const h=new Date().getHours();return h<12?'Bom dia':h<18?'Boa tarde':'Boa noite'};
const chipProj=p=>p?`<span class="chip c" style="--c:${projColor(p)}"><span class="dot" style="--c:${projColor(p)};width:7px;height:7px"></span>${esc(p.name)}</span>`:'';
const chipArea=a=>a?`<span class="chip c" style="--c:${a.color}">${esc(a.name)}</span>`:'';
const ringH=(f,label,c,s)=>`<span class="ring" style="--p:${Math.round(f*100)};--c:${c||'var(--accent)'};--s:${s||44}px" data-l="${esc(label)}"></span>`;
const barH=(f,c)=>`<div class="bar"><i style="width:${Math.round(f*100)}%;--c:${c||'var(--accent)'}"></i></div>`;
const head=(t,sub,act)=>`<div class="ph"><div><h1 class="h1">${t}</h1>${sub?`<div class="sub">${sub}</div>`:''}</div><div class="cal-ctl">${act||''}</div></div>`;
const empty=(t,s,btn)=>`<div class="empty"><b>${esc(t)}</b>${esc(s||'')}${btn?`<div style="margin-top:12px">${btn}</div>`:''}</div>`;
const plusBtn=(act,label,attrs)=>`<button class="btn" data-act="${act}" ${attrs||''}>${ic('plus')}${esc(label)}</button>`;

function overdue(t){return isOpen(t)&&((t.due&&t.due<today())||(!t.due&&t.date&&t.date<today()))}
function todayTasks(d){
  const pr=S.priorities[d]||[];
  return S.tasks.filter(t=>t.status!=='archived'&&(t.date===d||t.due===d||pr.includes(t.id))&&!(t.status==='done'&&t.completed&&t.completed!==d&&t.date!==d))
    .sort((a,b)=>(a.status==='done')-(b.status==='done')||(b.priority-a.priority)||mins(a.start||'23:59')-mins(b.start||'23:59'));
}

function sidebarHTML(){
  const on=(n,id)=>route.name===n&&(id==null||route.id===id||route.filter===id||route.view===id)?'on':'';
  const nav=(h,i,l,badge,o)=>`<a class="nav ${o&&o.on!=null?o.on:on(h.split('-')[0])}" href="#${h}" ${o&&o.drop?`data-drop-nav="${o.drop}"`:''} title="${esc(l)}">${ic(i)}<span class="t">${esc(l)}</span>${badge?`<span class="badge tnum">${badge}</span>`:''}</a>`;
  const nToday=todayTasks(today()).filter(isOpen).length,nInbox=S.tasks.filter(t=>t.status==='inbox').length+S.inbox.filter(x=>!x.archived).length;
  const areas=S.areas.map(a=>{
    const open=!!UI.open[a.id],projs=S.projects.filter(p=>p.areaId===a.id&&p.status!=='completed');
    return `<div class="arow" draggable="true" data-area="${a.id}" data-drop-area="${a.id}"><button class="tg ${open?'open':''}" data-act="area-toggle" data-id="${a.id}" aria-label="Expandir">${ic('cr')}</button><a class="nav ${route.name==='area'&&route.id===a.id?'on':''}" href="#area-${a.id}" title="${esc(a.name)}"><span style="color:color-mix(in srgb,${a.color} 75%,var(--fg));display:flex">${ic(a.icon)}</span><span class="t">${esc(a.name)}</span></a><button class="mo" data-act="area-menu" data-id="${a.id}" aria-label="Opções da área">${ic('more')}</button></div>`+
      (open?`<div class="subl">${projs.map(p=>`<a class="nav ${route.name==='project'&&route.id===p.id?'on':''}" href="#project-${p.id}" data-drop-project="${p.id}"><span class="dot" style="--c:${projColor(p)}"></span><span class="t">${esc(p.name)}</span></a>`).join('')}<button class="nav" data-act="new-project" data-id="${a.id}" style="color:var(--muted)">${ic('plus')}<span class="t">Novo projeto</span></button></div>`:'');
  }).join('');
  const noArea=S.projects.filter(p=>!p.areaId&&p.status!=='completed');
  return `<div class="sb-top"><div class="logo"><i></i><b>Planner</b></div><button class="ibtn" data-act="collapse" title="Recolher barra lateral" aria-label="Recolher barra lateral">${ic('side')}</button></div>
  <div class="sb-actions"><button class="qa" data-act="quick" title="Adicionar (N)">${ic('plus')}<span>Adicionar</span></button><button class="ibtn sb-search" data-act="search" title="Buscar (/)" aria-label="Buscar">${ic('search')}</button></div>
  <div class="sb-scroll">
   <div class="sec"><span>Geral</span></div>
   ${nav('today','sun','Hoje',nToday||'',{drop:'today'})}${nav('inbox','inbox','Entrada',nInbox||'',{drop:'inbox'})}${nav('calendar','calendar','Calendário')}${nav('tasks','list','Tarefas')}${nav('notes','note','Notas')}
   <div class="sec"><span>Planejamento</span></div>
   ${nav('daily','clock','Diário')}${nav('weekly','rows','Semanal')}${nav('monthly','grid','Mensal')}${nav('yearly','layers','Anual')}${nav('reset','repeat','Revisão semanal')}
   <div class="sec"><span>Metas</span></div>
   ${nav('goals','target','Visão geral',null,{on:on('goals')})}${nav('goals-weekly','flag','Semanais',null,{on:on('goalsw')})}${nav('goals-monthly','flag','Mensais',null,{on:on('goalsm')})}${nav('goals-annual','star','Anuais',null,{on:on('goalsy')})}${nav('glance','sparkle','Vida em resumo')}
   <div class="sec"><span>Minha Vida</span><button class="ibtn" style="width:22px;height:22px" data-act="new-area" title="Nova área" aria-label="Nova área">${ic('plus')}</button></div>
   ${areas||'<div class="muted sm" style="padding:6px 10px">Nenhuma área ainda.</div>'}
   <div class="sec"><span>Projetos</span></div>
   ${nav('projects','folder','Todos os projetos',null,{on:route.name==='projects'&&route.filter==='all'?'on':''})}${nav('projects-active','folder','Ativos',null,{on:on('projects','active')})}${nav('projects-completed','check','Concluídos',null,{on:on('projects','completed')})}
   ${noArea.length?noArea.map(p=>`<a class="nav subl" href="#project-${p.id}" data-drop-project="${p.id}"><span class="dot" style="--c:${projColor(p)}"></span><span class="t">${esc(p.name)}</span></a>`).join(''):''}
  </div>
  <div class="sb-bot">${nav('prefs','cog','Configurações')}${nav('look','palette','Aparência')}${nav('me','user',S.settings.name||'Perfil')}<div class="sync" id="syncl">${statusText()}</div></div>`;
}
const mobileTop=()=>`<div class="mtop"><button class="ibtn" data-act="drawer" aria-label="Menu">${ic('rows')}</button><span style="flex:1"></span><button class="ibtn" data-act="search" aria-label="Buscar">${ic('search')}</button></div>`;

let lastKey='';
function render(){
  const app=$('#app');if(!app||!S)return;
  route=parseRoute();applyTheme();
  const key=route.name+(route.id||'')+(route.tab||'')+(route.view||'')+(route.filter||'');
  const same=key===lastKey;lastKey=key;
  app.className='app'+(UI.collapsed?' collapsed':'')+(UI.drawer?' drawer':'')+(route.name==='focus'?' focusm':'');
  const sb=$('#sb'),main=$('#main');
  const sbs=sb.querySelector('.sb-scroll'),sbTop=sbs?sbs.scrollTop:0;
  const ms=main.scrollTop,ws=$('.wk-scroll',main),wsTop=ws?ws.scrollTop:null;
  sb.innerHTML=sidebarHTML();
  const ns=sb.querySelector('.sb-scroll');if(ns)ns.scrollTop=sbTop;
  main.innerHTML=mobileTop()+viewHTML();
  if(same){main.scrollTop=ms;const pg=$('.page',main);if(pg)pg.classList.add('still')}else main.scrollTop=0;
  const nws=$('.wk-scroll',main);
  if(nws){if(same&&wsTop!=null)nws.scrollTop=wsTop;else{const ppm=hourH()/60;const isT=(UI.cal.view==='week'?wkStart(UI.cal.cursor)<=today()&&today()<=addDays(wkStart(UI.cal.cursor),6):UI.cal.cursor===today());nws.scrollTop=Math.max(0,((isT?nowMin()-120:7*60))*ppm)}}
  const sbw=nws?nws.offsetWidth-nws.clientWidth:0;if(nws)nws.closest('.cal-main').style.setProperty('--sbar',sbw+'px');
}
function viewHTML(){
  switch(route.name){
    case 'inbox':return viewInbox();case 'calendar':return viewCalendar();case 'daily':return viewDaily();case 'weekly':return viewWeekly();
    case 'monthly':return viewMonthly();case 'yearly':return viewYearly();case 'goals':return viewGoals('all');case 'goalsw':return viewGoals('week');case 'goalsm':return viewGoals('month');case 'goalsy':return viewGoals('year');
    case 'area':return viewArea();case 'project':return viewProject();case 'projects':return viewProjects();case 'tasks':return viewTasks();
    case 'reset':return viewReset();case 'glance':return viewGlance();case 'notes':return viewNotes();case 'focus':return viewFocus();case 'prefs':return viewPrefs();case 'look':return viewLook();case 'me':return viewMe();
  }
  return viewToday();
}

export { route, parseRoute, go, applyTheme, greet, chipProj, chipArea, ringH, barH, head, empty, plusBtn, overdue, todayTasks, sidebarHTML, mobileTop, lastKey, render, viewHTML };
