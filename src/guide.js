// Curated leveling reference. Kept separate from the Maxroll equipment variant.
const levelingGuide='https://d4guides.gg/pt-br/build/barbaro-redemoinho-leveling';
const boards=[['Starter','Glifo Challenger'],['Weapons Master','Troca de arma e geração de Fúria'],['Force of Nature','Glifo Brawl'],['Warbringer','Fúria gasta e Fortificação'],['Flawless Technique','Acertos críticos com a mesma arma']];
let boardIndex=0,nodeIndex=0;
function openWorldMap(){
 if(window.desktop)window.desktop.worldMap();
 else window.open('https://d4guides.gg/en/world-map','_blank','noopener');
}
function paragonTree(progress){
 const nodes=boardLayouts[boardIndex],node=nodes[nodeIndex],id='s16/node/'+boardIndex+'/'+node.row+'/'+node.col;
 const cells=new Set(nodes.map(n=>n.row+','+n.col)),lines=[];
 const spacing=27,offset=19,pos=n=>offset+n*spacing;
 for(const n of nodes)for(const [r,c] of [[n.row+1,n.col],[n.row,n.col+1]])if(cells.has(r+','+c))lines.push('<line x1="'+pos(n.col)+'" y1="'+pos(n.row)+'" x2="'+pos(c)+'" y2="'+pos(r)+'"/>');
 return '<h2>Paragon</h2><div class="boardtabs">'+boards.map(([name],i)=>button('paraboard',name,i===boardIndex?'selected':'',i)).join('')+'</div><div class="paraview"><svg viewBox="0 0 '+(pos(Math.max(...nodes.map(n=>n.col)))+offset)+' '+(pos(Math.max(...nodes.map(n=>n.row)))+offset)+'" aria-label="Quadro de Paragon">'+lines.join('')+nodes.map((n,i)=>{
 const key='s16/node/'+boardIndex+'/'+n.row+'/'+n.col;
 return '<g tabindex="0" role="button" aria-label="'+esc(n.stat||n.type)+'" data-action="paranode" data-value="'+i+'" class="'+(progress.guideChecks?.includes(key)?'allocated ':'')+(nodeIndex===i?'chosen':'')+'"><title>'+esc(n.stat||n.type)+'</title><rect x="'+(pos(n.col)-10)+'" y="'+(pos(n.row)-10)+'" width="20" height="20"/><image href="'+esc(n.icon_path)+'" x="'+(pos(n.col)-10)+'" y="'+(pos(n.row)-10)+'" width="20" height="20"/></g>';
 }).join('')+'</svg><aside class="card"><h3>'+boards[boardIndex][0]+'</h3><p>'+boards[boardIndex][1]+'</p><hr><h3>'+esc(node.name||node.type)+'</h3><p>'+esc(node.stat||'')+'</p>'+button('guidecheck',progress.guideChecks?.includes(id)?'Desmarcar ponto':'Marcar ponto','action',id)+button('guidecheck',progress.guideChecks?.includes('s16/board/'+boards[boardIndex][0])?'Desmarcar quadro':'Concluir quadro','action','s16/board/'+boards[boardIndex][0])+'</aside></div>';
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
 if(page==='Paragon')return paragonTree(progress);
 if(page==='Mapa do mundo')return '<h2>Mapa de Santuário</h2><section class="card"><h3 data-clock>'+bossTime()+'</h3><p>Previsão do calendário · World Boss</p>'+button('worldmap','Abrir mapa do mundo','primary action')+'</section>';
 if(page==='Planejador')return '<h2>Planejador</h2><p class="muted">Escolha o próximo objetivo para acompanhar durante a partida.</p>'+items.filter(i=>!done(i.id)).map(i=>'<div class="card line"><span>'+esc(i.slot)+' · '+esc(i.name)+'</span>'+button('pin',progress.pin===i.id?'◆ Fixado':'◇ Fixar','action',i.id)+'</div>').join('')+(items.every(i=>done(i.id))?'Build concluída.':'');
 if(page==='Aspectos')return '<h2>Aspectos da build</h2>'+items.filter(i=>i.group==='Equipamentos').map(i=>'<section class="card"><h3>'+esc(i.name)+'</h3><p>'+esc(i.slot)+' · '+esc(i.origin||'Origem a confirmar')+'</p>'+check('aspect/'+i.id,'Aspecto obtido')+'</section>').join('');
}
