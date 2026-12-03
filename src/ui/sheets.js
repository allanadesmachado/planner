// entity sheets
import { S, UI, saveUI } from '../data/store.js';
import { areaOf, evOf, projColor, projOf, taskOf } from '../data/lookups.js';
import { addDays, clamp, dShort, diffDays, esc, hhmm, mins, monthStart, nowMin, pad, today, uid, wkStart } from '../core/utils.js';
import { openSheet, recToVals, repFields, valsToRec } from './forms.js';
import { GTYPES, PALETTE, PRI, REMS, SCOPES, STAT } from '../core/constants.js';
import { startFocus } from '../views/focus.js';
import { SCOPE_CH, choose, confirmDel, snapshot, toast, undoable } from './overlays.js';
import { delArea, delEvent, delGoal, delProject, delTask, spawnNext, syncFromEvent, taskBlock } from '../data/relations.js';
import { save } from '../data/sync.js';
import { AREA_ICONS, ic } from '../core/icons.js';
import { go, route } from '../app/shell.js';
import { periodKey, periodLabel } from '../data/progress.js';

const optsArea=()=>[['','Sem área'],...S.areas.map(a=>[a.id,a.name])];
const optsProj=v=>[['','Sem projeto'],...S.projects.filter(p=>!v.areaId||p.areaId===v.areaId||p.id===v.projectId).map(p=>[p.id,p.name])];
const linkAP=(k,v,api)=>{
  if(k==='projectId'&&v.projectId){const p=projOf(v.projectId);if(p&&p.areaId&&v.areaId!==p.areaId)api.set('areaId',p.areaId);if(p&&'color' in v&&v.colorAuto)api.set('color',projColor(p))}
  if(k==='areaId'&&v.projectId){const p=projOf(v.projectId);if(p&&p.areaId!==v.areaId)api.set('projectId','')}
  if(k==='areaId'&&'color' in v&&v.colorAuto&&!v.projectId){const a=areaOf(v.areaId);if(a)api.set('color',a.color)}
};
const QTABS=[['task','Tarefa'],['event','Evento'],['project','Projeto'],['goal','Meta'],['note','Nota']];
const quickTabs=(cur,d)=>d.tabs?{items:QTABS,cur,on:(k,title)=>openQuick(k,Object.assign({},d,{title,noAnim:true}))}:null;
function nextHalf(){const m=Math.ceil((nowMin()+1)/30)*30;return hhmm(Math.min(m,22*60))}

