'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const handler=require('../api/handler');
const seed=require('../seed.json');

test('Vercel serves the bundled catalogue and uses the deployment domain without Supabase',async t=>{
  process.env.VERCEL='1';
  process.env.VERCEL_PROJECT_PRODUCTION_URL='digi-mode-test.vercel.app';
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_PUBLISHABLE_KEY;
  delete process.env.SITE_URL;
  const server=http.createServer(handler);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base='http://127.0.0.1:'+server.address().port;
  for(const path of ['/','/about.html','/contact.html','/products.html','/privacy.html','/product/'+seed.products[0].id]){
    const response=await fetch(base+'/api/handler?route='+encodeURIComponent(path));
    assert.equal(response.status,200,path);
    assert.match(await response.text(),/<html[^>]*lang="en"/,path);
  }
  const homepage=await (await fetch(base+'/')).text();
  assert.match(homepage,/https:\/\/digi-mode-test\.vercel\.app/);
  assert.doesNotMatch(homepage,/digimodeonline\.com/);
  const catalogue=await (await fetch(base+'/api/catalogue')).json();
  assert.deepEqual(catalogue.products,seed.products);
  assert.equal((await fetch(base+'/api/updates')).status,200);
  assert.equal((await fetch(base+'/admin')).status,503);
  assert.equal((await fetch(base+'/api/studio/leads')).status,401);
  const robots=await (await fetch(base+'/robots.txt')).text();
  assert.match(robots,/Sitemap: https:\/\/digi-mode-test\.vercel\.app\/sitemap\.xml/);
  process.env.SITE_URL='https://shop.example.com';
  const sitemap=await (await fetch(base+'/sitemap.xml')).text();
  assert.match(sitemap,/<loc>https:\/\/shop\.example\.com\/product\//);
  assert.equal((await fetch(base+'/product/unknown-product')).status,404);
  assert.equal((await fetch(base+'/api/catalogue',{method:'HEAD'})).status,200);
});
