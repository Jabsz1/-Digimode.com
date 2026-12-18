'use strict';
const crypto = require('node:crypto');
const seed = require('../seed.json');
const theme = require('./theme');
const error = (status, message) => Object.assign(new Error(message), {status});
const mediaPath = '/rest/v1/studio_images';
const imageURL = id => '/media/' + id + '.webp';

function siteOrigin() {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  const site = new URL(process.env.SITE_URL || (host ? 'https://' + host : 'https://digimodeonline.com'));
  if (site.protocol !== 'https:' || site.pathname !== '/' || site.search || site.hash || site.username || site.password)
    throw error(500, 'SITE_URL must be an HTTPS origin');
  return site.origin;
}

function bundled() {
  return !process.env.SUPABASE_URL && !process.env.SUPABASE_PUBLISHABLE_KEY;
}

function readOnly(endpoint, method) {
  const url = new URL(endpoint, 'https://local');
  if (method === 'GET' && url.pathname === '/rest/v1/products') {
    const id = url.searchParams.get('id')?.slice(3);
    return seed.products.filter(p => !id || p.id === id).map(body => ({body}));
  }
  if (method === 'GET' && url.pathname === '/rest/v1/shop_posts') return [];
  if (url.pathname === '/auth/v1/user') throw error(401, 'Sign in required');
  throw error(503, 'Studio is disabled until Supabase is configured.');
}

function createCloud(sup) {
  async function settings() {
    if (bundled()) return theme.defaults;
    const rows = await sup('/rest/v1/appearance?id=eq.1&select=settings');
    return theme.validate(rows[0]?.settings || theme.defaults);
  }
  async function setTheme(token, input) {
    const settings = theme.validate(input);
    const rows = await sup('/rest/v1/appearance?id=eq.1', {
      method:'PATCH', token, body:{settings}, headers:{Prefer:'return=representation'}
    });
    if (!rows?.length) throw error(409, 'Appearance settings unavailable');
    return settings;
  }

  // Keep images separate from catalogue queries. Database policies restrict
  // anonymous reads to photos linked to products or published promotions.
  async function upload(token, raw) {
    if (raw.length > 3000000 || raw.length < 16 || raw.toString('ascii',0,4) !== 'RIFF' ||
        raw.toString('ascii',8,12) !== 'WEBP') throw error(400, 'Choose a valid WebP photograph');
    const id = crypto.randomBytes(16).toString('hex');
    await sup(mediaPath, {token, method:'POST', body:{id, data:raw.toString('base64')}});
    return image(id);
  }
  function image(id) {
    const detail = imageURL(id);
    return {id,kind:'image',thumb:detail,card:detail,detail};
  }
  async function resolve(token, ids, old) {
    if (!Array.isArray(ids) || !ids.length || ids.length > 8 || new Set(ids).size !== ids.length)
      throw error(400,'Choose 1 to 8 different photographs');
    return Promise.all(ids.map(async id => {
      const existing = old?.media?.find(m => m.id === id);
      if (existing) return existing;
      if (id === 'legacy' && old?.image && !old.media?.length)
        return {id,kind:'image',thumb:old.image,card:old.image,detail:old.image};
      if (typeof id !== 'string' || !/^[0-9a-f]{32}$/.test(id)) throw error(400,'Invalid image ID');
      const rows = await sup(mediaPath + '?select=id&id=eq.' + id, {token});
      if (!rows.length) throw error(400,'Photograph unavailable');
      return image(id);
    }));
  }
  async function cleanup(url, token) {
    const id = /^\/media\/([a-f0-9]{32})\.webp$/.exec(url)?.[1];
    if (!id) return;
    try {
      await sup(mediaPath + '?id=eq.' + id, {method:'DELETE',token});
    } catch { console.warn('Could not remove an unused photograph'); }
  }
  async function serve(id, token, res) {
    const endpoint = mediaPath + '?select=data&id=eq.' + id;
    let rows = bundled() ? [] : await sup(endpoint);
    if (!rows.length && token && !bundled()) rows = await sup(endpoint,{token});
    if (!rows.length) throw error(404,'Image not found');
    res.writeHead(200, {'Content-Type':'image/webp','Cache-Control':'private, no-store'});
    res.end(Buffer.from(rows[0].data,'base64'));
  }
  return {settings,setTheme,upload,resolve,cleanup,serve};
}
module.exports = {createCloud,siteOrigin,bundled,readOnly};
