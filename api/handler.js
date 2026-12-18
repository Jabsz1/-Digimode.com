'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const seed=require('../seed.json');
const theme=require('../scripts/theme');
const {createCloud,siteOrigin,bundled,readOnly}=require('../scripts/cloud');
const cloud=createCloud(sup);
const adapter=()=>localProduction||localDemo;
const limits=new Map();
function limit(req,group,max){if(!adapter())return;const now=Date.now(),key=group+':'+req.socket.remoteAddress;let row=limits.get(key);if(!row||row.until<=now){if(limits.size>=10000)for(const [k,v] of limits)if(v.until<=now)limits.delete(k);if(limits.size>=10000&&!limits.has(key))throw new HttpError(429,'Too many requests');row={count:0,until:now+60000};limits.set(key,row);}if(++row.count>max)throw new HttpError(429,'Too many requests. Retry in one minute.');}
function originCheck(req){const origin=req.headers.origin;if(!origin)return;const expected=localProduction?new URL(process.env.SITE_URL||'https://digimodeonline.com').origin:localDemo?'http://'+req.headers.host:'https://'+req.headers.host;if(expected&&origin!==expected)throw new HttpError(403,'Origin not allowed');}
function securityHeaders(res){res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; media-src 'self' blob:; connect-src 'self'; frame-src https://maps.google.com https://www.google.com; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");res.setHeader('Permissions-Policy','camera=(self), microphone=(), geolocation=(), payment=()');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');}
const configText=fs.readFileSync(path.join(__dirname,'..','js','config.js'),'utf8');
const phone=configText.match(/const WHATSAPP_NUMBER = "(\d+)"/)[1];
const root=path.join(__dirname,'..','templates');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let localDemo=null, localProduction=null;
const cfg=()=>(localDemo||localProduction)?{url:'',key:''}:({url:(process.env.SUPABASE_URL||'').replace(/\/$/,''),key:process.env.SUPABASE_PUBLISHABLE_KEY||''});
class HttpError extends Error{constructor(status,message){super(message);this.status=status;}}
async function sup(endpoint,{token,method='GET',body,raw,headers={}}={}){
 if(localDemo||localProduction)return (localDemo||localProduction).request(endpoint,{token,method,body,raw,headers});
 if(bundled())return readOnly(endpoint,method);
 const {url,key}=cfg();if(!url||!key)throw new HttpError(503,'Supabase configuration is missing.');
 const r=await fetch(url+endpoint,{method,headers:{apikey:key,...(token?{Authorization:'Bearer '+token}:{}),...(body!==undefined?{'Content-Type':'application/json'}:{}),...headers},body:raw??(body===undefined?undefined:JSON.stringify(body)),signal:AbortSignal.timeout(15000)});
 const data=await r.json().catch(()=>null);if(!r.ok){if(endpoint.startsWith('/auth/')&&[400,401,403,429].includes(r.status))throw new HttpError(r.status===429?429:401,r.status===429?'Too many attempts. Try again later.':'Sign in failed or session expired.');throw new HttpError(r.status===403?403:502,'Cloud service request failed. Check the Supabase setup.');}return data;
}
const readProducts=async()=> (await sup('/rest/v1/products?select=body&order=created_at.desc,id.asc')).map(r=>r.body);
const itemQuery=id=>'/rest/v1/products?id=eq.'+encodeURIComponent(id);
function tokenFrom(req){return (req.headers.cookie||'').match(/(?:^|;\s*)digi_session=([A-Za-z0-9_.-]+)(?:;|$)/)?.[1];}
const csrfFor=t=>crypto.createHash('sha256').update('digimode-csrf:'+t).digest('hex');
async function admin(token){if(!token||(!adapter()&&bundled()))return false;try{const user=await sup('/auth/v1/user',{token});const rows=await sup('/rest/v1/admin_users?select=user_id&user_id=eq.'+encodeURIComponent(user.id),{token});return rows.length===1;}catch(e){if(e.status===401||e.status===403)return false;throw e;}}
function cookie(res,token,age){res.setHeader('Set-Cookie',`digi_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${localProduction||process.env.VERCEL||process.env.NODE_ENV==='production'?'; Secure':''}`);}
function send(res,status,body,type='application/json; charset=utf-8'){
 if(status===200&&type.startsWith('text/html')&&!String(body).includes('id="productForm"')&&!String(body).includes('id="login"')){
  const a=adapter();
  body=String(body).replace('</head>','<link rel="stylesheet" href="/css/promo-popup.css"></head>');
  if(theme.active(a?a.settings():res.appearance||theme.defaults)){
   body=body.replace('</head>','<link rel="stylesheet" href="/css/christmas.css?v=7"></head>');
   body=body.replace('<html ','<html data-season="christmas" ');
   const homepage=body.includes('id="heroCarousel"');
   if(homepage)body=body.replace(/<section[^>]*class="section hero-section"[^>]*>/,tag=>tag+fs.readFileSync(path.join(root,'flight.html'),'utf8'));
   body=body.replace('</body>','<script src="/js/christmas.js?v=7" defer></script></body>');
  }
  body=body.replace('</body>','<script src="/js/promo-popup.js" defer></script></body>');
 }
 if(type.startsWith('text/html')){
 const base=siteOrigin();
 body=String(body).replaceAll('https://digimodeonline.com',base).replaceAll('>digimodeonline.com<','>'+new URL(base).host+'<').replaceAll('content="assets/products/', 'content="'+base+'/assets/products/');
}
if(localDemo&&type.startsWith('text/html'))body=String(body).replace(/<body(?:\s[^>]*)?>/i,tag=>tag+'<div role="status" style="position:relative;z-index:9999;background:#fef3c7;color:#713f12;text-align:center;padding:8px;font:600 13px system-ui">LOCAL DEMO — Changes are saved only on this computer.</div>');
 res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'DENY'});
 res.end(type.startsWith('application/json')?JSON.stringify(body):body);
}
async function readBody(req,max=4_100_000){if(req.body!==undefined){const b=typeof req.body==='string'?JSON.parse(req.body):req.body;if(!b||typeof b!=='object'||Array.isArray(b)||JSON.stringify(b).length>max)throw new HttpError(400,'Invalid request');return b;}if(Number(req.headers['content-length'])>max)throw new HttpError(413,'Request too large');let size=0,chunks=[];for await(const c of req){size+=c.length;if(size>max)throw new HttpError(413,'Request too large');chunks.push(c);}const body=JSON.parse(Buffer.concat(chunks).toString());if(!body||typeof body!=='object'||Array.isArray(body))throw new HttpError(400,'Invalid request');return body;}
function page(name,products){let s=fs.readFileSync(path.join(root,name),'utf8');for(const k of ['header','mobile','footer'])s=s.replace('@@'+k.toUpperCase()+'@@',fs.readFileSync(path.join(root,'components',k+'.html'),'utf8'));s=s.replace(/<a\b[^>]*data-whatsapp=""[^>]*>/g,tag=>tag.replace('href="#"','href="https://wa.me/'+phone+'"'));return s.replace('@@PRODUCT_LINKS@@',products.map(p=>`<p><a href="/product/${esc(p.id)}">${esc(p.brand+' '+p.name)}</a></p>`).join(''));}
function validate(b,old){if(typeof b.name!=='string'||typeof b.brand!=='string'||(b.description!==undefined&&typeof b.description!=='string')||(b.specs!==undefined&&typeof b.specs!=='string')||(b.featured!==undefined&&typeof b.featured!=='boolean')||(b.price!==null&&!['number','string'].includes(typeof b.price)))throw new HttpError(400,'Invalid product fields');const name=b.name.trim(),brand=b.brand.trim();if(!name||name.length>120||!brand||brand.length>80)throw new HttpError(400,'Enter a product name and brand');const cat=seed.categories.find(c=>c.slug===b.categorySlug),sub=cat?.subcategories.find(s=>s.slug===b.subcategorySlug);if(!sub)throw new HttpError(400,'Select a valid department and type');const price=b.price===null||b.price===''?null:Number(b.price);if(price!==null&&(!Number.isFinite(price)||price<=0||price>1e9))throw new HttpError(400,'Enter a valid positive price');let raw=null;if(b.photo){if(typeof b.photo!=='string'||!b.photo.startsWith('data:image/webp;base64,'))throw new HttpError(400,'Choose a supported image');raw=Buffer.from(b.photo.slice(23),'base64');if(raw.length>3_000_000||raw.length<16||raw.toString('ascii',0,4)!=='RIFF'||raw.toString('ascii',8,12)!=='WEBP')throw new HttpError(400,'Invalid image');}if(!raw&&!old?.image&&!Array.isArray(b.mediaIds))throw new HttpError(400,'Add a product photo');return {raw,product:{id:old?.id||crypto.randomUUID(),name,brand,category:cat.name,subcategory:sub.name,categorySlug:cat.slug,subcategorySlug:sub.slug,price,image:old?.image,description:String(b.description||'').slice(0,2000),specs:String(b.specs||'').split('\n').map(x=>x.trim()).filter(Boolean).slice(0,12).map(x=>x.slice(0,160)),featured:!!b.featured}};}
const bucketPath='/storage/v1/object/product-images';
function storageName(url){const prefix=cfg().url+'/storage/v1/object/public/product-images/';if(typeof url!=='string'||!url.startsWith(prefix))return null;const name=url.slice(prefix.length);return /^[a-f0-9-]{36}\.webp$/.test(name)?name:null;}
async function cleanup(url,token){if(!adapter()&&url?.startsWith('/media/'))return cloud.cleanup(url,token);const name=storageName(url);if(name)try{await sup(bucketPath,{token,method:'DELETE',body:{prefixes:[name]}});}catch{console.warn('Image cleanup failed');}}
async function save(b,old,token){const {raw,product}=validate(b,old);const a=adapter();{product.media=old?.media||[];product.imageFit=old?.imageFit||'contain';if(b.imageFit!==undefined){if(!['contain','cover'].includes(b.imageFit))throw new HttpError(400,'Invalid image display mode');product.imageFit=b.imageFit;}if(b.mediaIds!==undefined){if(raw)throw new HttpError(400,'Use one upload method');product.media=a?a.media.resolve(token,b.mediaIds,old):await cloud.resolve(token,b.mediaIds,old);const primary=product.media.find(x=>x.kind==='image');if(primary)product.image=primary.detail;else if(product.media.length||!old?.image||old.image.startsWith('/media/'))throw new HttpError(400,'Add at least one product photograph');}if(raw&&product.media.length)throw new HttpError(400,'Use gallery editor to replace images');}if(raw&&!a&&process.env.VERCEL){product.image=(await cloud.upload(token,raw)).detail;}else if(raw){const name=crypto.randomUUID()+'.webp';await sup(bucketPath+'/'+name,{token,method:'POST',raw,headers:{'Content-Type':'image/webp','x-upsert':'false'}});product.image=cfg().url+'/storage/v1/object/public/product-images/'+name;}try{await sup(old?itemQuery(old.id):'/rest/v1/products',{token,method:old?'PATCH':'POST',body:{id:product.id,body:product},headers:{Prefer:'return=representation'}}).then(rows=>{if(!Array.isArray(rows)||rows.length!==1)throw new HttpError(409,'Product changed or no longer exists');});}catch(e){if(raw)await cleanup(product.image,token);throw e;}if(a){a.media.commit(product.media);a.media.sweep?.(old?.media);}else if(old&&b.mediaIds){await Promise.all([old.image,...(old.media||[]).map(x=>x.detail)].filter(url=>!product.media.some(m=>m.detail===url)).map(url=>cleanup(url,token)));}if(raw&&old)await cleanup(old.image,token);return product;}
function imageUrl(s){return /^https:\/\//.test(s)?s:'/'+s.replace(/^\//,'');}
function productPage(item){const price=item.price?`LKR ${item.price.toLocaleString('en-LK')}`:'Price on request';return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="canonical" href="https://digimodeonline.com/product/${esc(item.id)}"><meta property="og:title" content="${esc(item.brand+' '+item.name)}"><meta property="og:image" content="${esc(new URL(imageUrl(item.image),'https://digimodeonline.com').href)}"><title>${esc(item.brand+' '+item.name)} | Digi Mode</title><meta name="description" content="${esc(item.description)}"><link rel="stylesheet" href="/css/site.css"><link rel="stylesheet" href="/css/product-details.css"><link rel="preload" href="/catalogue.js" as="script"></head><body><main class="container section"><a href="/products.html">← All products</a><div class="product-detail-layout"><div id="directGallery"><img class="gallery-main-image" src="${esc(imageUrl(item.image))}" alt="${esc(item.name)}"></div><div><p>${esc(item.brand)} · ${esc(item.category)}</p><h1>${esc(item.name)}</h1><p>${esc(item.description)}</p><h2>${price}</h2><ul>${item.specs.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><a id="enquire" class="btn btn-primary" href="https://wa.me/${phone}?text=${encodeURIComponent('Hello Digi Mode, I would like to enquire about '+item.brand+' '+item.name)}" target="_blank" rel="noopener noreferrer">Enquire on WhatsApp</a></div></div></main><script src="/js/config.js"></script><script src="/catalogue.js"></script><script src="/js/gallery.js"></script></body></html>`;}
function textField(b,k,max,required=false){if(b[k]!=null&&typeof b[k]!=='string')throw new HttpError(400,'Invalid '+k);const v=(b[k]??'').trim();if(v.length>max||(required&&!v))throw new HttpError(400,'Invalid '+k);return v;}
async function extensionRoute(p,m,req,res,t){
 if(p==='/api/updates'){if(m!=='GET')throw new HttpError(405,'Method not allowed');return send(res,200,await sup('/rest/v1/shop_posts?select=*&published=eq.true&order=created_at.desc&limit=12'));}
 if(!p.startsWith('/api/studio/'))return false;
 if(!await admin(t))throw new HttpError(401,'Sign in required');
 if(p==='/api/studio/insights'&&m==='GET')return send(res,200,await sup('/rest/v1/daily_views?select=*&order=day.desc&limit=150',{token:t}));
 const match=p.match(/^\/api\/studio\/(posts|leads)(?:\/([a-f0-9-]{36}))?$/);if(!match)throw new HttpError(404,'Not found');
 const table=match[1]==='posts'?'shop_posts':'crm_leads',id=match[2],base='/rest/v1/'+table,query=base+(id?'?id=eq.'+id:'');
 if(m==='GET'&&!id)return send(res,200,await sup(base+'?select=*&order=created_at.desc&limit=1000',{token:t}));
 if(!(m==='POST'&&!id||['PUT','DELETE'].includes(m)&&id))throw new HttpError(405,'Method not allowed');
 const old=id?(await sup(query+'&select=*',{token:t}))[0]:null;if(id&&!old)throw new HttpError(404,'Record not found');
 if(m==='DELETE'){await sup(query,{token:t,method:m,headers:{Prefer:'return=representation'}});if(table==='shop_posts')adapter()?.media.sweep?.(old.media);await cleanup(old.image,t);return send(res,200,{ok:true});}
 const b=await readBody(req);let row,uploaded=false;
 if(table==='shop_posts'){
 const kind=textField(b,'kind',20,true);if(!['Update','Promotion'].includes(kind))throw new HttpError(400,'Invalid post type');
 row={id:id||crypto.randomUUID(),title:textField(b,'title',120,true),message:textField(b,'message',2000,true),kind,published:b.published===true,image:b.removeImage?null:old?.image||null};
 if(b.photo){if(typeof b.photo!=='string'||!b.photo.startsWith('data:image/webp;base64,'))throw new HttpError(400,'Invalid image');const raw=Buffer.from(b.photo.slice(23),'base64');if(raw.length<16||raw.length>3000000||raw.toString('ascii',0,4)!=='RIFF'||raw.toString('ascii',8,12)!=='WEBP')throw new HttpError(400,'Invalid image');if(!adapter()&&process.env.VERCEL){row.image=(await cloud.upload(t,raw)).detail;}else{const name=crypto.randomUUID()+'.webp';await sup(bucketPath+'/'+name,{token:t,method:'POST',raw,headers:{'Content-Type':'image/webp','x-upsert':'false'}});row.image=cfg().url+'/storage/v1/object/public/product-images/'+name;}uploaded=true;}
 }else{const stage=textField(b,'stage',20,true),value=Number(b.value||0),date=b.follow_up||null;if(!['New','Contacted','Negotiating','Won','Lost'].includes(stage)||!Number.isFinite(value)||value<0||value>=1e10||date&&!/^\d{4}-\d{2}-\d{2}$/.test(date))throw new HttpError(400,'Invalid lead details');row={id:id||crypto.randomUUID(),name:textField(b,'name',120,true),phone:textField(b,'phone',60),email:textField(b,'email',254),interest:textField(b,'interest',200),stage,value,follow_up:date,notes:textField(b,'notes',2000)};}
 try{const rows=await sup(query,{token:t,method:id?'PATCH':'POST',body:row,headers:{Prefer:'return=representation'}});if(rows?.length!==1)throw new HttpError(409,'Record changed');}catch(e){if(uploaded)await cleanup(row.image,t);throw e;}
 if(table==='shop_posts'&&old?.image!==row.image)await cleanup(old?.image,t);return send(res,id?200:201,row);
}
async function track(page,req){try{if(!adapter()&&bundled())return;if(req?.isHead)return;if(req)limit(req,'views',120);await sup('/rest/v1/rpc/record_digimode_view',{method:'POST',body:{page_name:page}});}catch{ /* analytics must not block page rendering */ }}
async function handler(req,res){try{securityHeaders(res);if(req.method==='HEAD'){req.isHead=true;req.method='GET';}
const u=new URL(req.url,'http://localhost'),p=!adapter()&&u.pathname==='/api/handler'?(req.query?.route||u.searchParams.get('route')||u.pathname):u.pathname,m=req.method,t=tokenFrom(req);const html='text/html; charset=utf-8';
if(!adapter()&&m==='GET'){
 if(p==='/robots.txt')return send(res,200,'User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: '+siteOrigin()+'/sitemap.xml\n','text/plain; charset=utf-8');
 const match=p.match(/^\/media\/([0-9a-f]{32})\.webp$/);
 if(match)return await cloud.serve(match[1],t,res);
 if((process.env.VERCEL||bundled())&&(p==='/'||p.endsWith('.html')||p.startsWith('/product/')))res.appearance=await cloud.settings();
}
if(p.startsWith('/api/'))limit(req,'api',240);if(p.startsWith('/api/')&&m!=='GET'){originCheck(req);if(p==='/api/login')limit(req,'login',12);if(p==='/api/studio/media')limit(req,'media',24);if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')||req.headers['sec-fetch-site']==='cross-site')throw new HttpError(403,'Invalid request');if(p!=='/api/login'){if(!await admin(t))throw new HttpError(401,'Sign in required');if(req.headers['x-csrf-token']!==csrfFor(t))throw new HttpError(403,'Invalid request token');}}
if(p==='/api/theme'&&m==='GET'){const a=adapter();return send(res,200,{active:theme.active(a?a.settings():await cloud.settings())});}
if(p==='/api/studio/theme'||p==='/api/studio/media'||p.startsWith('/api/studio/media/')){
 const a=adapter();
 if(!await admin(t))throw new HttpError(401,'Sign in required');
 if(p==='/api/studio/theme'){
   if(m==='GET'){
     const s=a?a.settings():await cloud.settings();
     return send(res,200,{...s,active:theme.active(s),videoUploads:a?a.media.video:false,compressPhotos:!a});
   }
   if(m==='PUT'){
     const b=await readBody(req,4096);
     return send(res,200,a?a.setTheme(b):await cloud.setTheme(t,b));
   }
 }
 if(p==='/api/studio/media'&&m==='POST'){
   const b=await readBody(req,a?36000000:4100000);
   if(a)return send(res,201,await a.media.stage(t,b.kind,b.data));
   if(b.kind!=='image'||typeof b.data!=='string')throw new HttpError(400,'Choose a photograph');
   return send(res,201,await cloud.upload(t,Buffer.from(b.data,'base64')));
 }
 if(/^[/]api[/]studio[/]media[/][a-f0-9]{32}$/.test(p)&&m==='DELETE'){
   const id=p.split('/').pop();
   if(a)a.media.discard(t,id);else await cleanup('/media/'+id+'.webp',t);
   return send(res,200,{ok:true});
 }
 throw new HttpError(405,'Method not allowed');
}
if(p==='/api/updates'||p.startsWith('/api/studio/'))return await extensionRoute(p,m,req,res,t);
if(p==='/api/login'&&m==='POST'){const b=await readBody(req);if(typeof b.email!=='string'||typeof b.password!=='string'||b.email.length>254||b.password.length>256)throw new HttpError(400,'Enter valid credentials');const a=await sup('/auth/v1/token?grant_type=password',{method:'POST',body:{email:b.email.trim(),password:b.password}});if(!await admin(a.access_token))throw new HttpError(401,'Sign in failed');if(t&&t!==a.access_token)await sup('/auth/v1/logout?scope=local',{token:t,method:'POST'});cookie(res,a.access_token,Math.min(a.expires_in||3600,3600));return send(res,200,{csrf:csrfFor(a.access_token)});}
if(p==='/api/session'&&m==='GET'){if(!await admin(t))throw new HttpError(401,'Sign in required');return send(res,200,{csrf:csrfFor(t)});}
if(p==='/api/logout'&&m==='POST'){await sup('/auth/v1/logout?scope=local',{token:t,method:'POST'});cookie(res,'',0);return send(res,200,{ok:true});}
if(p==='/api/catalogue'&&m==='GET')return send(res,200,{products:await readProducts(),categories:seed.categories});
if(p==='/api/products'&&m==='POST')return send(res,201,await save(await readBody(req),null,t));
if(/^\/api\/products\/[a-zA-Z0-9-]+$/.test(p)&&['PUT','DELETE'].includes(m)){const id=p.split('/').pop(),rows=await sup(itemQuery(id)+'&select=body',{token:t});if(!rows.length)throw new HttpError(404,'Product not found');const old=rows[0].body;if(m==='DELETE'){const deleted=await sup(itemQuery(id),{token:t,method:'DELETE',headers:{Prefer:'return=representation'}});if(!deleted?.length)throw new HttpError(404,'Product not found');adapter()?.media.sweep?.(old.media);if(!adapter())await Promise.all((old.media||[]).map(m=>cleanup(m.detail,t)));await cleanup(old.image,t);return send(res,200,{ok:true});}return send(res,200,await save(await readBody(req),old,t));}
if(m!=='GET')throw new HttpError(405,'Method not allowed');
if(p==='/admin'||p==='/admin/'){res.setHeader('X-Robots-Tag','noindex, nofollow');
 if(!adapter()&&bundled())return send(res,503,'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Digi Mode Studio</title><link rel="stylesheet" href="/css/site.css"></head><body><main class="container section"><h1>Studio is offline</h1><p>This catalogue is in read-only mode.</p><a href="/">Return to the store</a></main></body></html>',html);
return send(res,200,fs.readFileSync(path.join(root,'admin',await admin(t)?'dashboard.html':'login.html')),html);}
if(p==='/catalogue.js')return send(res,200,`window.DIGI_PRODUCTS=${JSON.stringify(await readProducts()).replace(/</g,'\\u003c')};window.DIGI_CATEGORIES=${JSON.stringify(seed.categories)};`,'application/javascript; charset=utf-8');
if(/^\/product\/[a-zA-Z0-9-]+$/.test(p)){const rows=await sup(itemQuery(p.split('/').pop())+'&select=body');if(!rows.length)throw new HttpError(404,'Product not found');await track('Product',req);return send(res,200,productPage(rows[0].body),html);}
if(p==='/sitemap.xml'){const base=siteOrigin();return send(res,200,`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/','/products.html','/about.html','/contact.html',...(await readProducts()).map(x=>'/product/'+encodeURIComponent(x.id))].map(x=>`<url><loc>${esc(base+x)}</loc></url>`).join('')}</urlset>`,'application/xml');}
if(['/','/index.html','/products.html','/about.html','/contact.html','/privacy.html'].includes(p)){await track({'/':'Home','/index.html':'Home','/products.html':'Catalogue','/about.html':'About','/contact.html':'Contact','/privacy.html':'Privacy'}[p],req);return send(res,200,page(p==='/'?'index.html':p.slice(1),p==='/products.html'?await readProducts():[]),html);}
return send(res,404,'<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page missing | Digi Mode</title><link rel="stylesheet" href="/css/site.css"><main class="container section"><strong>DIGI MODE</strong><h1>Page not found</h1><a class="btn btn-primary" href="/products.html">Browse appliances</a> <a href="/">Home</a></main></html>',html);
}catch(e){if(e instanceof SyntaxError)return send(res,400,{error:'Invalid JSON'});if(!e.status)console.error(e.name);return send(res,e.status||500,{error:e.status?e.message:'Something went wrong. Check the server configuration.'});}}
module.exports=handler;
// Only the loopback demo launcher installs an adapter; cloud requests cannot enable it.
module.exports.configureLocalDemo=function(adapter){
 if(process.env.VERCEL||process.env.NODE_ENV==='production')throw new Error('Demo mode is unavailable in production');
 if(localProduction)throw new Error('Production adapter already installed');
 localDemo=adapter;
};
module.exports.configureLocalProduction=function(adapter){if(localDemo||process.env.VERCEL)throw new Error('Production adapter cannot run here');localProduction=adapter;};
module.exports.tokenFrom=tokenFrom;


module.exports.securityHeaders=securityHeaders;
