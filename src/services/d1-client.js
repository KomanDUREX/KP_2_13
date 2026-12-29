const base=(import.meta.env.VITE_API_URL||'http://127.0.0.1:8787').replace(/\/$/,'');
async function request(path,method='GET',data){
  const options={method,cache:'no-store'};
  if(data!==undefined){options.headers={'Content-Type':'application/json'};options.body=JSON.stringify(data);}
  let response;
  try{response=await fetch(base+'/api'+path,options)}catch{throw new Error('Не вдалося підключитися до Worker. Перевірте, чи він запущений.');}
  if(response.status===204)return null;
  const payload=await response.json();
  if(!response.ok)throw new Error(payload.error||'HTTP '+response.status);
  return payload;
}
function resource(name){
  const path='/'+name,item=id=>path+'/'+encodeURIComponent(id);
  return {list:async()=> (await request(path)).data,get:async id=>(await request(item(id))).data,create:data=>request(path,'POST',data),update:(id,data)=>request(item(id),'PUT',data),remove:id=>request(item(id),'DELETE')};
}
export const projectsApi=resource('projects');
export const tasksApi={...resource('tasks'),listPage:params=>request('/tasks?'+new URLSearchParams(params))};
export const statistics=async()=> (await request('/statistics')).data;
