// goals
import { dMon, dShort, monthStart, today, wkStart } from '../core/utils.js';
import { S, UI } from '../data/store.js';
import { goalProg, goalsFor } from '../data/progress.js';
import { ic } from '../core/icons.js';
import { ds } from '../app/actions.js';
import { goalCard } from './projects.js';
import { empty, head, plusBtn } from '../app/shell.js';

function viewGoals(scope){
  const t0=today();let L=S.goals.slice();
  if(scope==='week'){const k=UI.gwCur||wkStart(t0);L=goalsFor('week',k)}
  if(scope==='month'){const k=(UI.gmCur||monthStart(t0)).slice(0,7);L=goalsFor('month',k)}
  const yStart=UI.gyCur||(t0.slice(0,4)+'-01-01');
  if(scope==='year'){L=goalsFor('year',yStart.slice(0,4))}
  const f=UI.gfilter;if(scope==='all'&&f!=='all')L=L.filter(g=>f==='done'?goalProg(g).complete:!goalProg(g).complete);
  const nav=scope==='week'?`<button class="btn" data-act="gnav" data-s="week" data-d="-1" aria-label="Anterior">${ic('cl')}</button><button class="btn" data-act="gnav" data-s="week" data-d="0">Esta semana</button><button class="btn" data-act="gnav" data-s="week" data-d="1" aria-label="Próximo">${ic('cr')}</button>`:scope==='month'?`<button class="btn" data-act="gnav" data-s="month" data-d="-1" aria-label="Anterior">${ic('cl')}</button><button class="btn" data-act="gnav" data-s="month" data-d="0">Este mês</button><button class="btn" data-act="gnav" data-s="month" data-d="1" aria-label="Próximo">${ic('cr')}</button>`:scope==='year'?`<button class="btn" data-act="gnav" data-s="year" data-d="-1" aria-label="Anterior">${ic('cl')}</button><button class="btn" data-act="gnav" data-s="year" data-d="0">Este ano</button><button class="btn" data-act="gnav" data-s="year" data-d="1" aria-label="Próximo">${ic('cr')}</button>`:`<div class="seg">${[['all','Todas'],['open','Em andamento'],['done','Alcançadas']].map(([k,l])=>`<button class="${f===k?'on':''}" data-act="gfilter" data-id="${k}">${l}</button>`).join('')}</div>`;
  const title=scope==='week'?'Metas semanais.':scope==='month'?'Metas mensais.':scope==='year'?'Metas anuais.':'Vida, <em>em progresso</em>.';
  const sub=scope==='week'?'Semana de '+dShort(UI.gwCur||wkStart(t0)):scope==='month'?dMon(UI.gmCur||monthStart(t0)):scope==='year'?yStart.slice(0,4):`${S.goals.length} metas · ${S.goals.filter(g=>goalProg(g).complete).length} alcançadas`;
  const ds={scope:scope==='all'?'':scope,anchor:scope==='week'?(UI.gwCur||wkStart(t0)):scope==='month'?(UI.gmCur||monthStart(t0)):scope==='year'?yStart:t0};
  const attr=`data-scope="${ds.scope}" data-anchor="${ds.anchor}"`;
  let body;
  if(scope==='all'){
    const grp=[['week','Esta semana'],['month','Este mês'],['quarter','Trimestres'],['year','Ano'],['','Sem período']];
    body=grp.map(([s,l])=>{const gs=L.filter(g=>(g.scope||'')===s);return gs.length?`<div class="lbl" style="margin:22px 0 10px">${l}</div><div class="grid3" style="grid-template-columns:repeat(auto-fill,minmax(320px,1fr))">${gs.map(g=>goalCard(g)).join('')}</div>`:''}).join('');
  }else body=`<div class="grid3" style="grid-template-columns:repeat(auto-fill,minmax(320px,1fr))">${L.map(g=>goalCard(g,{noPeriod:1})).join('')}</div>`;
  if(!L.length)body=`<div class="card">${empty('Nenhuma meta aqui ainda','Exemplos: correr 40 km no mês, ler 2 livros, guardar R$500.',plusBtn('new-goal','Nova meta',attr))}</div>`;
  return `<div class="page">${head(title,sub,(scope==='all'?`<a class="btn" href="#glance">${ic('sparkle')}Vida em resumo</a>`:'')+nav+`<button class="btn pri" data-act="new-goal" ${attr}>${ic('plus')}Nova meta</button>`)}${body}</div>`;
}

export { viewGoals };
