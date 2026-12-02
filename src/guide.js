// Curated leveling reference. Kept separate from the Maxroll equipment variant.
const levelingGuide='https://d4guides.gg/pt-br/build/barbaro-redemoinho-leveling';
const branches=[
 ['Lunging Strike',['1 · Lunging Strike','5 · Fury Generation','9 · Berserking','14 · Skewer']],
 ['Whirlwind',['3 · Whirlwind','6 · Cost Damage Bonus','10 · Channel Damage Bonus','15 · Tornado']],
 ['Rallying Cry',['4 · Rallying Cry','7 · Fortify','11 · Potency','16 · Booming']],
 ['Leap',['8 · Leap','12 · Fury Generation','17 · Pull','20 · Death From Above']],
 ['War Cry',['8 · War Cry','12 · Ferocity','17 · Duration Increase','20 · Mighty Roar']],
 ['Call of the Ancients',['19 · Call of the Ancients','22 · Attack Speed and Damage Bonus']]
];
let boardIndex=0,nodeIndex=0,branchIndex=1;
function openWorldMap(){
 if(window.desktop)window.desktop.worldMap();
 else window.open('https://d4guides.gg/en/world-map','_blank','noopener');
}
function skillTree(progress){
 const [branch,nodes]=branches[branchIndex];
 return '<h2>Árvore de habilidades</h2><p class="muted">Redemoinho · Rota de leveling · Selecione um ramo</p><div class="skillcanopy">'+branches.map(([name],i)=>button('branch','<img src="'+(skillArt[name]||'assets/skill1.webp')+'" alt=""><b>'+name+'</b>',i===branchIndex?'chosen':'',i)).join('')+'</div><svg class="skillbranch" viewBox="0 0 800 300" aria-label="Ramo '+branch+'">'+nodes.map((n,i)=>{
 const [level,name]=n.split(' · '),id='s16/'+branch+'/'+n,marked=progress.guideChecks?.includes(id);
 const positions=[[400,60],[190,205],[400,205],[610,205]], [x,y]=positions[i];
 const image=skillArt[name]||skillArt[branch]||'assets/skill1.webp';
 return (i?'<path d="M400 113 L400 132 L'+x+' 165 L'+x+' 178"/>':'')+'<g role="button" tabindex="0" aria-label="'+esc(name)+'" data-action="guidecheck" data-value="'+esc(id)+'" class="'+(marked?'marked':'')+'"><rect x="'+(x-29)+'" y="'+(y-29)+'" width="58" height="58"/><image href="'+esc(image)+'" x="'+(x-26)+'" y="'+(y-26)+'" width="52" height="52"/><text x="'+x+'" y="'+(y+45)+'">'+esc(name)+'</text><text class="level" x="'+x+'" y="'+(y+61)+'">Nível '+level+(marked?' · Concluído':'')+'</text></g>';
 }).join('')+'</svg>';
}
function bossTime(now=Date.now()){
 const interval=210*60000, elapsed=((now-Date.UTC(2026,11,2,16,30))%interval+interval)%interval;
 const active=elapsed<15*60000;
 const seconds=Math.ceil((active?15*60000-elapsed:interval-elapsed)/1000);
 return (active?'Janela prevista termina em ':'Próximo World Boss em ')+[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
}
setInterval(()=>document.querySelectorAll('[data-clock]').forEach(n=>n.textContent=bossTime()),1000);
function guidePage(page,ctx){
 const {items,progress,done}=ctx;
 const check=(id,title)=>button('guidecheck',(progress.guideChecks?.includes(id)?'✓ ':'○ ')+esc(title),'action',id);
 const source=button('url','Consultar guia de leveling ↗','action',levelingGuide);
 if(page==='Árvore de habilidades')return skillTree(progress)+source;
 if(page==='Paragon')return paragonPage(progress,ctx.variant.name);
 if(page==='Mapa do mundo')return '<h2>Mapa de Santuário</h2><section class="card"><h3 data-clock>'+bossTime()+'</h3><p>Previsão do calendário · World Boss</p>'+button('worldmap','Abrir mapa do mundo','primary action')+'</section>';
 if(page==='Planejador')return '<h2>Planejador</h2><p class="muted">Escolha o próximo objetivo para acompanhar durante a partida.</p>'+items.filter(i=>!done(i.id)).map(i=>'<div class="card line"><span>'+esc(i.slot)+' · '+esc(i.name)+'</span>'+button('pin',progress.pin===i.id?'◆ Fixado':'◇ Fixar','action',i.id)+'</div>').join('')+(items.every(i=>done(i.id))?'Build concluída.':'');
 if(page==='Aspectos')return '<h2>Aspectos da build</h2>'+items.filter(i=>i.group==='Equipamentos').map(i=>'<section class="card"><h3>'+esc(i.name)+'</h3><p>'+esc(i.slot)+' · '+esc(i.origin||'Origem a confirmar')+'</p>'+check('aspect/'+i.id,'Aspecto obtido')+'</section>').join('');
}
