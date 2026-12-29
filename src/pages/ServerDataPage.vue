<template>
<f7-page name="server-data">
  <f7-navbar title="Серверні дані" back-link="Назад" />
  <f7-block class="server-data">
    <p>D1 — окремі серверні дані. Локальні завдання TaskFlow не змінюються.</p>
    <p v-if="error" role="alert" class="error">{{error}}</p>
    <p v-if="busy" role="status">Завантаження...</p>
    <button class="refresh" :disabled="busy" @click="load">Оновити дані</button>
    <div class="stats" aria-label="Статистика"><span>Усього: {{stats.total}}</span><span>До виконання: {{stats.todo}}</span><span>У роботі: {{stats.in_progress}}</span><span>Виконано: {{stats.done}}</span></div>
    <div class="columns">
    <section><h2>Проєкти</h2>
      <form id="project-form" @submit.prevent="saveProject">
        <label>Назва проєкту<input v-model="project.name" required maxlength="100" aria-label="Назва проєкту"></label>
        <label>Опис проєкту<textarea v-model="project.description" maxlength="2000" aria-label="Опис проєкту"></textarea></label>
        <button :disabled="busy">{{projectId?'Зберегти':'Додати проєкт'}}</button><button type="button" @click="resetProject">Скасувати</button>
      </form>
      <article v-for="p in projects" :key="p.id" class="project-row">
        <strong>{{p.name}}</strong><p>{{p.description}}</p>
        <div class="actions"><button :disabled="busy" @click="editProject(p)">Редагувати</button><button :disabled="busy" @click="removeProject(p)">Видалити</button></div>
      </article>
    </section>
    <section><h2>Завдання</h2>
      <form id="task-form" @submit.prevent="saveTask">
        <label>Назва завдання<input v-model="task.title" required maxlength="150" aria-label="Назва завдання"></label>
        <label>Опис завдання<textarea v-model="task.description" maxlength="2000" aria-label="Опис завдання"></textarea></label>
        <label>Статус<select v-model="task.status" aria-label="Статус"><option value="todo">До виконання</option><option value="in_progress">У роботі</option><option value="done">Виконано</option></select></label>
        <label>Пріоритет<select v-model="task.priority" aria-label="Пріоритет"><option value="low">Низький</option><option value="medium">Середній</option><option value="high">Високий</option></select></label>
        <label>Проєкт<select v-model="task.projectId" aria-label="Проєкт"><option :value="null">Без проєкту</option><option v-for="p in projects" :key="p.id" :value="p.id">{{p.name}}</option></select></label>
        <label>Дедлайн<input v-model="task.dueDate" type="date" aria-label="Дедлайн"></label>
        <button :disabled="busy">{{taskId?'Зберегти':'Додати завдання'}}</button><button type="button" @click="resetTask">Скасувати</button>
      </form>
      <div class="filters">
        <label>Фільтр статусу<select v-model="filter" aria-label="Фільтр статусу"><option value="">Усі</option><option value="todo">До виконання</option><option value="in_progress">У роботі</option><option value="done">Виконано</option></select></label>
        <label>Пошук назви<input v-model="query" aria-label="Пошук назви"></label>
        <button :disabled="busy" @click="applyFilter">Застосувати</button>
      </div>
      <article v-for="t in tasks" :key="t.id" class="task-row">
        <strong>{{t.title}}</strong><p>{{t.description}}</p>
        <p>{{t.status}} / {{t.priority}} / {{projectName(t.projectId)}}</p><p>Дедлайн: {{t.dueDate||'не задано'}}</p>
        <div class="actions"><button :disabled="busy" @click="editTask(t)">Редагувати</button><button :disabled="busy" @click="removeTask(t)">Видалити</button></div>
      </article>
      <p v-if="!tasks.length&&!busy">Немає завдань</p>
      <div class="actions"><button :disabled="busy||offset===0" @click="page(-1)">Назад</button><span>{{total?offset+1:0}}–{{Math.min(offset+limit,total)}} / {{total}}</span><button :disabled="busy||offset+limit>=total" @click="page(1)">Далі</button></div>
    </section>
    </div>
  </f7-block>
