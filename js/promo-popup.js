'use strict';
/* Digi Mode — centered promotion pop-up. Shows the newest published Update/Promotion
   once per visitor session. Visitor can close it (X, Esc, outside click) or click through. */
(()=>{
  if(!document.getElementById('shopUpdateGrid'))return; // homepage only
  (async()=>{
    try{
      const r=await fetch('/api/updates');if(!r.ok)return;
      const posts=await r.json();if(!Array.isArray(posts)||!posts.length)return;
      const post=posts[0],key='digimode-popup-'+(post.id||post.created_at||post.title);
      try{if(sessionStorage.getItem(key))return;}catch{}
      const imgOk=post.image&&(/^https:\/\//.test(post.image)||/^\/storage\/v1\/object\/public\/product-images\/[a-f0-9-]{36}\.webp$/.test(post.image)||/^\/[a-zA-Z0-9_./-]+$/.test(post.image));
      const el=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e;};
      const overlay=el('div','promo-overlay'),box=el('div','promo-box');
      overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label',post.title);
      const close=el('button','promo-close','×');close.type='button';close.setAttribute('aria-label','Close promotion');
      box.append(close);
      if(imgOk){const i=el('img','promo-img');i.src=post.image;i.alt=post.title;box.append(i);}
      const body=el('div','promo-body');
      body.append(el('span','promo-tag',post.kind||'Promotion'),el('h2','promo-title',post.title),el('p','promo-msg',post.message));
      const row=el('div','promo-actions');
      const go=el('a','btn btn-primary promo-cta','View products');go.href='/products.html';
      const no=el('button','promo-skip','Maybe later');no.type='button';
      row.append(go,no);body.append(row);box.append(body);overlay.append(box);
      const done=()=>{try{sessionStorage.setItem(key,'1');}catch{}overlay.classList.remove('show');document.removeEventListener('keydown',esc);setTimeout(()=>overlay.remove(),300);};
      const esc=e=>{if(e.key==='Escape')done();};
      close.onclick=no.onclick=go.onclick=done;
      overlay.addEventListener('click',e=>{if(e.target===overlay)done();});
      document.addEventListener('keydown',esc);
      setTimeout(()=>{document.body.append(overlay);requestAnimationFrame(()=>{overlay.classList.add('show');close.focus();});},1200);
    }catch{/* site keeps working without the pop-up */}
  })();
})();
