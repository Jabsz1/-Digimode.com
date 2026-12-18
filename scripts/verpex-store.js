'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const seed=require('../seed.json');
const {createMedia,processMedia}=require('./media'),theme=require('./theme');
const prefix='/storage/v1/object/public/product-images/';
const validName=s=>/^[a-f0-9-]{36}\.webp$/.test(s);
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
function createVerpexStore(dir,{email,password}){
 email=String(email||'').trim().toLowerCase();
 const validEmail=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),validUsername=/^[a-z0-9][a-z0-9._-]{2,62}$/.test(email);
 if((!validEmail&&!validUsername)||typeof password!=='string'||password.length<12||password.length>256||['DigimodeDemo123!','replace-with-a-strong-private-password'].includes(password)||email==='demo@digimode.test')throw Error('Set a private admin username or email and ADMIN_PASSWORD (12–256 characters; demo credentials forbidden).');
 fs.mkdirSync(dir,{recursive:true,mode:0o700});const images=path.join(dir,'images');fs.mkdirSync(images,{recursive:true,mode:0o700});
 fs.chmodSync(dir,0o700);fs.chmodSync(images,0o700);
 const db=new DatabaseSync(path.join(dir,'digimode.sqlite'));db.exec('PRAGMA busy_timeout=10000; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS store (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL); CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expiry INTEGER NOT NULL, generation TEXT NOT NULL); CREATE TABLE IF NOT EXISTS auth_state (id INTEGER PRIMARY KEY CHECK(id=1), salt TEXT NOT NULL, failures INTEGER NOT NULL DEFAULT 0, blocked INTEGER NOT NULL DEFAULT 0);');
 fs.chmodSync(path.join(dir,'digimode.sqlite'),0o600);
 const initial={products:seed.products.map(body=>({id:body.id,body,created_at:'2000-01-01T00:00:00Z'})),shop_posts:[],crm_leads:[],daily_views:[]};
 db.prepare('INSERT OR IGNORE INTO store VALUES(1,?)').run(JSON.stringify(initial));db.prepare('INSERT OR IGNORE INTO auth_state(id,salt) VALUES(1,?)').run(crypto.randomBytes(32).toString('hex'));
 const salt=db.prepare('SELECT salt FROM auth_state WHERE id=1').get().salt;
 const expected=crypto.scryptSync(password,salt,64);const generation=digest(email+':'+expected.toString('hex'));password=null;
 const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
 const read=()=>JSON.parse(db.prepare('SELECT data FROM store WHERE id=1').get().data);
 function tx(fn){db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}}
 function change(fn){return tx(()=>{const state=read(),out=fn(state);state.schema_version=2;db.prepare('UPDATE store SET data=? WHERE id=1').run(JSON.stringify(state));return out;});}
 if(!read().appearance_migration_version)change(state=>{state.theme={...theme.defaults,...state.theme};state.appearance_migration_version=1;});
 function auth(token){return typeof token==='string'&&!!db.prepare('SELECT 1 FROM sessions WHERE token=? AND expiry>? AND generation=?').get(digest(token),Date.now(),generation);}
 function requireAuth(token){if(!auth(token))fail(401,'Sign in required');}
 const media=createMedia(dir,read,auth,{video:process.env.ENABLE_VIDEO_UPLOADS==='true'});
 const settings=()=>read().theme||theme.defaults;
 async function request(endpoint,{token,method='GET',body,raw}={}){
 const u=new URL(endpoint,'http://local.invalid'),p=u.pathname;
 if(p==='/auth/v1/token'&&method==='POST'){
  const candidate=await new Promise((resolve,reject)=>crypto.scrypt(body.password,salt,64,(e,key)=>e?reject(e):resolve(key)));
  const result=tx(()=>{const now=Date.now(),a=db.prepare('SELECT failures,blocked FROM auth_state WHERE id=1').get();if(a.blocked>now)return {error:429};
   const correct=crypto.timingSafeEqual(candidate,expected)&&body.email.toLowerCase()===email;
   if(!correct){const failures=a.failures+1;db.prepare('UPDATE auth_state SET failures=?,blocked=? WHERE id=1').run(failures>=8?0:failures,failures>=8?now+60000:0);return {error:401};}
   db.exec('UPDATE auth_state SET failures=0,blocked=0 WHERE id=1');db.prepare('DELETE FROM sessions WHERE expiry<=? OR generation<>?').run(now,generation);const access_token=crypto.randomBytes(32).toString('hex');db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(access_token),now+3600000,generation);return {access_token,expires_in:3600};});
  if(result.error)fail(result.error,result.error===429?'Too many attempts. Try again in one minute.':'Sign in failed');return result;
 }
 if(p==='/auth/v1/user'){requireAuth(token);return {id:'verpex-admin'};}
 if(p==='/auth/v1/logout'){if(token)db.prepare('DELETE FROM sessions WHERE token=?').run(digest(token));return {};}
 if(p==='/rest/v1/admin_users')return auth(token)?[{user_id:'verpex-admin'}]:[];
 if(p==='/rest/v1/rpc/record_digimode_view'&&method==='POST')return change(state=>{const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Colombo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());let row=state.daily_views.find(x=>x.day===day&&x.page===body.page_name);if(!row){row={day,page:body.page_name,hits:0};state.daily_views.push(row);}row.hits++;const cutoff=new Date(Date.now()-400*86400000).toISOString().slice(0,10);state.daily_views=state.daily_views.filter(x=>x.day>=cutoff);return null;});
 if(p.startsWith('/storage/v1/object/product-images')){requireAuth(token);const name=p.split('/').pop();if(method==='POST'&&validName(name)){const result=await processMedia(raw,'image',images,crypto.randomBytes(16).toString('hex'));try{fs.copyFileSync(path.join(images,path.basename(result.detail)),path.join(images,name),fs.constants.COPYFILE_EXCL);fs.chmodSync(path.join(images,name),0o600);}finally{for(const k of ['thumb','card','detail'])fs.rmSync(path.join(images,path.basename(result[k])),{force:true});}return {};}if(method==='DELETE'){for(const n of body.prefixes||[])if(validName(n))fs.rmSync(path.join(images,n),{force:true});return [];}fail(400,'Invalid image request');}
 const table=p.split('/').pop();if(!['products','shop_posts','crm_leads','daily_views'].includes(table))fail(404,'Not found');const id=u.searchParams.get('id')?.slice(3);
 if(table==='crm_leads'||table==='daily_views'||method!=='GET')requireAuth(token);
 if(method==='GET'){const rows=read()[table];let found=rows.filter(r=>(!id||r.id===id)&&(table!=='shop_posts'||auth(token)||r.published)&&(u.searchParams.get('published')!=='eq.true'||r.published));found.sort((a,b)=>String(b.created_at||b.day).localeCompare(String(a.created_at||a.day))||String(a.id).localeCompare(String(b.id)));const limit=Number(u.searchParams.get('limit'));return limit>0?found.slice(0,limit):found;}
 return change(state=>{const rows=state[table];if(method==='POST'){if(rows.some(r=>r.id===body.id))fail(409,'Record already exists');const row={...body,created_at:new Date().toISOString()};rows.push(row);return [row];}const i=rows.findIndex(r=>r.id===id);if(i<0)return [];if(method==='PATCH'){rows[i]={...rows[i],...body};return [rows[i]];}if(method==='DELETE')return rows.splice(i,1);fail(405,'Method not allowed');});
 }
 function serveImage(p,res,token){if(!p.startsWith(prefix))return false;const n=p.slice(prefix.length);if(!validName(n)){res.writeHead(404);res.end();return true;}const state=read(),url=prefix+n;const visible=state.products.some(r=>(r.body.image===url||r.body.media?.some(m=>m.detail===url)))||state.shop_posts.some(r=>r.image===url&&(r.published||auth(token)));if(!visible||!fs.existsSync(path.join(images,n))){res.writeHead(404,{'Cache-Control':'no-store'});res.end();return true;}const stream=fs.createReadStream(path.join(images,n));stream.on('error',()=>res.destroy());res.writeHead(200,{'Content-Type':'image/webp','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'});stream.pipe(res);return true;}
 return {request,serveImage,media,settings,setTheme:b=>change(s=>s.theme=theme.validate(b)),close:()=>db.close()};
}
module.exports={createVerpexStore};