</f7-page>
</template>
<script setup>
import {onMounted,ref} from 'vue';
import {projectsApi,tasksApi,statistics} from '../services/d1-client.js';
const projects=ref([]),tasks=ref([]),busy=ref(false),error=ref('');
const projectId=ref(null),taskId=ref(null),stats=ref({total:0,todo:0,in_progress:0,done:0});
const filter=ref(''),query=ref(''),offset=ref(0),limit=5,total=ref(0);
const newProject=()=>({name:'',description:''});
const newTask=()=>({title:'',description:'',status:'todo',priority:'medium',projectId:null,dueDate:''});
const project=ref(newProject()),task=ref(newTask());
async function execute(action){if(busy.value)return;busy.value=true;error.value='';try{await action()}catch(e){error.value=e.message}finally{busy.value=false}}
async function refresh(){
  const params={limit,offset:offset.value};if(filter.value)params.status=filter.value;if(query.value.trim())params.q=query.value.trim();
  const [p,t,s]=await Promise.all([projectsApi.list(),tasksApi.listPage(params),statistics()]);
  projects.value=p;tasks.value=t.data;total.value=t.total;stats.value=s;
  if(offset.value&&offset.value>=total.value){offset.value=Math.max(0,Math.floor((Math.max(total.value,1)-1)/limit)*limit);return refresh()}
  if(task.value.projectId&&!p.some(x=>x.id===task.value.projectId))task.value.projectId=null;
}
const load=()=>execute(refresh);onMounted(load);
function resetProject(){projectId.value=null;project.value=newProject()}
function resetTask(){taskId.value=null;task.value=newTask()}
function editProject(p){projectId.value=p.id;project.value={name:p.name,description:p.description}}
function editTask(t){taskId.value=t.id;task.value={title:t.title,description:t.description,status:t.status,priority:t.priority,projectId:t.projectId,dueDate:t.dueDate||''}}
function projectName(id){return projects.value.find(p=>p.id===id)?.name||'Без проєкту'}
const saveProject=()=>execute(async()=>{if(projectId.value)await projectsApi.update(projectId.value,project.value);else await projectsApi.create(project.value);resetProject();await refresh()});
const saveTask=()=>execute(async()=>{const body={...task.value,dueDate:task.value.dueDate||null};if(taskId.value)await tasksApi.update(taskId.value,body);else await tasksApi.create(body);resetTask();await refresh()});
function removeProject(p){if(!window.confirm('Видалити проєкт '+p.name+'?'))return;return execute(async()=>{await projectsApi.remove(p.id);if(projectId.value===p.id)resetProject();await refresh()})}
function removeTask(t){if(!window.confirm('Видалити завдання '+t.title+'?'))return;return execute(async()=>{await tasksApi.remove(t.id);if(taskId.value===t.id)resetTask();await refresh()})}
function applyFilter(){offset.value=0;return load()}
function page(delta){offset.value=Math.max(0,offset.value+delta*limit);return load()}
</script>
<style scoped>
.server-data{max-width:1050px;margin:auto;padding:12px}
.columns{display:grid;grid-template-columns:1fr 1fr;gap:14px}
form,article,.filters{display:grid;gap:5px;padding:10px;margin:8px 0;border:1px solid #aaa;border-radius:8px;background:var(--f7-card-bg-color)}
.server-data input,.server-data textarea,.server-data select,.server-data button{box-sizing:border-box;width:100%;padding:6px;min-height:32px;border:1px solid #888;border-radius:5px;color:inherit;background:transparent}
.server-data textarea{height:42px}.server-data button{cursor:pointer}.server-data button:disabled{opacity:.5;cursor:default}
.server-data h2{margin:8px 0;font-size:20px}.server-data p{margin:4px 0;overflow-wrap:anywhere}
.stats,.actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.stats span{border:1px solid #888;padding:6px;border-radius:5px}.actions>*{flex:1}.error{color:#c62828;font-weight:600}
@media(max-width:620px){.columns{grid-template-columns:1fr}}
</style>
