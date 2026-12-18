'use strict';
// cPanel / Passenger entry point. No demo routes or credentials in this process.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=__dirname;
if(fs.existsSync(path.join(root,'.env')))process.loadEnvFile(path.join(root,'.env'));
process.env.NODE_ENV='production';
const handler=require('./api/handler'),{createVerpexStore}=require('./scripts/verpex-store');
const data=path.resolve(process.env.DATA_DIR||path.join(root,'data'));
const site=new URL(process.env.SITE_URL||'https://digimodeonline.com');
if(site.protocol!=='https:'||site.pathname!=='/'||site.search||site.hash||site.username||site.password)throw Error('SITE_URL must be your HTTPS domain root.');
if(['assets','css','js','admin','templates','public','.demo-data'].some(n=>data===path.join(root,n)||data.startsWith(path.join(root,n)+path.sep))||data===root)throw Error('DATA_DIR must be private, outside all web-served directories.');
process.umask(0o077);fs.mkdirSync(data,{recursive:true,mode:0o700});const real=fs.realpathSync(data);const forbidden=[root,...['assets','css','js','admin','templates','public','.demo-data'].map(n=>path.join(root,n)),...(process.env.DOCUMENT_ROOT?[path.resolve(process.env.DOCUMENT_ROOT)]:[])];if(real===root||forbidden.slice(1).some(n=>real===n||real.startsWith(n+path.sep)))throw Error('DATA_DIR resolves to a web-served location');
const store=createVerpexStore(data,{email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD});handler.configureLocalProduction(store);
const types={'.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.glb':'model/gltf-binary','.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8'};
const server=http.createServer((req,res)=>{try{
 if(req.method==='HEAD'){req.isHead=true;req.method='GET'}
 handler.securityHeaders(res);
 const host=(req.headers.host||'').toLowerCase();
 if(host==='www.'+site.host || 'www.'+host===site.host){
 res.writeHead(308,{Location:site.origin+'/'+req.url.replace(/^\/+/, '')});return res.end();
 }
 if(process.env.ENFORCE_HTTPS==='true'||(process.env.ENFORCE_HTTPS!=='false'&&host===site.host)){const secure=req.socket.encrypted||(process.env.TRUST_HTTPS_PROXY==='true'&&req.headers['x-forwarded-proto']==='https');if(!secure){res.writeHead(308,{Location:site.origin+new URL(req.url,'http://localhost').pathname+new URL(req.url,'http://localhost').search});return res.end();}res.setHeader('Strict-Transport-Security','max-age=31536000');}
 const p=new URL(req.url,'http://localhost').pathname;
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
 if(req.method==='GET'&&p==='/robots.txt'){res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8'});return res.end('User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: '+site.origin+'/sitemap.xml\n');}
 if(['GET','HEAD'].includes(req.method)&&store.media.serve(p,req,res,handler.tokenFrom(req)))return;
 if(req.method==='GET'&&store.serveImage(p,res,handler.tokenFrom(req)))return;
 if(req.method==='GET'&&(p==='/robots.txt'||/^\/(assets|css|js|admin)\/[a-zA-Z0-9_./-]+$/.test(p))){const file=path.resolve(root,'.'+p),ext=path.extname(file);const allowed=['assets','css','js','admin'].some(n=>file.startsWith(path.join(root,n)+path.sep))||file===path.join(root,'robots.txt');if(allowed&&types[ext]&&fs.existsSync(file)&&fs.statSync(file).isFile()){res.writeHead(200,{'Content-Type':types[ext],'Cache-Control':p.startsWith('/assets/')?'public, max-age=86400, stale-while-revalidate=604800':'public, max-age=300, stale-while-revalidate=3600'});const stream=fs.createReadStream(file);stream.on('error',()=>res.destroy());return stream.pipe(res);}}
 return handler(req,res);
 }catch(e){console.error(e.name);if(!res.headersSent)res.writeHead(500,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end('{"error":"Server error"}');}});
// Passenger intercepts listen(); PORT is otherwise useful for local server checks.
server.requestTimeout=90000;server.headersTimeout=15000;server.maxHeadersCount=80;
for(const sig of ['SIGTERM','SIGINT'])process.once(sig,()=>{server.close(()=>{store.close();process.exit(0);});setTimeout(()=>process.exit(1),10000).unref();});
const port=Number(process.env.PORT)||3000;
const started=()=>console.log('Digimode production server started');
if(process.env.RAILWAY_PUBLIC_DOMAIN)server.listen(port,'0.0.0.0',started);
else server.listen(port,started);
