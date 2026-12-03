// search
import { overlay, springIn } from './overlays.js';
import { ic } from '../core/icons.js';
import { S, UI, saveUI } from '../data/store.js';
import { $, dShort, esc, relD } from '../core/utils.js';
import { PRI, STAT } from '../core/constants.js';
import { openEvent, openGoal, openTask } from './sheets.js';
import { go } from '../app/shell.js';
import { mkOcc } from '../data/recurrence.js';
import { goalProg } from '../data/progress.js';

function openSearch(){
  const st={q:'',area:'',project:'',status:'',pri:'',tag:'',date:'',sel:0};
  const o=overlay(`<div class="cmd" role="dialog" aria-label="Buscar"><div class="cmd-i">${ic('search')}<input id="q" placeholder="Buscar tarefas, projetos, eventos, metas, notas…" autocomplete="off" aria-label="Buscar"><span class="chip">esc</span></div><div class="cmd-f"><select data-f="area" aria-label="Área"><option value="">Qualquer área</option>${S.areas.map(a=>`<option value="${a.id}">${esc(a.name)}</option>`).join('')}</select><select data-f="project" aria-label="Projeto"><option value="">Qualquer projeto</option>${S.projects.map(a=>`<option value="${a.id}">${esc(a.name)}</option>`).join('')}</select><select data-f="status" aria-label="Status"><option value="">Qualquer status</option>${Object.entries(STAT).map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select><select data-f="pri" aria-label="Prioridade"><option value="">Qualquer prioridade</option>${PRI.slice(1).map((p,i)=>`<option value="${i+1}">${p}+</option>`).join('')}</select><input data-f="tag" placeholder="#tag" aria-label="Tag" style="width:90px"><input type="date" data-f="date" aria-label="Data"></div><div class="cmd-r" id="res"></div></div>`);
  const root=o.el,res=$('#res',root);let list=[];
  const anyF=()=>st.area||st.project||st.status||st.pri||st.tag||st.date;
  function run(){
    const q=st.q.trim().toLowerCase(),has=s=>!q||String(s||'').toLowerCase().includes(q),out=[];
    const fi=x=>(!st.area||x.areaId===st.area)&&(!st.project||x.projectId===st.project);
    for(const t of S.tasks){if(!fi(t))continue;if(st.status&&t.status!==st.status)continue;if(st.pri&&t.priority<+st.pri)continue;if(st.tag&&!(t.tags||[]).some(g=>g.toLowerCase().includes(st.tag.replace('#','').toLowerCase())))continue;if(st.date&&t.date!==st.date&&t.due!==st.date)continue;if(has(t.title+' '+t.desc+' '+(t.tags||[]).join(' ')+' '+t.notes))out.push({k:'Tarefa',i:'list',t:t.title,s:t.date?relD(t.date):STAT[t.status],fn:()=>openTask(t)})}
    if(!st.status&&!st.pri){
      for(const p of S.projects){if(!fi({areaId:p.areaId,projectId:p.id})||st.tag||st.date)continue;if(has(p.name+' '+p.desc))out.push({k:'Projeto',i:'folder',t:p.name,s:p.status,fn:()=>go('project-'+p.id)})}
      for(const e of S.events){if(!fi(e)||st.tag)continue;if(st.date&&e.date!==st.date)continue;if(has(e.title+' '+e.desc+' '+e.location+' '+e.notes))out.push({k:'Evento',i:'calendar',t:e.title,s:dShort(e.date)+(e.rec?' · repete':''),fn:()=>openEvent(mkOcc(e,e.date,null))})}
      for(const g of S.goals){if(!fi(g)||st.tag||st.date)continue;if(has(g.title+' '+g.desc))out.push({k:'Meta',i:'target',t:g.title,s:goalProg(g).label,fn:()=>openGoal(g)})}
      for(const n of S.notes){if(!fi(n)||st.date)continue;if(st.tag&&!(n.tags||[]).some(g=>g.toLowerCase().includes(st.tag.replace('#','').toLowerCase())))continue;if(has(n.title+' '+n.body+' '+(n.tags||[]).join(' ')))out.push({k:'Nota',i:'note',t:n.title,s:'Nota',fn:()=>{UI.noteSel=n.id;saveUI();go('notes')}})}
    }
    list=(q||anyF())?out.slice(0,40):[];st.sel=0;draw();
  }
  function draw(){
    res.innerHTML=list.length?list.map((r,i)=>`<button class="res ${i===st.sel?'on':''}" data-i="${i}">${ic(r.i)}<span>${esc(r.t)}</span><small>${r.k} · ${esc(r.s)}</small></button>`).join(''):`<div class="empty">${(st.q||anyF())?'Nenhum resultado':'Comece a digitar para buscar'}</div>`;
  }
  const pick=i=>{const r=list[i];if(!r)return;o.close();r.fn()};
  root.addEventListener('input',e=>{if(e.target.id==='q'){st.q=e.target.value;run()}else if(e.target.dataset.f==='tag'){st.tag=e.target.value;run()}});
  root.addEventListener('change',e=>{const f=e.target.dataset.f;if(f){st[f]=e.target.value;run()}});
  root.addEventListener('click',e=>{const b=e.target.closest('.res');if(b)pick(+b.dataset.i)});
  root.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();st.sel=Math.min(list.length-1,st.sel+1);draw();$('.res.on',root)&&$('.res.on',root).scrollIntoView({block:'nearest'})}else if(e.key==='ArrowUp'){e.preventDefault();st.sel=Math.max(0,st.sel-1);draw();$('.res.on',root)&&$('.res.on',root).scrollIntoView({block:'nearest'})}else if(e.key==='Enter'&&e.target.id==='q'){e.preventDefault();pick(st.sel)}});
  const cmd=$('.cmd',root);springIn(cmd,null);draw();$('#q',root).focus();
}

export { openSearch };
