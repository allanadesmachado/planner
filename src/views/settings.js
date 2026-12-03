// settings pages
import { head } from '../app/shell.js';
import { esc } from '../core/utils.js';
import { S } from '../data/store.js';
import { ic } from '../core/icons.js';
import { statusText } from '../data/sync.js';
import { ACCENTS, PALETTE, PNAME } from '../core/constants.js';

function viewPrefs(){
  setTimeout(loadTemplates,0);
  const np='Notification' in window?Notification.permission:'unsupported';
  return `<div class="page" style="max-width:760px">${head('Configurações.','Tudo é salvo enquanto você digita.','')}
  <div class="card stack" style="gap:18px"><div><div class="lbl" style="margin-bottom:6px">Seu nome</div><input class="in" data-set="name" value="${esc(S.settings.name)}" aria-label="Seu nome"></div>
  <div><div class="lbl" style="margin-bottom:6px">A semana começa no</div><select class="in" data-set="weekStart" style="width:auto"><option value="0" ${S.settings.weekStart===0?'selected':''}>Domingo</option><option value="1" ${S.settings.weekStart===1?'selected':''}>Segunda</option></select></div>
  <div><div class="lbl" style="margin-bottom:6px">Lembretes</div><div class="muted sm" style="margin-bottom:8px">Os lembretes aparecem como mensagem no app enquanto ele está aberto${np==='granted'?', e como notificações do navegador':''}. ${np==='unsupported'?'Este navegador não suporta notificações.':np==='denied'?'As notificações estão bloqueadas nas configurações do navegador.':''}</div>${np==='default'?`<button class="btn" data-act="ask-notify">${ic('bell')}Ativar notificações do navegador</button>`:np==='granted'?`<span class="chip c" style="--c:var(--ok)">Notificações do navegador ativadas</span>`:''}</div></div>
  <div class="card stack" style="gap:12px;margin-top:18px"><div class="lbl">Seus dados</div><div class="muted sm">${statusText()}. Os dados ficam guardados neste navegador e são salvos no banco de dados do Planner sempre que o servidor está rodando, então acompanham você entre dispositivos.</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="export">${ic('copy')}Copiar backup</button><button class="btn" data-act="import">Restaurar backup</button><button class="btn dng" data-act="clear-tasks">${ic('trash')}Excluir todas as tarefas</button><button class="btn dng" data-act="clear-all">Começar do zero</button><button class="btn dng" data-act="reset">Voltar às áreas padrão</button></div><div id="bk"></div></div>
  <div class="card stack" style="gap:12px;margin-top:18px"><div class="lbl">Modelos de plano</div><div class="muted sm">Planos prontos para somar ao seu planner com um toque. Nada do que você já tem é apagado.</div><div id="tpls" class="stack" style="gap:8px"><div class="muted sm">Carregando…</div></div></div></div>`;
}
/** Fills the "Modelos de plano" card from planos/index.json (served next to the app). */
function loadTemplates(){
  const box=document.getElementById('tpls');if(!box||box.dataset.loaded)return;box.dataset.loaded='1';
  fetch('./planos/index.json',{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject()).then(list=>{
    const el=document.getElementById('tpls');if(!el)return;
    el.innerHTML=list.length?list.map(t=>`<div class="cli" style="justify-content:space-between;gap:12px;flex-wrap:wrap"><div style="flex:1;min-width:200px"><b style="font-weight:500">${esc(t.title)}</b><div class="xs muted">${esc(t.desc||'')}</div></div><button class="btn sm pri" data-act="tpl-import" data-file="${esc(t.file)}">${ic('plus')}Adicionar ao planner</button></div>`).join(''):'<div class="muted sm">Nenhum modelo disponível.</div>';
  }).catch(()=>{const el=document.getElementById('tpls');if(el)el.innerHTML='<div class="muted sm">Os modelos não estão disponíveis nesta versão.</div>'});
}
function viewLook(){
  return `<div class="page" style="max-width:760px">${head('Aparência.','Deixe com a sua cara.','')}
  <div class="card stack" style="gap:20px"><div><div class="lbl" style="margin-bottom:8px">Cor de destaque</div><div class="sw" style="justify-content:flex-start">${ACCENTS.map(c=>`<button class="swb ${S.settings.accent===c?'on':''}" style="--c:${c}" data-act="accent" data-id="${c}" aria-label="Accent ${c}"></button>`).join('')}<label class="swb custom ${ACCENTS.includes(S.settings.accent)?'':'on'}" title="Personalizada"><input type="color" data-set="accent" value="${/^#[0-9a-f]{6}$/i.test(S.settings.accent)?S.settings.accent:'#68002C'}"></label></div></div>
  <div><div class="lbl" style="margin-bottom:8px">Paleta</div><div style="display:flex;gap:10px;flex-wrap:wrap">${PALETTE.map((c,i)=>`<div style="text-align:center"><div class="swb" style="--c:${c};width:40px;height:40px"></div><div class="xs muted" style="margin-top:4px">${PNAME[i]}</div></div>`).join('')}</div><div class="muted sm" style="margin-top:8px">As cores de eventos, projetos e áreas podem ser escolhidas nos próprios editores, incluindo cores personalizadas.</div></div></div></div>`;
}
function viewMe(){
  const done=S.tasks.filter(t=>t.status==='done').length;
  return `<div class="page" style="max-width:760px">${head(esc(S.settings.name||'Perfil')+'.','Seu planner em resumo.','')}
  <div class="stats"><div class="stat"><span class="lbl">Áreas</span><b>${S.areas.length}</b></div><div class="stat"><span class="lbl">Projetos</span><b>${S.projects.length}</b></div><div class="stat"><span class="lbl">Tarefas concluídas</span><b>${done}</b></div><div class="stat"><span class="lbl">Metas</span><b>${S.goals.length}</b></div></div>
  <div class="card"><div class="lbl" style="margin-bottom:6px">Nome</div><input class="in" data-set="name" value="${esc(S.settings.name)}" aria-label="Seu nome"></div></div>`;
}

export { viewPrefs, viewLook, viewMe };
