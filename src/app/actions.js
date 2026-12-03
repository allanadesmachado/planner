// actions
import { mergeBackup } from '../data/merge.js';
import { $, addDays, addMonths, esc, hhmm, mins, monthStart, today, uid, wkStart } from '../core/utils.js';
import { ctxDefaults, nextHalf, openArea, openEvent, openGoal, openNote, openProject, openQuick, openTask } from '../ui/sheets.js';
import { openSearch } from '../ui/search.js';
import { S, UI, fix, saveUI, seed, setS } from '../data/store.js';
import { go, render, route } from './shell.js';
import { areaOf, goalOf, isOpen, noteOf, projOf, taskOf } from '../data/lookups.js';
import { choose, datePop, menu, openPop, snapshot, toast, undoable } from '../ui/overlays.js';
import { findOcc } from '../data/recurrence.js';
import { delTask, taskBlock, toggleTask } from '../data/relations.js';
import { save } from '../data/sync.js';
import { capture, taskMenu } from '../views/task-row.js';
import { FO, tick } from '../views/focus.js';
import { PALETTE } from '../core/constants.js';
import { askNotify } from './notifications.js';

const ds=el=>el.dataset;
function addDelta(base,unit,n){return unit==='week'?addDays(base,7*n):unit==='month'?addMonths(base,n):unit==='year'?addMonths(base,12*n):addDays(base,n)}
/** Accepts the pasted/loaded text of a backup, tolerating a BOM or stray text around the JSON. */
function parseBackup(text){
  let t=String(text||'').replace(/^\uFEFF/,'').trim();
  if(t[0]!=='{'){const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a>=0&&b>a)t=t.slice(a,b+1)}
  return JSON.parse(t);
}
async function importData(o,isPlan){
    isPlan=isPlan||o.planner==='plano';
    const how=await choose(isPlan?'Adicionar este plano?':'Como importar?',isPlan?'Os itens do plano entram no seu planner, nas áreas com o mesmo nome. Nada do que você já tem é apagado.':'Adicionar mantém tudo o que você já tem e acrescenta os itens do arquivo. Substituir apaga o planner atual e deixa só o conteúdo do arquivo.',(isPlan?[{l:'Adicionar',v:'merge',cls:'pri'}]:[{l:'Adicionar ao que já existe',v:'merge',cls:'pri'},{l:'Substituir tudo',v:'replace',cls:'dng'}]));
    if(!how)return;const sn=snapshot();
    if(how==='replace'){setS(fix(o));save();undoable('Backup restaurado',sn);return}
    const c=mergeBackup(o);save();
    const parts=[[c.projects,'projeto','projetos'],[c.tasks,'tarefa','tarefas'],[c.events,'evento','eventos'],[c.goals,'meta','metas'],[c.notes,'nota','notas'],[c.areas,'área nova','áreas novas']].filter(x=>x[0]).map(([n,a,b])=>n+' '+(n===1?a:b));
    undoable(parts.length?'Importado: '+parts.join(', '):'Nada novo para importar',sn);
  }