function openTask(t,d){
  d=d||{};const isNew=!t;const o=t||{};
  const date=o.date!==undefined?o.date:(d.date||'');
  const v=Object.assign({title:o.title||d.title||'',desc:o.desc||'',status:o.status||d.status||'todo',priority:o.priority||d.priority||0,date,start:o.start||d.start||'',end:o.end||d.end||'',due:o.due||'',est:o.est||'',areaId:o.areaId!==undefined?(o.areaId||''):(d.areaId||''),projectId:o.projectId!==undefined?(o.projectId||''):(d.projectId||''),goalIds:(o.goalIds||d.goalIds||[]).slice(),tags:(o.tags||[]).slice(),subtasks:JSON.parse(JSON.stringify(o.subtasks||[])),notes:o.notes||'',reminder:o.reminder==null?null:o.reminder},recToVals(o.rec,date));
  openSheet({after:d.after,label:'Tarefa',tabs:d.tabs?quickTabs('task',d):null,ph:'Título da tarefa',vals:v,origin:d.noAnim?null:undefined,noAnim:d.noAnim,
    groups:[
      [{k:'desc',t:'area',l:'Descrição',ph:'Adicionar detalhes…'}],
      [{k:'status',t:'sel',l:'Status',opts:()=>Object.entries(STAT)},
       {k:'priority',t:'sel',l:'Prioridade',num:true,opts:()=>PRI.map((p,i)=>[i,p])},
       {k:'date',t:'date',l:'Agendada'},
       {k:'start',t:'time',l:'Início',show:v=>!!v.date},
       {k:'end',t:'time',l:'Fim',show:v=>!!v.date&&!!v.start},
       {k:'due',t:'date',l:'Vence'},
       {k:'est',t:'num',l:'Estimativa (min)',min:0,step:5},
       {k:'reminder',t:'sel',l:'Lembrete',num:true,nul:true,opts:()=>REMS.map(([a,b])=>[a==null?'':a,b]),show:v=>!!v.date&&!!v.start}],
      [{k:'areaId',t:'sel',l:'Área',opts:optsArea},
       {k:'projectId',t:'sel',l:'Projeto',opts:optsProj},
       {k:'goalIds',t:'multi',l:'Metas',opts:()=>S.goals.map(g=>[g.id,g.title]),dyn:false},
       {k:'tags',t:'tags',l:'Tags'}],
      [{k:'subtasks',t:'cl',l:'Subtarefas'},{k:'notes',t:'area',l:'Notas',ph:'Algo para lembrar'}],
      repFields()
    ],
    onChange:(k,v,api)=>{
      linkAP(k,v,api);
      if(k==='start'&&v.start&&!v.end)api.set('end',hhmm(mins(v.start)+(+v.est||60)));
      if(k==='date'&&!v.date){api.set('start','');api.set('end','')}
    },
    extra:isNew?[]:[{l:'Duplicar',i:'copy',fn:(v,api)=>{api.close();dupTask(o.id)}},{l:'Foco',i:'focus',fn:(v,api)=>{api.close();startFocus(o.id)}}],
    onDelete:isNew?null:async()=>{const sn=snapshot();delTask(o.id);save();undoable('Tarefa excluída',sn)},
    onSave:v=>{
      const data={title:v.title.trim()||'Tarefa sem título',desc:v.desc,status:v.status,priority:+v.priority||0,date:v.date,start:v.date?v.start:'',end:v.date&&v.start?v.end:'',due:v.due,est:+v.est||0,areaId:v.areaId||null,projectId:v.projectId||null,goalIds:v.goalIds,tags:v.tags,subtasks:v.subtasks.filter(s=>s.t.trim()),notes:v.notes,reminder:v.reminder,rec:valsToRec(v)};
      let task=t;const was=t&&t.status;
      if(isNew){task=Object.assign({id:uid(),created:today(),completed:'',eventId:null},data);S.tasks.push(task)}
      else Object.assign(task,data);
      if(task.status==='done'&&was!=='done'){task.completed=today();spawnNext(task)}
      if(task.status!=='done')task.completed='';
      taskBlock(task);save();toast(isNew?'Tarefa criada':'Salvo');
    }});
}
function dupTask(id){
  const t=taskOf(id);if(!t)return;
  const n=JSON.parse(JSON.stringify(t));n.id=uid();n.title+=' copy';n.status='todo';n.completed='';n.eventId=null;delete n.spawned;n.subtasks=(n.subtasks||[]).map(s=>({...s,done:false}));
  S.tasks.push(n);save();toast('Tarefa duplicada');
}

