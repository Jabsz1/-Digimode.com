'use strict';
const defaults={enabled:true,mode:'manual',start:'',end:''};
function date(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;}
function validate(b){if(typeof b.enabled!=='boolean'||!['manual','schedule'].includes(b.mode)||b.mode==='schedule'&&(!date(b.start)||!date(b.end)||b.start>b.end))throw Object.assign(new Error('Choose a valid date range'),{status:400});return {enabled:b.enabled,mode:b.mode,start:date(b.start)?b.start:'',end:date(b.end)?b.end:''};}
function active(s,now=Date.now()){const day=new Date(now+19800000).toISOString().slice(0,10);return !!(s.enabled&&(s.mode==='manual'||(day>=s.start&&day<=s.end)));}
module.exports={defaults,validate,active};