const ACT={
  noop(){},
  quick(){openQuick('task')},
  search(){openSearch()},
  drawer(){UI.drawer=!UI.drawer;render()},
  collapse(){UI.collapsed=!UI.collapsed;saveUI();render()},
  go(el){UI.drawer=false;go(ds(el).id)},
  'area-toggle'(el){UI.open[ds(el).id]=!UI.open[ds(el).id];saveUI();render()},
  'area-menu'(el){const a=areaOf(ds(el).id);menu(el,[{l:'Personalizar',i:'palette',fn:()=>openArea(a)},{l:'Novo projeto aqui',i:'plus',fn:()=>openProject(null,{areaId:a.id})},{l:'Mover para cima',i:'cl',fn:()=>moveArea(a.id,-1)},{l:'Mover para baixo',i:'cr',fn:()=>moveArea(a.id,1)},{sep:1},{l:'Excluir área',i:'trash',dng:1,fn:()=>openArea(a)}])},
  'new-area'(){openArea(null)},
  'edit-area'(el){openArea(areaOf(ds(el).id))},
  'new-project'(el){openProject(null,{areaId:ds(el).id||ctxDefaults().areaId||''})},
  'edit-project'(el){openProject(projOf(ds(el).id))},
  'new-task'(el){const d=ctxDefaults(),x=ds(el);openTask(null,Object.assign(d,x.date?{date:x.date}:{},x.project?{projectId:x.project,areaId:(projOf(x.project)||{}).areaId||''}:{},x.area?{areaId:x.area}:{}))},
  'new-event'(el){const d=ctxDefaults(),x=ds(el);openEvent(null,Object.assign(d,x.date?{date:x.date}:{},x.project?{projectId:x.project,areaId:(projOf(x.project)||{}).areaId||''}:{},x.area?{areaId:x.area}:{}))},
  'new-goal'(el){const d=ctxDefaults(),x=ds(el);const o=Object.assign(d,x.scope!==undefined?{scope:x.scope}:{},x.anchor?{anchor:x.anchor}:{},x.project?{projectId:x.project,areaId:(projOf(x.project)||{}).areaId||''}:{},x.area?{areaId:x.area}:{});openGoal(null,o)},
  'new-note'(el){const d=ctxDefaults(),x=ds(el);openNote(null,Object.assign(d,x.project?{projectId:x.project}:{},x.area?{areaId:x.area}:{}))},
  'edit-task'(el){const t=taskOf(ds(el).id);if(t)openTask(t)},
  'edit-goal'(el){const g=goalOf(ds(el).id);if(g)openGoal(g)},
  'open-note'(el){const n=noteOf(ds(el).id);if(n)openNote(n)},
  'open-event'(el){const o=findOcc(ds(el).key);if(o)openEvent(o)},
  'toggle-task'(el){toggleTask(ds(el).id);save()},
  'task-menu'(el){taskMenu(ds(el).id,el)},
  'prio-today'(el){const k=today(),id=ds(el).id,arr=S.priorities[k]=S.priorities[k]||[];const i=arr.indexOf(id);if(i>=0)arr.splice(i,1);else if(arr.length>=3){toast('Três prioridades é o limite do dia');return}else arr.push(id);save()},
  'focus-go'(){FO.taskId=null;go('focus')},
  'focus-exit'(){go('today')},
  fmode(el){FO.mode=ds(el).id;FO.total=FO.left=+ds(el).m*60;FO.run=false;clearInterval(FO.iv);render()},
  ftoggle(){FO.run=!FO.run;if(FO.run){FO.last=Date.now();clearInterval(FO.iv);FO.iv=setInterval(tick,250)}else clearInterval(FO.iv);render()},
  freset(){FO.run=false;clearInterval(FO.iv);FO.left=FO.total;render()},
  fdone(el){toggleTask(ds(el).id);FO.taskId=null;save();toast('Tarefa concluída')},
  fpick(el){FO.taskId=ds(el).id;render()},
  /* inbox */
  'capture-btn'(){const i=$('#cap-in');const k=$('#cap-kind').value;if(capture(i.value,k)){}},
  'inbox-file'(el){const t=taskOf(ds(el).id);if(!t)return;t.status='todo';save();toast('Virou tarefa')},
  'inbox-task-menu'(el){const t=taskOf(ds(el).id);menu(el,[{l:'Abrir detalhes',i:'note',fn:()=>openTask(t)},{l:'Converter em evento',i:'calendar',fn:()=>{const sn=snapshot();delTask(t.id);S.events.push({id:uid(),title:t.title,desc:t.desc,date:today(),start:nextHalf(),end:hhmm(mins(nextHalf())+60),allDay:false,color:PALETTE[0],areaId:t.areaId,projectId:t.projectId,location:'',priority:0,rec:null,reminder:null,notes:'',taskIds:[],ex:null});save();undoable('Convertido em evento',sn)}},{l:'Arquivar',i:'inbox',fn:()=>{t.status='archived';save();toast('Arquivada')}},{l:'Excluir',i:'trash',dng:1,fn:()=>{const sn=snapshot();delTask(t.id);save();undoable('Excluído',sn)}}])},
  'inbox-to'(el){
    const it=S.inbox.find(x=>x.id===ds(el).id);if(!it)return;const to=ds(el).to;
    const done=()=>{S.inbox=S.inbox.filter(x=>x.id!==it.id)};
    const o={title:it.text,after:()=>{done();save()}};
    if(to==='task')openTask(null,o);else if(to==='event')openEvent(null,Object.assign(o,{date:today()}));else if(to==='note')openNote(null,o);else openProject(null,o);
  },
  'inbox-arch'(el){const it=S.inbox.find(x=>x.id===ds(el).id);if(it){it.archived=true;save();toast('Arquivada')}},
  'inbox-del'(el){const sn=snapshot();S.inbox=S.inbox.filter(x=>x.id!==ds(el).id);save();undoable('Excluído',sn)},
  /* tasks */
  tview(el){UI.tview=ds(el).id;saveUI();go('tasks-'+ds(el).id)},
  /* projects */
  'ms-toggle'(el){const p=projOf(ds(el).id),m=(p.milestones||[]).find(x=>x.id===ds(el).mid);if(m){m.done=!m.done;save()}},
  'pcl-toggle'(el){const p=projOf(ds(el).id),m=(p.checklist||[]).find(x=>x.id===ds(el).cid);if(m){m.done=!m.done;save()}},
  'proj-complete'(el){const p=projOf(ds(el).id);p.status='completed';save();toast('Projeto concluído')},
  'proj-reopen'(el){const p=projOf(ds(el).id);p.status='active';save()},
  pcal(el){UI.pcal=UI.pcal||{};const p=ds(el).id;UI.pcal[p]=addMonths(UI.pcal[p]||monthStart(today()),+ds(el).d);render()},
  /* goals */
  'goal-step'(el){const g=goalOf(ds(el).id);g.current=Math.max(0,(g.current||0)+(+ds(el).d)*(g.unit==='R$'?10:1));save()},
  'goal-done'(el){const g=goalOf(ds(el).id);g.done=!g.done;save();if(g.done)toast('Meta alcançada')},
  'goal-cl'(el){const g=goalOf(ds(el).id),x=(g.checklist||[]).find(i=>i.id===ds(el).cid);if(x){x.done=!x.done;save()}},
  gfilter(el){UI.gfilter=ds(el).id;saveUI();render()},
  gnav(el){const s=ds(el).s,d=+ds(el).d,k=s==='week'?'gwCur':s==='year'?'gyCur':'gmCur',base=s==='week'?wkStart(today()):s==='year'?today().slice(0,4)+'-01-01':monthStart(today());UI[k]=d===0?null:addDelta(UI[k]||base,s,d);saveUI();render()},
  /* notes */
  'note-sel'(el){UI.noteSel=ds(el).id;saveUI();render()},
  npv(el){UI.npv=ds(el).id==='1';render()},
  /* calendar */
  'cal-view'(el){UI.cal.view=ds(el).id;saveUI();render()},
  'cal-today'(){UI.cal.cursor=today();saveUI();render()},
  'cal-nav'(el){const u={day:'day',week:'week',month:'month',year:'year'}[UI.cal.view];UI.cal.cursor=addDelta(UI.cal.cursor,u,+ds(el).d);saveUI();render()},
  'cal-date'(el){datePop(el,UI.cal.cursor,d=>{if(d){UI.cal.cursor=d;saveUI();render()}})},
  'cal-panel'(){UI.panel=!UI.panel;saveUI();render()},
  'cal-filter'(el){
    const items=S.areas.map(a=>`<label class="it"><input type="checkbox" data-hide="${a.id}" ${UI.hideArea.includes(a.id)?'':'checked'}><span class="dot" style="--c:${a.color}"></span>${esc(a.name)}</label>`).join('')+`<label class="it"><input type="checkbox" data-hide="none" ${UI.hideArea.includes('none')?'':'checked'}><span class="dot"></span>Sem área</label><hr><label class="it"><input type="checkbox" data-showhol ${UI.showHol!==false?'checked':''}>Feriados</label><label class="it"><input type="checkbox" data-showcom ${UI.showCommem?'checked':''}>Datas comemorativas</label><hr><label class="it"><input type="checkbox" data-showtasks ${UI.showTasks?'checked':''}>Show tasks in month view</label>`;
    const r=el.getBoundingClientRect();openPop(`<div class="gl">Calendários visíveis</div>${items}`,r.left-120,r.bottom+4);
  },
  goday(el){UI.cal.cursor=ds(el).date;UI.cal.view='day';saveUI();render()},
  'goday-d'(el){UI.cal.cursor=ds(el).date;UI.cal.view='day';saveUI();go('calendar')},
  'go-month'(el){UI.mCur=monthStart(ds(el).date);saveUI();go('monthly')},
  'mc-click'(el,e){if(e.target.closest('.mev,.add,button'))return;UI.cal.cursor=ds(el).date;UI.cal.view='day';saveUI();if(route.name==='calendar')render();else go('calendar')},
  /* planners */
  dnav(el){const d=+ds(el).d;UI.dCur=d===0?null:addDays(UI.dCur||today(),d);saveUI();render()},
  wnav(el){const d=+ds(el).d;UI.wCur=d===0?null:addDays(UI.wCur||wkStart(today()),7*d);saveUI();render()},
  mnav(el){const d=+ds(el).d;UI.mCur=d===0?null:addMonths(UI.mCur||monthStart(today()),d);saveUI();render()},
  ynav(el){const d=+ds(el).d;UI.yCur=d===0?null:String(+(UI.yCur||today().slice(0,4))+d);saveUI();render()},
  'carry-over'(el){
    const ws=ds(el).key,we=addDays(ws,6),nx=addDays(ws,7);let n=0;
    for(const t of S.tasks)if(isOpen(t)&&t.date>=ws&&t.date<=we){t.date=addDays(t.date,7);taskBlock(t);n++}
    save();toast(n?`${n} tarefa${n>1?'s':''} movida${n>1?'s':''} para a próxima semana`:'Nada para levar adiante')
  },
  /* settings */
  theme(el){S.settings.theme=ds(el).id;save()},
  accent(el){S.settings.accent=ds(el).id;save()},
  'ask-notify'(){askNotify()},
  export(){
    const json=JSON.stringify(S);
    const box=$('#bk');box.innerHTML=`<textarea class="in" rows="5" readonly id="bk-t" aria-label="Backup">${esc(json)}</textarea><div style="margin-top:6px"><button class="btn sm" data-act="bk-copy">Copiar</button></div>`;$('#bk-t').select();
  },
  'bk-copy'(){const t=$('#bk-t');t.select();(navigator.clipboard?navigator.clipboard.writeText(t.value):Promise.reject()).then(()=>toast('Backup copiado')).catch(()=>toast('Aperte Ctrl/Cmd+C para copiar'))},
  import(){
    $('#bk').innerHTML=`<textarea class="in" rows="5" id="bk-t" placeholder="Cole um backup ou um plano aqui" aria-label="Colar backup"></textarea><div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;align-items:center"><label class="btn sm">Escolher arquivo…<input type="file" id="bk-file" style="display:none"></label><button class="btn sm pri" data-act="bk-restore">Importar</button></div>`;
    const f=$('#bk-file');if(f)f.onchange=async()=>{const file=f.files&&f.files[0];if(!file)return;try{$('#bk-t').value=await file.text();toast('Arquivo carregado. Agora toque em Importar.')}catch(e){toast('Não foi possível ler o arquivo')}};
  },
  async 'bk-restore'(){
    let o;try{o=parseBackup($('#bk-t').value);if(!o||typeof o!=='object'||!['tasks','projects','events','goals','notes','areas'].some(k=>Array.isArray(o[k])))throw 0}catch(e){toast('Isso não parece um backup do Planner');return}
    await importData(o);
  },
  async 'tpl-import'(el){
    try{const r=await fetch('./planos/'+encodeURIComponent(ds(el).file),{cache:'no-store'});if(!r.ok)throw 0;await importData(await r.json(),true)}catch(e){toast('Não foi possível carregar o plano')}
  },
  async 'clear-tasks'(){
    const n=S.tasks.length;if(!n){toast('Não há tarefas para excluir');return}
    const ok=await choose(`Excluir as ${n} tarefas?`,'Os blocos de horário criados a partir das tarefas também saem. Eventos, projetos e metas ficam. Dá para desfazer logo em seguida.',[{l:'Excluir todas as tarefas',v:true,cls:'pri dng'}]);
    if(!ok)return;const sn=snapshot();
    S.events=S.events.filter(e=>!e.fromTask);for(const e of S.events)e.taskIds=[];
    S.tasks=[];S.priorities={};save();undoable(`${n} tarefas excluídas`,sn)
  },
  async 'clear-all'(){
    const n=S.tasks.length+S.events.length+S.projects.length+S.goals.length+S.notes.length+S.inbox.length;
    if(!n){toast('Já está tudo vazio');return}
    const ok=await choose('Começar do zero?','Isso exclui todas as tarefas, eventos, projetos, metas, notas e itens da Entrada. Suas áreas da vida e configurações ficam. Dá para desfazer logo em seguida.',[{l:'Excluir tudo',v:true,cls:'pri dng'}]);
    if(!ok)return;const sn=snapshot();
    S.tasks=[];S.events=[];S.projects=[];S.goals=[];S.notes=[];S.inbox=[];S.priorities={};S.weekly={};S.monthly={};S.yearly={};UI.noteSel=null;
    save();undoable('Planner limpo',sn)
  },
  async reset(){const ok=await choose('Recomeçar do zero?','Tudo será apagado e o planner volta a ter só as áreas padrão. Isso não pode ser desfeito.',[{l:'Apagar e recomeçar',v:true,cls:'pri dng'}]);if(!ok)return;setS(seed());delete S.fresh;UI.open={};save();toast('Planner recomeçado com as áreas padrão')}
};
function moveArea(id,d){const i=S.areas.findIndex(a=>a.id===id),j=i+d;if(j<0||j>=S.areas.length)return;const [a]=S.areas.splice(i,1);S.areas.splice(j,0,a);save()}

export { ds, addDelta, ACT, moveArea };