function openEvent(occ,d){
  d=d||{};const isNew=!occ;const o=occ||{};
  const date=o.date||d.date||today(),start=o.start||d.start||nextHalf();
  const end=o.end||d.end||hhmm(mins(start)+60);
  const areaId=o.areaId!==undefined?(o.areaId||''):(d.areaId||''),projectId=o.projectId!==undefined?(o.projectId||''):(d.projectId||'');
  const def=o.color||d.color||(projOf(projectId)&&projColor(projOf(projectId)))||(areaOf(areaId)&&areaOf(areaId).color)||PALETTE[0];
  const v=Object.assign({title:o.title||d.title||'',desc:o.desc||'',date,allDay:!!o.allDay||!!d.allDay,start,end,color:def,colorAuto:isNew&&!d.color,areaId,projectId,location:o.location||'',priority:o.priority||0,reminder:o.reminder==null?null:o.reminder,notes:o.notes||''},recToVals(o.rec,date));
  const linked=(o.taskIds||[]).map(taskOf).filter(Boolean);
  openSheet({after:d.after,label:'Evento',dot:'color',tabs:d.tabs?quickTabs('event',d):null,ph:'Título do evento',vals:v,wide:false,origin:d.noAnim?null:undefined,noAnim:d.noAnim,
    groups:[
      [{k:'desc',t:'text',l:'Descrição',ph:'Adicione uma descrição curta'},{k:'location',t:'text',l:'Local',ph:'Opcional'}],
      [{k:'date',t:'date',l:'Data'},{k:'allDay',t:'tog',l:'Dia inteiro'},{k:'start',t:'time',l:'Começa',show:v=>!v.allDay},{k:'end',t:'time',l:'Termina',show:v=>!v.allDay}],
      [{k:'color',t:'col',l:'Cor'},{k:'areaId',t:'sel',l:'Área da vida',opts:optsArea},{k:'projectId',t:'sel',l:'Projeto',opts:optsProj},{k:'priority',t:'sel',l:'Prioridade',num:true,opts:()=>PRI.map((p,i)=>[i,p])}],
      repFields().concat([{k:'reminder',t:'sel',l:'Lembrete',num:true,nul:true,opts:()=>REMS.map(([a,b])=>[a==null?'':a,b])}]),
      [{k:'notes',t:'area',l:'Notas',ph:'Notas deste evento'}].concat(linked.length?[{k:'lt',t:'html',l:'Tarefas vinculadas',col1:true,html:()=>linked.map(t=>`<div class="cli" style="width:100%"><span class="ck sq ${t.status==='done'?'on':''}">${ic('check')}</span><span>${esc(t.title)}</span></div>`).join('')}]:[])
    ],
    onChange:(k,v,api)=>{
      if(k==='start'&&mins(v.end)<=mins(v.start))api.set('end',hhmm(mins(v.start)+60));
      if(k==='color')v.colorAuto=false;
      linkAP(k,v,api);
    },
    extra:isNew?[]:[{l:'Duplicar',i:'copy',fn:(v,api)=>{api.close();dupEvent(o.master||o.id)}}],
    onDelete:isNew?null:async()=>{const r=await deleteEventUI(o);if(r===false)return false},
    onSave:async v=>{
      let scope='all';
      if(o.isOcc){scope=await choose('Editar evento recorrente','Este evento se repete. Quais eventos devem mudar?',SCOPE_CH());if(!scope)return false}
      const data={title:v.title.trim()||'Sem título',desc:v.desc,date:v.date||today(),allDay:!!v.allDay,start:v.allDay?'00:00':v.start,end:v.allDay?'23:59':v.end,color:v.color,areaId:v.areaId||null,projectId:v.projectId||null,location:v.location,priority:+v.priority||0,reminder:v.reminder,notes:v.notes};
      if(!v.allDay&&mins(data.end)<=mins(data.start))data.end=hhmm(mins(data.start)+30);
      commitEvent(isNew?null:o,data,valsToRec(v),scope);save();toast(isNew?'Evento criado':'Salvo');
    }});
}
function commitEvent(orig,data,rec,scope){
  if(!orig){const e=Object.assign({id:uid(),rec,taskIds:[],ex:null},data);S.events.push(e);return e}
  const ev=evOf(orig.master||orig.id);if(!ev)return null;
  if(!orig.isOcc){Object.assign(ev,data,{rec});syncFromEvent(ev);return ev}
  if(scope==='this'){ev.ex=ev.ex||{};ev.ex[orig.occ]=Object.assign({},ev.ex[orig.occ]||{},data);return ev}
  if(scope==='all'||orig.occ===ev.date){const d2=Object.assign({},data);d2.date=addDays(ev.date,diffDays(data.date,orig.date));Object.assign(ev,d2,{rec});return ev}
  ev.rec=Object.assign({},ev.rec,{until:addDays(orig.occ,-1)});
  if(ev.ex)for(const k of Object.keys(ev.ex))if(k>=orig.occ)delete ev.ex[k];
  const e=Object.assign({id:uid(),rec,taskIds:[],ex:null},data);S.events.push(e);return e;
}
function moveOcc(orig,date,start,end){
  const ev=evOf(orig.master||orig.id);if(!ev)return;
  if(orig.isOcc){ev.ex=ev.ex||{};ev.ex[orig.occ]=Object.assign({},ev.ex[orig.occ]||{},{date,start,end,allDay:false})}
  else{Object.assign(ev,{date,start,end,allDay:false});syncFromEvent(ev)}
  save();
}
async function deleteEventUI(o){
  const ev=evOf(o.master||o.id);if(!ev)return;
  const sn=snapshot();
  if(o.isOcc){
    const scope=await choose('Excluir evento recorrente','Este evento se repete. Quais eventos devem ser excluídos?',[{l:'Só este evento',v:'this'},{l:'Este e os próximos',v:'future'},{l:'Todos os eventos',v:'all',cls:'pri dng'}]);
    if(!scope)return false;
    if(scope==='this'){ev.ex=ev.ex||{};ev.ex[o.occ]={deleted:true}}
    else if(scope==='all'||o.occ===ev.date)delEvent(ev.id);
    else{ev.rec=Object.assign({},ev.rec,{until:addDays(o.occ,-1)});if(ev.ex)for(const k of Object.keys(ev.ex))if(k>=o.occ)delete ev.ex[k]}
  }else{const ok=await confirmDel('Excluir este evento?','Ele vai sumir do calendário e do projeto.');if(!ok)return false;delEvent(ev.id)}
  save();undoable('Evento excluído',sn);
}
function dupEvent(id){
  const ev=evOf(id);if(!ev)return;
  const n=JSON.parse(JSON.stringify(ev));n.id=uid();n.title+=' copy';n.taskIds=[];n.fromTask=false;n.ex=null;S.events.push(n);save();toast('Evento duplicado');
}

