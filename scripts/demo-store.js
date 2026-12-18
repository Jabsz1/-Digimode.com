'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const seed=require('../seed.json');
const {createMedia,processMedia}=require('./media'),theme=require('./theme');
const EMAIL='demo@digimode.test',PASSWORD='DigimodeDemo123!';
const imagePrefix='/storage/v1/object/public/product-images/';
const validName=s=>/^[a-f0-9-]{36}\.webp$/.test(s);
function createDemoStore(dir){
 fs.mkdirSync(dir,{recursive:true});const images=path.join(dir,'images');fs.mkdirSync(images,{recursive:true});const db=path.join(dir,'demo.json');
 let state=fs.existsSync(db)?JSON.parse(fs.readFileSync(db,'utf8')):{products:seed.products.map(body=>({id:body.id,body,created_at:'2000-01-01T00:00:00Z'})),shop_posts:[],crm_leads:[],daily_views:[]};
 function persist(){state.schema_version=2;const tmp=db+'.tmp';fs.writeFileSync(tmp,JSON.stringify(state,null,2),{mode:0o600});fs.renameSync(tmp,db);}
 if(!state.appearance_migration_version){state.theme={...theme.defaults,...state.theme};state.appearance_migration_version=1;}
 persist();const sessions=new Map();let failures=0,blockedUntil=0;
 function fail(status,message){throw Object.assign(new Error(message),{status});}
 function auth(token){const expiry=sessions.get(token);if(expiry&&expiry>Date.now())return true;sessions.delete(token);return false;}
 function requireAuth(token){if(!auth(token))fail(401,'Sign in required');}
 const media=createMedia(dir,()=>state,auth,{video:true});
 function settings(){return state.theme||theme.defaults;}
 async function request(endpoint,{token,method='GET',body,raw}={}){
  const u=new URL(endpoint,'http://demo.invalid'),p=u.pathname;
  if(p==='/auth/v1/token'&&method==='POST'){
   if(Date.now()<blockedUntil)fail(429,'Too many attempts. Try again in one minute.');
   if(body.email.toLowerCase()!==EMAIL||body.password!==PASSWORD){if(++failures>=8){blockedUntil=Date.now()+60000;failures=0;}fail(401,'Sign in failed');}
   failures=0;const access_token=crypto.randomBytes(32).toString('hex');sessions.set(access_token,Date.now()+3600000);return {access_token,expires_in:3600};
  }
  if(p==='/auth/v1/user'){requireAuth(token);return {id:'local-demo-admin'};}
  if(p==='/auth/v1/logout'){sessions.delete(token);return {};}
  if(p==='/rest/v1/admin_users')return auth(token)?[{user_id:'local-demo-admin'}]:[];
  if(p==='/rest/v1/rpc/record_digimode_view'&&method==='POST'){
   const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Colombo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());let row=state.daily_views.find(x=>x.day===day&&x.page===body.page_name);if(!row){row={day,page:body.page_name,hits:0};state.daily_views.push(row);}row.hits++;persist();return null;
  }
  if(p.startsWith('/storage/v1/object/product-images')){
   requireAuth(token);const name=p.split('/').pop();if(method==='POST'&&validName(name)){const result=await processMedia(raw,'image',images,crypto.randomBytes(16).toString('hex'));try{fs.copyFileSync(path.join(images,path.basename(result.detail)),path.join(images,name),fs.constants.COPYFILE_EXCL);}finally{for(const k of ['thumb','card','detail'])fs.rmSync(path.join(images,path.basename(result[k])),{force:true});}return {};}
   if(method==='DELETE'){for(const n of body.prefixes||[])if(validName(n))fs.rmSync(path.join(images,n),{force:true});return [];}
   fail(400,'Invalid image request');
  }
  const table=p.split('/').pop();if(!Object.hasOwn(state,table))fail(404,'Not found');const rows=state[table],id=u.searchParams.get('id')?.slice(3);
  if(table==='crm_leads'||table==='daily_views'||method!=='GET')requireAuth(token);
  if(method==='GET'){
   let found=rows.filter(r=>(!id||r.id===id)&&(table!=='shop_posts'||auth(token)||r.published)&& (u.searchParams.get('published')!=='eq.true'||r.published));
   found.sort((a,b)=>String(b.created_at||b.day).localeCompare(String(a.created_at||a.day))||String(a.id).localeCompare(String(b.id)));
   const limit=Number(u.searchParams.get('limit'));return structuredClone(limit>0?found.slice(0,limit):found);
  }
  if(method==='POST'){const row={...body,created_at:new Date().toISOString()};rows.push(row);persist();return [structuredClone(row)];}
  const i=rows.findIndex(r=>r.id===id);if(i<0)return [];
  if(method==='PATCH'){rows[i]={...rows[i],...body};persist();return [structuredClone(rows[i])];}
  if(method==='DELETE'){const deleted=rows.splice(i,1);persist();return deleted;}
  fail(405,'Method not allowed');
 }
 function serveImage(p,res,token){if(!p.startsWith(imagePrefix))return false;const n=p.slice(imagePrefix.length);const url=imagePrefix+n;if(!validName(n)||!(state.products.some(r=>(r.body.image===url||r.body.media?.some(m=>m.detail===url)))||state.shop_posts.some(r=>r.image===url&&(r.published||auth(token))))||!fs.existsSync(path.join(images,n))){res.writeHead(404);res.end();return true;}res.writeHead(200,{'Content-Type':'image/webp','X-Content-Type-Options':'nosniff'});fs.createReadStream(path.join(images,n)).pipe(res);return true;}
 return {request,serveImage,media,settings,setTheme:b=>{state.theme=theme.validate(b);persist();return state.theme;}};
}
module.exports={createDemoStore,EMAIL,PASSWORD};
