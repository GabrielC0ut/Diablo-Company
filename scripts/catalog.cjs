const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const dir='data/seasons', builds=[], ids=new Set(), seasons=new Set();
for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort()){
  const season=JSON.parse(fs.readFileSync(path.join(dir,file)));
  assert(season.season && !seasons.has(season.season));seasons.add(season.season);
  for(const b of season.builds){
    assert(b.id && !ids.has(b.id) && b.name && b.hero && fs.existsSync(b.portrait));
    ids.add(b.id);const variants=new Set();
    for(const v of b.variants){
      assert(v.id && !variants.has(v.id) && v.name && v.items.length);variants.add(v.id);
      const items=new Set();
      for(const i of v.items){
        assert(i.id && !items.has(i.id) && i.slot && i.name && fs.existsSync(i.image));items.add(i.id);
        assert(['Equipamentos','Runas','Habilidades','Talismãs'].includes(i.group));
        if(i.group==='Equipamentos')assert(['left','right'].includes(i.side));
        if(i.origin)assert(i.source.startsWith('https://'));
      }
    }
    assert(variants.size);builds.push(b);
  }
}
assert(builds.length);
fs.writeFileSync('src/catalog.js','const catalog = '+JSON.stringify(builds,null,2)+';\n');
// Árvore de habilidades, Paragon e planos de guerra gerados pelo importador: um arquivo por build e idioma.
for(const [kind,name] of [['skilltree','SKILLTREES'],['paragon','PARAGONS'],['warplans','WARPLANS'],['mercenary','MERCENARIES'],['mechanic','MECHANICS']]){
  const dir='data/generated/'+kind, all={};
  if(fs.existsSync(dir))for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort())all[f.replace(/\.json$/,'').replace('.','|')]=JSON.parse(fs.readFileSync(path.join(dir,f)));
  fs.writeFileSync('src/'+kind+'-data.js','// Gerado por scripts/catalog.cjs a partir de data/generated/'+kind+'. Não editar.\nconst '+name+'='+JSON.stringify(all)+';\n');
}
console.log(builds.length+' build(s) validadas');