function openProject(p,d){
  d=d||{};const isNew=!p;const o=p||{};
  const v={name:o.name||d.title||'',desc:o.desc||'',areaId:o.areaId!==undefined?(o.areaId||''):(d.areaId||''),color:o.color||(areaOf(d.areaId)&&areaOf(d.areaId).color)||PALETTE[0],status:o.status||'active',start:o.start||'',deadline:o.deadline||'',links:JSON.parse(JSON.stringify(o.links||[])),milestones:JSON.parse(JSON.stringify(o.milestones||[])),checklist:JSON.parse(JSON.stringify(o.checklist||[]))};
  openSheet({after:d.after,label:'Projeto',dot:'color',titleKey:'name',ph:'Nome do projeto',tabs:d.tabs?quickTabs('project',d):null,vals:v,origin:d.noAnim?null:undefined,noAnim:d.noAnim,
    groups:[
      [{k:'desc',t:'area',l:'Descrição',ph:'Do que se trata este projeto?'}],
      [{k:'areaId',t:'sel',l:'Área da vida',opts:optsArea},{k:'color',t:'col',l:'Cor'},{k:'status',t:'sel',l:'Status',opts:()=>[['active','Ativo'],['paused','Pausado'],['completed','Concluído']]},{k:'start',t:'date',l:'Começa'},{k:'deadline',t:'date',l:'Prazo'}],
      [{k:'milestones',t:'rows',l:'Marcos',add:'Adicionar marco',cols:[{c:'done',t:'ck'},{c:'title',ph:'Marco'},{c:'date',t:'date',w:'150px'}]},{k:'checklist',t:'cl',l:'Checklist'},{k:'links',t:'rows',l:'Arquivos e links',add:'Adicionar link',cols:[{c:'title',ph:'Nome',w:'38%'},{c:'url',ph:'https://…'}]}]
    ],
    onChange:(k,v,api)=>{if(k==='areaId'&&isNew){const a=areaOf(v.areaId);if(a)api.set('color',a.color)}},
    onDelete:isNew?null:async()=>{const ok=await confirmDel('Excluir este projeto?','As tarefas continuam na área, sem projeto.');if(!ok)return false;const sn=snapshot();delProject(o.id);save();if(route.name==='project')go('projects');undoable('Projeto excluído',sn)},
    onSave:v=>{
      const data={name:v.name.trim()||'Projeto sem título',desc:v.desc,areaId:v.areaId||null,color:v.color,status:v.status,start:v.start,deadline:v.deadline,links:v.links.filter(l=>l.title||l.url),milestones:v.milestones.filter(m=>m.title),checklist:v.checklist.filter(c=>c.t.trim())};
      if(isNew){const np=Object.assign({id:uid(),created:today()},data);S.projects.push(np);save();toast('Projeto criado',{label:'Abrir',fn:()=>go('project-'+np.id)})}
      else{Object.assign(p,data);save();toast('Salvo')}
    }});
}
const GRANK={week:1,month:2,quarter:3,year:4};
function anchorOf(g){
  if(!g||!g.period)return today();
  if(g.scope==='week')return g.period;if(g.scope==='month')return g.period+'-01';
  if(g.scope==='quarter'){const [y,q]=g.period.split('-Q');return `${y}-${pad(+q*3-2)}-01`}
  return g.period+'-01-01';
}
function openGoal(g,d){
  d=d||{};const isNew=!g;const o=g||{};const gid=o.id||uid();
  const v={title:o.title||d.title||'',desc:o.desc||'',scope:o.scope!==undefined?o.scope:(d.scope||''),anchor:g?anchorOf(g):(d.anchor||today()),type:o.type||'numeric',target:o.target==null?'':o.target,unit:o.unit||'',current:o.current||0,value:o.value||0,auto:!!o.auto,checklist:JSON.parse(JSON.stringify(o.checklist||[])),done:!!o.done,deadline:o.deadline||'',areaId:o.areaId!==undefined?(o.areaId||''):(d.areaId||''),projectId:o.projectId!==undefined?(o.projectId||''):(d.projectId||''),parentId:o.parentId||'',taskIds:S.tasks.filter(t=>(t.goalIds||[]).includes(gid)).map(t=>t.id)};
  openSheet({after:d.after,label:'Meta',ph:'Título da meta',tabs:d.tabs?quickTabs('goal',d):null,vals:v,origin:d.noAnim?null:undefined,noAnim:d.noAnim,
    groups:[
      [{k:'desc',t:'area',l:'Descrição',ph:'Por que isso importa?',rows:2}],
      [{k:'scope',t:'sel',l:'Período',opts:()=>[['','Sem período'],...Object.entries(SCOPES)]},{k:'anchor',t:'date',l:'Em até',show:v=>!!v.scope},{k:'deadline',t:'date',l:'Prazo'},
       {k:'parentId',t:'sel',l:'Parte de',opts:v=>[['','Nada'],...S.goals.filter(x=>x.id!==gid&&(GRANK[x.scope]||0)>(GRANK[v.scope]||0)).map(x=>[x.id,x.title+' · '+periodLabel(x)])],show:v=>!!v.scope}],
      [{k:'type',t:'sel',l:'Progresso',opts:()=>Object.entries(GTYPES)},
       {k:'target',t:'num',l:'Alvo',min:0,step:'any',show:v=>v.type==='numeric'},
       {k:'unit',t:'text',l:'Unidade',ph:'treinos, km, R$…',show:v=>v.type==='numeric'},
       {k:'current',t:'num',l:'Atual',min:0,step:'any',show:v=>v.type==='numeric'&&!v.auto},
       {k:'value',t:'num',l:'Porcentagem',min:0,step:1,show:v=>v.type==='percent'&&!v.auto},
       {k:'done',t:'tog',l:'Concluídas',show:v=>v.type==='binary'&&!v.auto},
       {k:'auto',t:'tog',l:'Pelas tarefas vinculadas',show:v=>v.type!=='checklist'},
       {k:'checklist',t:'cl',l:'Checklist',show:v=>v.type==='checklist'}],
      [{k:'areaId',t:'sel',l:'Área da vida',opts:optsArea},{k:'projectId',t:'sel',l:'Projeto',opts:optsProj},{k:'taskIds',t:'tpick',l:'Tarefas vinculadas'}]
    ],
    onChange:(k,v,api)=>linkAP(k,v,api),
    onDelete:isNew?null:async()=>{const ok=await confirmDel('Excluir esta meta?','As tarefas vinculadas são mantidas.');if(!ok)return false;const sn=snapshot();delGoal(o.id);save();undoable('Meta excluída',sn)},
    onSave:v=>{
      const data={title:v.title.trim()||'Meta sem título',desc:v.desc,type:v.type,scope:v.scope,period:v.scope?periodKey(v.scope,v.anchor||today()):'',target:+v.target||0,unit:v.unit,current:+v.current||0,value:clamp(+v.value||0,0,100),auto:!!v.auto,checklist:v.checklist.filter(c=>c.t.trim()),done:!!v.done,deadline:v.deadline,areaId:v.areaId||null,projectId:v.projectId||null,parentId:v.scope?(v.parentId||null):null};
      if(isNew)S.goals.push(Object.assign({id:gid},data));else Object.assign(g,data);
      for(const t of S.tasks){t.goalIds=t.goalIds||[];const has=t.goalIds.includes(gid),want=v.taskIds.includes(t.id);if(has&&!want)t.goalIds=t.goalIds.filter(x=>x!==gid);if(!has&&want)t.goalIds.push(gid)}
      save();toast(isNew?'Meta criada':'Salvo');
    }});
}
function openArea(a,d){
  d=d||{};const isNew=!a;const o=a||{};
  const v={name:o.name||'',desc:o.desc||'',icon:o.icon||'sparkle',color:o.color||PALETTE[S.areas.length%PALETTE.length]};
  openSheet({after:d.after,label:'Área da vida',dot:'color',titleKey:'name',ph:'Nome da área',vals:v,
    groups:[[{k:'desc',t:'area',l:'Descrição',ph:'O que faz parte desta área da sua vida?',rows:2},{k:'icon',t:'one',l:'Ícone',raw:true,opts:()=>AREA_ICONS.map(i=>[i,ic(i)])},{k:'color',t:'col',l:'Cor'}]],
    onDelete:isNew?null:async()=>{const ok=await confirmDel('Excluir esta área?','Projetos e tarefas são mantidos, mas ficam sem área.');if(!ok)return false;const sn=snapshot();delArea(o.id);save();if(route.id===o.id)go('today');undoable('Área excluída',sn)},
    onSave:v=>{
      const data={name:v.name.trim()||'Área sem título',desc:v.desc,icon:v.icon,color:v.color};
      if(isNew){const na=Object.assign({id:uid()},data);S.areas.push(na);UI.open[na.id]=true;saveUI();save();toast('Área criada')}
      else{Object.assign(a,data);save();toast('Salvo')}
    }});
}
function openNote(n,d){
  d=d||{};const isNew=!n;const o=n||{};
  const v={title:o.title||d.title||'',body:o.body||'',tags:(o.tags||[]).slice(),areaId:o.areaId!==undefined?(o.areaId||''):(d.areaId||''),projectId:o.projectId!==undefined?(o.projectId||''):(d.projectId||''),goalId:o.goalId||d.goalId||'',eventId:o.eventId||''};
  openSheet({after:d.after,label:'Nota',ph:'Título da nota',tabs:d.tabs?quickTabs('note',d):null,vals:v,origin:d.noAnim?null:undefined,noAnim:d.noAnim,
    groups:[[{k:'body',t:'area',l:'Nota',rows:7,ph:'Escreva em Markdown…'},{k:'tags',t:'tags',l:'Tags'}],
      [{k:'areaId',t:'sel',l:'Área da vida',opts:optsArea},{k:'projectId',t:'sel',l:'Projeto',opts:optsProj},{k:'goalId',t:'sel',l:'Meta',opts:()=>[['','Nenhuma'],...S.goals.map(g=>[g.id,g.title])]},{k:'eventId',t:'sel',l:'Evento',opts:()=>[['','Nenhuma'],...S.events.map(e=>[e.id,e.title+' · '+dShort(e.date)])]}]],
    onChange:(k,v,api)=>linkAP(k,v,api),
    onDelete:isNew?null:async()=>{const ok=await confirmDel('Excluir esta nota?','');if(!ok)return false;const sn=snapshot();S.notes=S.notes.filter(x=>x.id!==o.id);UI.noteSel=null;save();undoable('Nota excluída',sn)},
    onSave:v=>{
      const data={title:v.title.trim()||'Nota sem título',body:v.body,tags:v.tags,areaId:v.areaId||null,projectId:v.projectId||null,goalId:v.goalId||null,eventId:v.eventId||null,updated:today()};
      if(isNew){const nn=Object.assign({id:uid(),created:today()},data);S.notes.unshift(nn);UI.noteSel=nn.id;saveUI();save();toast('Nota salva')}
      else{Object.assign(n,data);save();toast('Salvo')}
    }});
}
function ctxDefaults(){
  const d={};const r=route||{};
  if(r.name==='area')d.areaId=r.id;
  if(r.name==='project'){d.projectId=r.id;const p=projOf(r.id);if(p)d.areaId=p.areaId||''}
  if(r.name==='today')d.date=today();
  if(r.name==='daily')d.date=UI.dCur||today();
  if(r.name==='calendar')d.date=UI.cal.cursor;
  if(r.name==='monthly'){const m=UI.mCur||monthStart(today());d.date=today().slice(0,7)===m.slice(0,7)?today():m;d.anchor=d.date}
  if(r.name==='weekly'){const w=UI.wCur||wkStart(today());d.anchor=w;d.scope='week';d.date=today()>=w&&today()<=addDays(w,6)?today():w}
  if(r.name==='goalsw'){d.scope='week';d.anchor=UI.gwCur||wkStart(today())}
  if(r.name==='goalsm'){d.scope='month';d.anchor=UI.gmCur||monthStart(today())}
  if(r.name==='yearly'){d.scope='year';d.anchor=(UI.yCur||today().slice(0,4))+'-01-01'}
  if(r.name==='inbox')d.status='inbox';
  return d;
}
function openQuick(kind,extra){
  const d=Object.assign(ctxDefaults(),extra||{},{tabs:true});
  ({task:openTask,event:openEvent,project:openProject,goal:openGoal,note:openNote}[kind||'task'])(null,d);
}

export { optsArea, optsProj, linkAP, QTABS, quickTabs, nextHalf, openTask, dupTask, openEvent, commitEvent, moveOcc, deleteEventUI, dupEvent, openProject, GRANK, anchorOf, openGoal, openArea, openNote, ctxDefaults, openQuick };
