// recurrence form helpers · form engine
import { NEUTRAL } from '../core/constants.js';
import { ds } from '../app/actions.js';
import { $, $$, WD3, dow, esc, orderedDays, uid } from '../core/utils.js';
import { PALETTE, PNAME } from '../core/constants.js';
import { ic } from '../core/icons.js';
import { taskOf } from '../data/lookups.js';
import { S } from '../data/store.js';
import { originNow, overlay, springIn } from './overlays.js';

function recToVals(rec,date){
  if(!rec)return{rep:'none',repDays:[],repEvery:1,repUnit:'weekly',repUntil:''};
  const k=rec.interval||1;let rep='custom';
  if(rec.freq==='weekdays')rep='weekdays';
  else if(rec.freq==='daily'&&k===1)rep='daily';
  else if(rec.freq==='weekly'&&k===1){const ds=rec.days||[];rep=(!ds.length||(ds.length===1&&date&&ds[0]===dow(date)))?'weekly':'days'}
  else if(rec.freq==='monthly'&&k===1)rep='monthly';
  else if(rec.freq==='yearly'&&k===1)rep='yearly';
  return{rep,repDays:(rec.days||[]).slice(),repEvery:k,repUnit:rec.freq==='weekdays'?'daily':rec.freq,repUntil:rec.until||''};
}
function valsToRec(v){
  const until=v.repUntil||null,d=v.date,wd=d?dow(d):new Date().getDay();
  switch(v.rep){
    case 'none':return null;
    case 'daily':return{freq:'daily',interval:1,until};
    case 'weekdays':return{freq:'weekdays',interval:1,until};
    case 'weekly':return{freq:'weekly',interval:1,days:[wd],until};
    case 'days':return{freq:'weekly',interval:1,days:v.repDays.length?v.repDays.slice():[wd],until};
    case 'monthly':return{freq:'monthly',interval:1,until};
    case 'yearly':return{freq:'yearly',interval:1,until};
    default:{const u=v.repUnit||'weekly';return{freq:u,interval:Math.max(1,+v.repEvery||1),days:u==='weekly'?(v.repDays.length?v.repDays.slice():[wd]):undefined,until}}
  }
}
const repFields=()=>[
  {k:'rep',t:'sel',l:'Repetir',opts:()=>[['none','Nunca'],['daily','Todo dia'],['weekdays','Todo dia útil'],['weekly','Toda semana'],['days','Dias selecionados'],['monthly','Todo mês'],['yearly','Todo ano'],['custom','Personalizar…']]},
  {k:'repDays',t:'multi',l:'Em',opts:()=>orderedDays().map(d=>[d,WD3[d]]),num:true,show:v=>v.rep==='days'||(v.rep==='custom'&&v.repUnit==='weekly')},
  {k:'repEvery',t:'num',l:'A cada',min:1,show:v=>v.rep==='custom'},
  {k:'repUnit',t:'sel',l:'Unidade',opts:()=>[['daily','dias'],['weekly','semanas'],['monthly','meses']],show:v=>v.rep==='custom'},
  {k:'repUntil',t:'date',l:'Termina',show:v=>v.rep!=='none'}
];


