// utils
import { S } from '../data/store.js';

const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>'x'+Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3);
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addDays=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return iso(d)};
const addMonths=(s,n)=>{const d=parse(s),day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(day,last));return iso(d)};
const today=()=>iso(new Date());
const diffDays=(a,b)=>Math.round((parse(a)-parse(b))/864e5);
const dow=s=>parse(s).getDay();
const monStart=s=>addDays(s,-((dow(s)+6)%7));
const wkStart=s=>addDays(s,-((dow(s)-S.settings.weekStart+7)%7));
const monthStart=s=>s.slice(0,8)+'01';
const monthEnd=s=>iso(new Date(parse(s).getFullYear(),parse(s).getMonth()+1,0));
const mins=t=>{const [h,m]=String(t||'0:0').split(':').map(Number);return (h||0)*60+(m||0)};
const hhmm=m=>`${pad(Math.floor(Math.max(0,Math.min(1439,m))/60))}:${pad(Math.max(0,Math.min(1439,m))%60)}`;
const nowMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
const LOC='pt-BR';
const cap=x=>x.charAt(0).toUpperCase()+x.slice(1);
// pt-BR dates without abbreviation dots, first letter capitalized ("Qui, 3 de dez").
const fmtD=(s,o)=>cap(parse(s).toLocaleDateString(LOC,o).replace(/\./g,''));
const dLong=s=>fmtD(s,{weekday:'long',month:'long',day:'numeric'});
const dShort=s=>fmtD(s,{month:'short',day:'numeric'});
const dMon=s=>fmtD(s,{month:'long',year:'numeric'});
const relD=s=>{if(!s)return'';const n=diffDays(s,today());return n===0?'Hoje':n===1?'Amanhã':n===-1?'Ontem':fmtD(s,{weekday:'short',month:'short',day:'numeric'})};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const WD=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const WD3=WD.map(w=>w.slice(0,3));
const orderedDays=()=>[0,1,2,3,4,5,6].map(i=>(i+S.settings.weekStart)%7);
const dur=e=>{const m=mins(e.end)-mins(e.start);return m>0?m:30};
const fmtDur=m=>m>=60?`${Math.floor(m/60)}h${m%60?` ${m%60}m`:''}`:`${m}m`;

export { $, $$, esc, uid, pad, iso, parse, addDays, addMonths, today, diffDays, dow, monStart, wkStart, monthStart, monthEnd, mins, hhmm, nowMin, LOC, fmtD, dLong, dShort, dMon, relD, clamp, WD, WD3, orderedDays, dur, fmtDur };
