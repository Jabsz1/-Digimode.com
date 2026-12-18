'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const handler=require('../api/handler'),root=path.resolve(__dirname,'../public');
const types={'.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.glb':'model/gltf-binary','.txt':'text/plain'};
const demo=process.argv.includes('--demo'),reset=process.argv.includes('--reset-demo');
const dir=path.resolve(__dirname,'../.demo-data');
if(demo||reset){if(process.env.VERCEL||process.env.NODE_ENV==='production')throw new Error('Demo mode cannot run in production');}
if(reset){fs.rmSync(dir,{recursive:true,force:true});console.log('Demo data cleared. Run npm run demo to restore the original catalogue.');process.exit(0);}
if(!demo)throw new Error('Use npm start for production or npm run demo for local testing');
let store;
if(demo){const {createDemoStore,EMAIL,PASSWORD}=require('./demo-store');store=createDemoStore(dir);handler.configureLocalDemo(store);console.log('LOCAL DEMO ONLY — no cloud connection\nEmail: '+EMAIL+'\nPassword: '+PASSWORD);}
else if(fs.existsSync(path.resolve(__dirname,'../.env')))process.loadEnvFile(path.resolve(__dirname,'../.env'));
require('./build');
const port=demo?Number(process.env.DEMO_PORT)||3000:Number(process.env.PORT)||3000;
const server=http.createServer((req,res)=>{
 // Reject unexpected hostnames in local demo (including DNS rebinding).
 if(demo&&!['localhost:'+port,'127.0.0.1:'+port].includes(req.headers.host)){res.writeHead(403);return res.end('Local demo only');}
 handler.securityHeaders(res);
 const p=new URL(req.url,'http://localhost').pathname;
 if(store&&['GET','HEAD'].includes(req.method)&&store.media.serve(p,req,res,handler.tokenFrom(req)))return;
 if(store&&req.method==='GET'&&store.serveImage(p,res,handler.tokenFrom(req)))return;
 const file=path.resolve(root,'.'+p);if(req.method==='GET'&&file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()){res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});return fs.createReadStream(file).pipe(res);}return handler(req,res);
});server.listen(port,'127.0.0.1',()=>console.log('Open http://localhost:'+port+'\nAdmin: http://localhost:'+port+'/admin'));
