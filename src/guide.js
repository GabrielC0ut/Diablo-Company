// Curated leveling reference. Kept separate from the Maxroll equipment variant.
const levelingGuide='https://d4guides.gg/pt-br/build/barbaro-redemoinho-leveling';
function openWorldMap(){
 if(window.desktop)window.desktop.worldMap();
 else window.open('https://d4guides.gg/en/world-map','_blank','noopener');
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
 if(page==='Árvore de habilidades')return skillTreePage(progress,ctx);
 if(page==='Paragon')return paragonPage(progress,ctx.variant.name,ctx.build.id);
 if(page==='Planos de guerra')return warPlansPage(progress,ctx);
 if(page==='Mapa do mundo')return '<h2>Mapa de Santuário</h2><section class="card"><h3 data-clock>'+bossTime()+'</h3><p>Previsão do calendário · World Boss</p>'+button('worldmap','Abrir mapa do mundo','primary action')+'</section>';
 if(page==='Planejador')return '<h2>Planejador</h2><p class="muted">Escolha o próximo objetivo para acompanhar durante a partida.</p>'+items.filter(i=>!done(i.id)).map(i=>'<div class="card line"><span>'+esc(i.slot)+' · '+esc(i.name)+'</span>'+button('pin',progress.pin===i.id?'◆ Fixado':'◇ Fixar','action',i.id)+'</div>').join('')+(items.every(i=>done(i.id))?'Build concluída.':'');
 if(page==='Aspectos')return '<h2>Aspectos da build</h2>'+items.filter(i=>i.group==='Equipamentos').map(i=>'<section class="card"><h3>'+esc(i.name)+'</h3><p>'+esc(i.slot)+' · '+esc(i.origin||'Origem a confirmar')+'</p>'+check('aspect/'+i.id,'Aspecto obtido')+'</section>').join('');
}
