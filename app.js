(() => {
"use strict";
const DB_NAME = "daylight-local-db", DB_VERSION = 1, STORE = "tasks";
let db, tasks = [], currentView = "day", anchor = new Date(), draftSubtasks = [];
const $ = id => document.getElementById(id);
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const parseDate = s => { const [y,m,d] = s.split("-").map(Number); return new Date(y,m-1,d); };
const addDays = (d,n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const startOfWeek = d => { const x = new Date(d); x.setHours(0,0,0,0); x.setDate(x.getDate()-((x.getDay()+6)%7)); return x; };
const escapeHTML = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now()+"-"+Math.random().toString(16).slice(2));

function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:"id"});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
function getAll(){return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).getAll();r.onsuccess=()=>resolve(r.result||[]);r.onerror=()=>reject(r.error);});}
function put(item){return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).put(item);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}
function remove(id){return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}
function clearDB(){return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).clear();tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}

function occurrenceDates(task, from, to){
  const first=parseDate(task.date), result=[];
  if(first>to)return result;
  let d=new Date(Math.max(first,from)); d.setHours(0,0,0,0);
  if(task.recurrence==="none"){if(first>=from&&first<=to)result.push(first);return result;}
  if(task.recurrence==="daily"){for(let x=new Date(d);x<=to;x=addDays(x,1))if(x>=first)result.push(new Date(x));}
  if(task.recurrence==="weekdays"){for(let x=new Date(d);x<=to;x=addDays(x,1))if(x>=first&&x.getDay()!==0&&x.getDay()!==6)result.push(new Date(x));}
  if(task.recurrence==="weekly"||task.recurrence==="custom"){
    const days=task.recurrence==="custom"?(task.weekdays||[]):[first.getDay()];
    for(let x=new Date(d);x<=to;x=addDays(x,1))if(x>=first&&days.includes(x.getDay()))result.push(new Date(x));
  }
  if(task.recurrence==="monthly"){
    for(let y=first.getFullYear(),m=first.getMonth();new Date(y,m,1)<=to;y++,m++){const x=new Date(y,m,Math.min(first.getDate(),new Date(y,m+1,0).getDate()));if(x>=from&&x>=first&&x<=to)result.push(x);}
  }
  return result;
}
function occurrenceKey(task,date){return `${task.id}@${iso(date)}`;}
function isComplete(task,date){return !!task.completions?.[iso(date)];}
function period(){
  if(currentView==="day")return [new Date(anchor.getFullYear(),anchor.getMonth(),anchor.getDate()),new Date(anchor.getFullYear(),anchor.getMonth(),anchor.getDate())];
  if(currentView==="week"){const s=startOfWeek(anchor);return [s,addDays(s,6)];}
  return [new Date(anchor.getFullYear(),anchor.getMonth(),1),new Date(anchor.getFullYear(),anchor.getMonth()+1,0)];
}
function dateLabel(d){return d.toLocaleDateString(undefined,{day:"numeric",month:"short"});}
function render(){
  const [from,to]=period(), today=iso(new Date()), start=iso(from), end=iso(to);
  $("todayLabel").textContent=new Date().toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long"}).toUpperCase();
  $("periodTitle").textContent=currentView==="day"?from.toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long"}):currentView==="week"?`${dateLabel(from)} – ${dateLabel(to)}`:from.toLocaleDateString(undefined,{month:"long",year:"numeric"});
  $("listHeading").textContent=currentView==="day"?"Tasks for this day":currentView==="week"?"Tasks this week":"Tasks this month";
  const entries=[];
  tasks.forEach(t=>occurrenceDates(t,from,to).forEach(d=>entries.push({task:t,date:d})));
  entries.sort((a,b)=>a.date-b.date || a.task.title.localeCompare(b.task.title));
  const completed=entries.filter(e=>isComplete(e.task,e.date)).length, pct=entries.length?Math.round(completed/entries.length*100):0;
  $("progressText").textContent=pct+"%";$("progressBar").style.width=pct+"%";$("taskCount").textContent=`${entries.length} task${entries.length===1?"":"s"}`;
  $("taskList").innerHTML=entries.map(({task,date})=>{
    const key=iso(date),done=isComplete(task,date),subs=task.subtasks||[],subDone=subs.filter(s=>s.doneBy?.[key]).length;
    return `<article class="task-card"><div class="task-main"><input class="task-check" type="checkbox" data-action="complete" data-id="${task.id}" data-date="${key}" ${done?"checked":""} aria-label="Complete ${escapeHTML(task.title)}"><div class="task-info"><div class="task-title ${done?"done":""}">${escapeHTML(task.title)}</div><div class="task-meta">${escapeHTML(task.category||"General")} · ${dateLabel(date)}${task.recurrence!=="none"?" · Repeats "+task.recurrence:""}</div></div><div class="task-actions"><button class="text-button" data-action="edit" data-id="${task.id}" title="Edit task" aria-label="Edit task">⋯</button></div></div>${subs.length?`<ul class="subtasks">${subs.map(s=>`<li><input type="checkbox" data-action="subtask" data-id="${task.id}" data-subid="${s.id}" data-date="${key}" ${s.doneBy?.[key]?"checked":""}><span class="${s.doneBy?.[key]?"done":""}">${escapeHTML(s.title)}</span></li>`).join("")}</ul><div class="subtask-progress">${subDone} of ${subs.length} steps complete</div>`:""}${task.notes?`<div class="task-meta" style="margin:12px 0 0 33px">${escapeHTML(task.notes)}</div>`:""}</article>`;
  }).join("");
  $("emptyState").classList.toggle("hidden",entries.length>0);
}
async function refresh(){tasks=await getAll();render();}
function setTheme(theme){document.documentElement.dataset.theme=theme;localStorage.setItem("daylight-theme",theme);$("themeButton").textContent=theme==="dark"?"☀":"◐";$("themeButton").title=theme==="dark"?"Switch to light mode":"Switch to dark mode";}
function setView(v){currentView=v;document.querySelectorAll(".view-button").forEach(b=>b.classList.toggle("active",b.dataset.view===v));render();}
function showOffline(){const online=navigator.onLine;$("offlineStatus").textContent=online?"Online · data stays on this device":"Offline · your local tasks are available";}