/* ---- form engine ---- */
const optsHTML=(opts,cur)=>opts.map(([v,l])=>`<option value="${esc(v)}" ${String(v)===String(cur==null?'':cur)?'selected':''}>${esc(l)}</option>`).join('');
function fieldHTML(f,v){
  const val=v[f.k];let c='';
  switch(f.t){
    case 'text':c=`<input class="in" data-k="${f.k}" value="${esc(val)}" placeholder="${esc(f.ph||'')}" autocomplete="off">`;break;
    case 'area':c=`<textarea class="in" data-k="${f.k}" rows="${f.rows||3}" placeholder="${esc(f.ph||'')}">${esc(val)}</textarea>`;break;
    case 'date':c=`<input type="date" class="in" data-k="${f.k}" value="${esc(val||'')}">`;break;
    case 'time':c=`<input type="time" class="in" data-k="${f.k}" value="${esc(val||'')}" step="300">`;break;
    case 'num':c=`<input type="number" class="in" data-k="${f.k}" value="${val===''||val==null?'':val}" ${f.min!=null?`min="${f.min}"`:''} step="${f.step||1}" style="max-width:110px">`;break;
    case 'sel':c=`<select class="in" data-k="${f.k}">${optsHTML(f.opts(v),val)}</select>`;break;
    case 'tog':c=`<label class="tg"><input type="checkbox" data-k="${f.k}" ${val?'checked':''}><i></i></label>`;break;
    case 'col':c=`<div class="sw" data-sw="${f.k}">${PALETTE.map((p,i)=>`<button type="button" class="swb ${String(val).toLowerCase()===p.toLowerCase()?'on':''}" style="--c:${p}" data-c="${p}" title="${PNAME[i]}"></button>`).join('')}<label class="swb custom ${PALETTE.some(p=>p.toLowerCase()===String(val).toLowerCase())?'':'on'}" style="--c:${esc(val)}" title="Cor personalizada"><input type="color" data-k="${f.k}" value="${/^#[0-9a-f]{6}$/i.test(val)?val:'#E098AC'}"></label></div>`;break;
    case 'multi':case 'one':{
      const arr=f.t==='multi'?(val||[]):[val];
      c=`<div class="sw" style="justify-content:flex-start;gap:6px" data-mv="${f.k}">${f.opts(v).map(([ov,ol])=>`<button type="button" class="opt ${arr.map(String).includes(String(ov))?'on':''}" data-o="${esc(ov)}">${f.raw?ol:esc(ol)}</button>`).join('')}</div>`;break}
    case 'cl':c=`<div class="cls">${(val||[]).map((x,i)=>`<div class="cli"><button type="button" class="ck sq ${x.done?'on':''}" data-clt="${i}">${ic('check')}</button><input class="bare" data-cli="${i}" value="${esc(x.t)}" placeholder="Item"><button type="button" class="ibtn" data-clr="${i}" style="width:24px;height:24px">${ic('x')}</button></div>`).join('')}<button type="button" class="mini" data-cla="1" style="align-self:flex-start">${ic('plus')} Adicionar item</button></div>`;break;
    case 'tags':c=`<div class="sw" style="justify-content:flex-start;gap:6px;align-items:center">${(val||[]).map((t,i)=>`<span class="chip">#${esc(t)}<button type="button" data-tgr="${i}" style="display:grid">${ic('x')}</button></span>`).join('')}<input class="bare" data-tgi="1" placeholder="Adicionar tag…" style="width:110px;height:26px"></div>`;break;
    case 'rows':c=`<div class="rws">${(val||[]).map((r,i)=>`<div class="rw">${f.cols.map(cc=>cc.t==='ck'?`<button type="button" class="ck ${r[cc.c]?'on':''}" data-rwt="${i}:${cc.c}">${ic('check')}</button>`:`<input class="in" type="${cc.t||'text'}" data-rw="${i}:${cc.c}" value="${esc(r[cc.c]||'')}" placeholder="${esc(cc.ph||'')}" style="${cc.w?'max-width:'+cc.w:''}">`).join('')}<button type="button" class="ibtn" data-rwr="${i}" style="width:26px;height:26px;flex:none">${ic('x')}</button></div>`).join('')}<button type="button" class="mini" data-rwa="1" style="align-self:flex-start">${ic('plus')} ${esc(f.add||'Adicionar')}</button></div>`;break;
    case 'tpick':{
      const sel=(val||[]).map(taskOf).filter(Boolean),rest=S.tasks.filter(t=>t.status!=='archived'&&!(val||[]).includes(t.id));
      c=`<div class="cls">${sel.map(t=>`<div class="cli"><span class="ck sq ${t.status==='done'?'on':''}">${ic('check')}</span><span style="flex:1;min-width:0" class="${t.status==='done'?'muted':''}">${esc(t.title)}</span><button type="button" class="ibtn" data-tpr="${t.id}" style="width:24px;height:24px">${ic('x')}</button></div>`).join('')||'<span class="muted sm">Nenhuma tarefa vinculada ainda.</span>'}<select class="in" data-tpa="1" style="background:var(--surface);border-color:var(--line2);margin-top:4px"><option value="">Vincular tarefa…</option>${rest.map(t=>`<option value="${t.id}">${esc(t.title)}</option>`).join('')}</select></div>`;break}
    case 'html':c=f.html(v);break;
  }
  const stacked=f.col1||['area','cl','rows','tpick','multi','tags','one'].includes(f.t);
  return `<div class="fr ${stacked?'col1':''}" data-f="${f.k}" ${f.show&&!f.show(v)?'hidden':''}>${f.l?`<label class="l">${esc(f.l)}</label>`:''}<div class="v">${c}</div></div>`;
}
function openSheet(cfg){
  const v=cfg.vals,fields=cfg.groups.flat(),fmap={};fields.forEach(f=>fmap[f.k]=f);
  const tabs=cfg.tabs?`<div class="tabs">${cfg.tabs.items.map(([k,l])=>`<button type="button" data-tab="${k}" class="${k===cfg.tabs.cur?'on':''}">${esc(l)}</button>`).join('')}</div>`:'';
  const html=`<div class="sheet ${cfg.wide?'wide':''}" role="dialog" aria-modal="true" aria-label="${esc(cfg.label||'Editar')}">
    <div class="sh-h">${tabs}<div class="sh-t">${cfg.dot?`<span class="dot" style="--c:${esc(v[cfg.dot]||NEUTRAL)}"></span>`:''}<input id="sh-title" data-k="${cfg.titleKey||'title'}" value="${esc(v[cfg.titleKey||'title'])}" placeholder="${esc(cfg.ph||'Título')}" autocomplete="off"></div></div>
    <div class="sh-b">${cfg.groups.map(g=>`<div class="grp">${g.map(f=>fieldHTML(f,v)).join('')}</div>`).join('')}${cfg.foot||''}</div>
    <div class="sh-f">${cfg.onDelete?`<button type="button" class="btn dng ghost" data-sh="del">${ic('trash')}Excluir</button>`:''}<span class="sp"></span>${(cfg.extra||[]).map((x,i)=>`<button type="button" class="btn ${x.cls||''}" data-sx="${i}">${x.i?ic(x.i):''}${esc(x.l)}</button>`).join('')}<button type="button" class="btn" data-sh="cancel">Cancelar</button><button type="button" class="btn pri" data-sh="save">${esc(cfg.saveLabel||'Salvar')}</button></div></div>`;
  const o=overlay(html);const root=o.el,sheet=$('.sheet',root);
  const api={close:()=>o.close(),vals:v,
    set(k,val){v[k]=val;const f=fmap[k],row=$(`[data-f="${k}"]`,root);if(f&&(f.t==='col'||f.t==='multi'||f.t==='one')){api.redraw(k)}else{const inp=row&&$('[data-k]',row);if(inp){if(inp.type==='checkbox')inp.checked=!!val;else inp.value=val==null?'':val}}refresh(k)},
    redraw(k){const f=fmap[k],row=$(`[data-f="${k}"]`,root);if(f&&row)row.outerHTML=fieldHTML(f,v)}};
  function refresh(except){
    fields.forEach(f=>{
      const row=$(`[data-f="${f.k}"]`,root);if(!row)return;
      if(f.show)row.hidden=!f.show(v);
      if(f.k!==except){
        if(f.t==='sel'&&typeof f.opts==='function'){const s=$('select',row);const nv=String(v[f.k]==null?'':v[f.k]);s.innerHTML=optsHTML(f.opts(v),v[f.k]);if(s.value!==nv&&!f.opts(v).some(([x])=>String(x)===nv)){v[f.k]=f.nul?null:'';s.value=''}}
        if((f.t==='multi'||f.t==='one')&&f.dyn)row.outerHTML=fieldHTML(f,v);
      }
    });
    if(cfg.dot){const d=$('.sh-t .dot',root);if(d)d.style.setProperty('--c',v[cfg.dot]||NEUTRAL)}
  }
  const coerce=(f,raw)=>{if(f&&f.num)return raw===''?(f.nul?null:''):+raw;if(f&&f.nul&&raw==='')return null;return raw};
  root.addEventListener('input',e=>{
    const t=e.target,k=t.dataset.k;
    if(k&&t.type!=='checkbox'&&t.tagName!=='SELECT'){
      v[k]=t.type==='number'?(t.value===''?'':+t.value):t.value;
      if(t.type==='color'){$$('.swb',$(`[data-sw="${k}"]`,root)).forEach(b=>b.classList.remove('on'));t.parentElement.classList.add('on');t.parentElement.style.setProperty('--c',t.value);refresh(k)}
    }
    if(t.dataset.cli!=null){const arr=v[t.closest('[data-f]').dataset.f];arr[+t.dataset.cli].t=t.value}
    if(t.dataset.rw){const [i,c]=t.dataset.rw.split(':');v[t.closest('[data-f]').dataset.f][+i][c]=t.value}
  });
  root.addEventListener('change',e=>{
    const t=e.target,k=t.dataset.k;
    if(k){
      const f=fmap[k];v[k]=t.type==='checkbox'?t.checked:t.type==='number'?(t.value===''?'':+t.value):coerce(f,t.value);
      if(cfg.onChange)cfg.onChange(k,v,api);refresh(k);
    }
    if(t.dataset.tpa&&t.value){const fk=t.closest('[data-f]').dataset.f;v[fk].push(t.value);api.redraw(fk)}
    if(t.dataset.rw){const [i,c]=t.dataset.rw.split(':');v[t.closest('[data-f]').dataset.f][+i][c]=t.value}
  });
  root.addEventListener('keydown',e=>{
    const t=e.target;
    if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();doSave();return}
    if(e.key==='Enter'&&t.id==='sh-title'){e.preventDefault();doSave();return}
    if(t.dataset.cli!=null&&e.key==='Enter'){e.preventDefault();const fk=t.closest('[data-f]').dataset.f;v[fk].push({id:uid(),t:'',done:false});api.redraw(fk);const ins=$$('[data-cli]',$(`[data-f="${fk}"]`,root));ins[ins.length-1].focus()}
    if(t.dataset.tgi&&(e.key==='Enter'||e.key===',')){e.preventDefault();const fk=t.closest('[data-f]').dataset.f,val=t.value.trim().replace(/^#/,'');if(val&&!v[fk].includes(val)){v[fk].push(val);api.redraw(fk);$('[data-tgi]',$(`[data-f="${fk}"]`,root)).focus()}}
  });
  root.addEventListener('click',async e=>{
    const t=e.target;const fr=t.closest('[data-f]');const fk=fr&&fr.dataset.f;
    let b;
    if((b=t.closest('[data-c]'))){const k=b.closest('[data-sw]').dataset.sw;v[k]=b.dataset.c;$$('.swb',b.parentElement).forEach(x=>x.classList.remove('on'));b.classList.add('on');refresh(k);if(cfg.onChange)cfg.onChange(k,v,api);return}
    if((b=t.closest('[data-o]'))){const k=b.closest('[data-mv]').dataset.mv,f=fmap[k],raw=b.dataset.o;
      if(f.t==='multi'){const val=f.num?+raw:raw,i=v[k].findIndex(x=>String(x)===String(val));if(i>=0)v[k].splice(i,1);else v[k].push(val);b.classList.toggle('on')}
      else{v[k]=f.num?+raw:raw;$$('.opt',b.parentElement).forEach(x=>x.classList.toggle('on',x===b))}
      if(cfg.onChange)cfg.onChange(k,v,api);refresh(k);return}
    if((b=t.closest('[data-clt]'))){const it=v[fk][+b.dataset.clt];it.done=!it.done;api.redraw(fk);return}
    if((b=t.closest('[data-clr]'))){v[fk].splice(+b.dataset.clr,1);api.redraw(fk);return}
    if(t.closest('[data-cla]')){v[fk].push({id:uid(),t:'',done:false});api.redraw(fk);const ins=$$('[data-cli]',$(`[data-f="${fk}"]`,root));ins[ins.length-1].focus();return}
    if((b=t.closest('[data-tgr]'))){v[fk].splice(+b.dataset.tgr,1);api.redraw(fk);return}
    if((b=t.closest('[data-tpr]'))){v[fk]=v[fk].filter(i=>i!==b.dataset.tpr);api.redraw(fk);return}
    if((b=t.closest('[data-rwt]'))){const [i,c]=b.dataset.rwt.split(':');const r=v[fk][+i];r[c]=!r[c];b.classList.toggle('on',r[c]);return}
    if((b=t.closest('[data-rwr]'))){v[fk].splice(+b.dataset.rwr,1);api.redraw(fk);return}
    if(t.closest('[data-rwa]')){const f=fmap[fk];const r={id:uid()};f.cols.forEach(c=>r[c.c]=c.c==='done'?false:'');v[fk].push(r);api.redraw(fk);const ins=$$('.rw',$(`[data-f="${fk}"]`,root));const last=ins[ins.length-1];const inp=last&&$('input',last);if(inp)inp.focus();return}
    if((b=t.closest('[data-tab]'))){const k=b.dataset.tab;if(k!==cfg.tabs.cur){const keep=v[cfg.titleKey||'title'];o.close();cfg.tabs.on(k,keep)}return}
    if((b=t.closest('[data-sx]'))){const x=cfg.extra[+b.dataset.sx];x.fn(v,api);return}
    if((b=t.closest('[data-sh]'))){
      if(b.dataset.sh==='cancel')o.close();
      if(b.dataset.sh==='save')doSave();
      if(b.dataset.sh==='del'){const r=await cfg.onDelete(v,api);if(r!==false)o.close()}
    }
  });
  let saving=false;
  async function doSave(){
    if(saving)return;saving=true;
    try{const r=await cfg.onSave(v,api);if(r!==false){if(cfg.after)cfg.after();o.close()}}finally{saving=false}
  }
  refresh();
  if(!cfg.noAnim)springIn(sheet,cfg.origin===undefined?originNow():cfg.origin);
  const ti=$('#sh-title',root);if(ti&&!cfg.noFocus)setTimeout(()=>{ti.focus();ti.setSelectionRange(ti.value.length,ti.value.length)},60);
  return o;
}

export { recToVals, valsToRec, repFields, optsHTML, fieldHTML, openSheet };
