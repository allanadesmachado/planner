// focus
import { go, render, route, todayTasks } from '../app/shell.js';
import { isOpen, taskOf } from '../data/lookups.js';
import { S } from '../data/store.js';
import { $, esc, pad, today } from '../core/utils.js';
import { ic } from '../core/icons.js';
import { toast } from '../ui/overlays.js';
import { notify } from '../app/notifications.js';

let FO={taskId:null,run:false,left:25*60,total:25*60,iv:null,mode:'focus',last:0};
function startFocus(id){FO.taskId=id;go('focus')}
function focusTask(){
  let t=taskOf(FO.taskId);if(t&&!isOpen(t))t=null;
  if(!t){const pr=(S.priorities[today()]||[]).map(taskOf).find(x=>x&&isOpen(x));t=pr||todayTasks(today()).find(isOpen)||S.tasks.find(isOpen)||null}
  return t;
}
const fmtClock=s=>`${pad(Math.floor(s/60))}:${pad(s%60)}`;
function viewFocus(){
  const t=focusTask(),rest=(S.priorities[today()]||[]).map(taskOf).filter(x=>x&&isOpen(x)&&(!t||x.id!==t.id));
  return `<div class="focus-w"><div style="position:fixed;top:calc(16px + env(safe-area-inset-top,0px));right:16px"><button class="btn" data-act="focus-exit">${ic('x')}Sair do foco</button></div>
  <div class="seg">${[['focus',25],['short',5],['long',15]].map(([k,m])=>`<button class="${FO.mode===k?'on':''}" data-act="fmode" data-id="${k}" data-m="${m}">${k==='focus'?'Foco':k==='short'?'Pausa curta':'Pausa longa'} · ${m}m</button>`).join('')}</div>
  <div class="ftime tnum" id="ftime">${fmtClock(FO.left)}</div>
  <div style="max-width:560px"><div class="lbl">${t?'Agora':'Nada para focar'}</div><h1 class="h1" style="font-size:38px;margin-top:6px">${t?esc(t.title):'Adicione uma tarefa para começar.'}</h1>${t&&t.desc?`<div class="muted" style="margin-top:8px">${esc(t.desc)}</div>`:''}</div>
  <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><button class="btn pri" data-act="ftoggle" id="fbtn">${ic(FO.run?'pause':'play')}${FO.run?'Pausar':'Início'}</button><button class="btn" data-act="freset">Revisão</button>${t?`<button class="btn" data-act="fdone" data-id="${t.id}">${ic('check')}Concluir tarefa</button>`:''}</div>
  ${rest.length?`<div style="margin-top:12px"><div class="lbl" style="margin-bottom:8px">Prioridades restantes</div><div style="display:flex;flex-direction:column;gap:6px;align-items:center">${rest.map(x=>`<button class="chip" data-act="fpick" data-id="${x.id}">${esc(x.title)}</button>`).join('')}</div></div>`:''}</div>`;
}
function tick(){
  if(!FO.run)return;
  const now=Date.now(),el=Math.floor((now-FO.last)/1000);if(el<1)return;
  FO.last+=el*1000;FO.left=Math.max(0,FO.left-el);
  const ft=$('#ftime');if(ft)ft.textContent=fmtClock(FO.left);
  document.title=(FO.run?fmtClock(FO.left)+' · ':'')+'Planner';
  if(FO.left===0){FO.run=false;clearInterval(FO.iv);document.title='Planner';toast(FO.mode==='focus'?'Sessão de foco concluída. Faça uma pausa.':'Pausa encerrada. Pronta quando você quiser.',{ms:7000});notify('Life OS',FO.mode==='focus'?'Sessão de foco concluída':'Pausa encerrada');if(route.name==='focus')render()}
}

export { FO, startFocus, focusTask, fmtClock, viewFocus, tick };
