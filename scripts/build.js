const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'), out=path.join(root,'public');
const cssFiles=['base.css','controls-navigation.css','home.css','product-cards.css','brands.css','catalogue.css','about.css','contact.css','footer.css','responsive.css','animations.css'];
const cssBundle=cssFiles.map(name=>fs.readFileSync(path.join(root,'css',name),'utf8')).join('\n');
fs.writeFileSync(path.join(root,'css','site.css'),cssBundle);
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
for(const name of ['assets','css','js','admin'])fs.cpSync(path.join(root,name),path.join(out,name),{recursive:true});