$("taskDate").value=iso(new Date());
$("taskRecurrence").addEventListener("change",()=>{$("weekdayOptions").classList.toggle("hidden",$("taskRecurrence").value!=="custom");});
$("addSubtaskButton").addEventListener("click",()=>{const v=$("subtaskInput").value.trim();if(!v)return;draftSubtasks.push(v);$("subtaskInput").value="";$("draftSubtasks").innerHTML=draftSubtasks.map((s,i)=>`<li>${escapeHTML(s)} <button type="button" data-draft-remove="${i}" class="text-button">×</button></li>`).join("");});
$("draftSubtasks").addEventListener("click",e=>{const b=e.target.closest("[data-draft-remove]");if(b){draftSubtasks.splice(Number(b.dataset.draftRemove),1);$("draftSubtasks").innerHTML=draftSubtasks.map((s,i)=>`<li>${escapeHTML(s)} <button type="button" data-draft-remove="${i}" class="text-button">×</button></li>`).join("");}});
$("taskForm").addEventListener("submit",async e=>{e.preventDefault();const recurrence=$("taskRecurrence").value;const weekdays=[...document.querySelectorAll("#weekdayOptions input:checked")].map(x=>Number(x.value));if(recurrence==="custom"&&!weekdays.length){alert("Choose at least one day for a custom weekly schedule.");return;}const t={id:uid(),title:$("taskTitle").value.trim(),category:$("taskCategory").value.trim(),date:$("taskDate").value,recurrence,weekdays,notes:$("taskNotes").value.trim(),subtasks:draftSubtasks.map(title=>({id:uid(),title,doneBy:{}})),completions:{},createdAt:new Date().toISOString()};await put(t);e.target.reset();$("taskDate").value=iso(new Date());draftSubtasks=[];$("draftSubtasks").innerHTML="";$("weekdayOptions").classList.add("hidden");await refresh();});
$("taskList").addEventListener("change",async e=>{const el=e.target;if(!el.dataset.action)return;const t=tasks.find(x=>x.id===el.dataset.id);if(!t)return;const day=el.dataset.date;if(el.dataset.action==="complete"){t.completions=t.completions||{};if(el.checked)t.completions[day]=true;else delete t.completions[day];}if(el.dataset.action==="subtask"){const s=t.subtasks.find(x=>x.id===el.dataset.subid);s.doneBy=s.doneBy||{};if(el.checked)s.doneBy[day]=true;else delete s.doneBy[day];}await put(t);await refresh();});
$("taskList").addEventListener("click",e=>{const b=e.target.closest("[data-action=edit]");if(!b)return;const t=tasks.find(x=>x.id===b.dataset.id);if(!t)return;$("editId").value=t.id;$("editTitle").value=t.title;$("editCategory").value=t.category||"";$("editDate").value=t.date;$("editNotes").value=t.notes||"";$("editDialog").showModal();});
$("editForm").addEventListener("submit",async e=>{e.preventDefault();const t=tasks.find(x=>x.id===$("editId").value);if(!t)return;t.title=$("editTitle").value.trim();t.category=$("editCategory").value.trim();t.date=$("editDate").value;t.notes=$("editNotes").value.trim();await put(t);$("editDialog").close();await refresh();});
$("closeEdit").addEventListener("click",()=>$("editDialog").close());
$("deleteTaskButton").addEventListener("click",async()=>{const id=$("editId").value;if(confirm("Delete this task and its completion history?")){await remove(id);$("editDialog").close();await refresh();}});
document.querySelectorAll(".view-button").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));
$("previousPeriod").addEventListener("click",()=>{anchor=currentView==="day"?addDays(anchor,-1):currentView==="week"?addDays(anchor,-7):new Date(anchor.getFullYear(),anchor.getMonth()-1,1);render();});
$("nextPeriod").addEventListener("click",()=>{anchor=currentView==="day"?addDays(anchor,1):currentView==="week"?addDays(anchor,7):new Date(anchor.getFullYear(),anchor.getMonth()+1,1);render();});
$("todayButton").addEventListener("click",()=>{anchor=new Date();render();});
$("themeButton").addEventListener("click",()=>setTheme(document.documentElement.dataset.theme==="dark"?"light":"dark"));
$("backupButton").addEventListener("click",()=>$("backupDialog").showModal());
$("exportButton").addEventListener("click",()=>{const blob=new Blob([JSON.stringify({format:"daylight-backup",version:1,exportedAt:new Date().toISOString(),tasks},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`daylight-backup-${iso(new Date())}.json`;a.click();URL.revokeObjectURL(a.href);});
$("importFile").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;try{const data=JSON.parse(await f.text());if(data.format!=="daylight-backup"||!Array.isArray(data.tasks))throw new Error("This does not look like a Daylight backup.");if(!confirm("This will replace all current Daylight tasks. Continue?"))return;await clearDB();for(const t of data.tasks){if(!t.id||!t.title||!t.date)throw new Error("Backup contains an invalid task.");await put(t);}await refresh();alert("Backup restored.");$("backupDialog").close();}catch(err){alert("Could not restore backup: "+err.message);}finally{e.target.value="";}});
window.addEventListener("online",showOffline);window.addEventListener("offline",showOffline);
(async()=>{try{db=await openDB();await refresh();}catch(e){console.error(e);alert("Daylight could not open its local database in this browser.");}const saved=localStorage.getItem("daylight-theme");setTheme(saved||"light");showOffline();if("serviceWorker"in navigator){navigator.serviceWorker.register("./service-worker.js").catch(err=>console.warn("Offline setup could not be registered",err));}})();
})();