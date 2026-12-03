// notes
import { dShort, esc } from '../core/utils.js';
import { S, UI } from '../data/store.js';
import { areaOf, noteOf, projOf } from '../data/lookups.js';
import { chipArea, chipProj, empty, head, plusBtn } from '../app/shell.js';
import { ic } from '../core/icons.js';

function md(src){
  const lines=esc(src).split('\n');let out='',inL=false;
  const inl=t=>t.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\*(.+?)\*/g,'<i>$1</i>').replace(/`(.+?)`/g,'<code>$1</code>');
  for(const l of lines){let m;
    if((m=l.match(/^#{1,3}\s+(.*)/))){if(inL){out+='</ul>';inL=false}out+=`<h3>${inl(m[1])}</h3>`}
    else if((m=l.match(/^\s*[-*]\s+(.*)/))){if(!inL){out+='<ul>';inL=true}out+=`<li>${inl(m[1])}</li>`}
    else{if(inL){out+='</ul>';inL=false}if(l.trim())out+=`<p>${inl(l)}</p>`}}
  return out+(inL?'</ul>':'');
}
function viewNotes(){
  const q=(UI.nq||'').toLowerCase();
  const L=S.notes.filter(n=>!q||(n.title+' '+n.body+' '+(n.tags||[]).join(' ')).toLowerCase().includes(q));
  let n=noteOf(UI.noteSel);if(!n)n=L[0]||null;
  const ed=n?`<div style="padding:20px 24px;display:flex;flex-direction:column;gap:12px;min-width:0"><input class="bare" data-note="title" data-id="${n.id}" value="${esc(n.title)}" style="font:600 26px/1.15 var(--sans)" aria-label="Título da nota">
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${chipProj(projOf(n.projectId))}${chipArea(areaOf(n.areaId))}${(n.tags||[]).map(t=>`<span class="chip">#${esc(t)}</span>`).join('')}<span class="xs muted">Criado ${esc(dShort(n.created))} · atualizada ${esc(dShort(n.updated))}</span><span style="flex:1"></span><div class="seg"><button class="${UI.npv?'':'on'}" data-act="npv" data-id="0">Write</button><button class="${UI.npv?'on':''}" data-act="npv" data-id="1">Preview</button></div><button class="btn sm" data-act="open-note" data-id="${n.id}">Details</button></div>
    ${UI.npv?`<div class="md" style="min-height:300px">${md(n.body)||'<span class="muted">Nada para visualizar ainda.</span>'}</div>`:`<textarea class="in" data-note="body" data-id="${n.id}" style="min-height:360px;border:0;padding:0;box-shadow:none;background:transparent;font-size:15px;line-height:1.6" placeholder="Escreva em Markdown. # Título, - lista, **negrito**, *itálico*" aria-label="Texto da nota">${esc(n.body)}</textarea>`}</div>`:`<div style="display:grid;place-items:center">${empty('Nenhuma nota ainda','Notas podem pertencer a projetos, áreas, metas e eventos.',plusBtn('new-note','Nova nota'))}</div>`;
  return `<div class="page">${head('Notas.',`${S.notes.length} nota${S.notes.length===1?'':'s'}`,`<button class="btn pri" data-act="new-note">${ic('plus')}Nova nota</button>`)}
  <div class="split"><div class="l"><div style="padding:10px"><input class="in" data-nq="1" value="${esc(UI.nq||'')}" placeholder="Buscar notas…" aria-label="Buscar notas"></div>${L.map(x=>`<button class="nrow ${n&&n.id===x.id?'on':''}" data-act="note-sel" data-id="${x.id}"><b>${esc(x.title)}</b><span class="xs muted" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc((x.body||'').replace(/[#*\-`]/g,'').slice(0,70))||'Nota vazia'}</span></button>`).join('')||'<div class="empty">Nenhum resultado</div>'}</div>${ed}</div></div>`;
}

export { md, viewNotes };
