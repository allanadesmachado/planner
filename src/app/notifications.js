// notifications
import { toast } from '../ui/overlays.js';
import { render } from './shell.js';
import { iso, mins } from '../core/utils.js';
import { eventsOn } from '../data/recurrence.js';
import { S } from '../data/store.js';
import { isOpen } from '../data/lookups.js';

const notified=new Set();
function notify(title,body){try{if('Notification' in window&&Notification.permission==='granted')new Notification(title,{body})}catch(e){}}
async function askNotify(){
  if(!('Notification' in window)){toast('This browser does not support notifications');return 'unsupported'}
  try{const p=await Notification.requestPermission();toast(p==='granted'?'Reminders enabled':'Notifications are blocked in this browser');render();return p}catch(e){toast('Could not ask for notification permission');return 'denied'}
}
function checkReminders(){
  const now=new Date(),t0=iso(now),nm=now.getHours()*60+now.getMinutes();
  const fire=(key,title,body)=>{if(notified.has(key))return;notified.add(key);toast(`${title} · ${body}`,{ms:8000});notify(title,body)};
  for(const e of eventsOn(t0)){if(e.reminder==null||e.allDay)continue;const at=mins(e.start)-e.reminder;if(nm>=at&&nm<at+3&&nm<=mins(e.start))fire(e.key+t0+e.reminder,e.title,e.reminder?`Starts in ${e.reminder} min at ${e.start}`:`Starting now (${e.start})`)}
  for(const t of S.tasks){if(t.reminder==null||!t.start||!isOpen(t)||t.date!==t0||t.eventId)continue;const at=mins(t.start)-t.reminder;if(nm>=at&&nm<at+3&&nm<=mins(t.start))fire(t.id+t0,t.title,`Task at ${t.start}`)}
}

export { notified, notify, askNotify, checkReminders };
