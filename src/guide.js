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
 if(page==='Mercenários')return mercenaryPage(progress,ctx);
 if(page==='Mecânica da classe')return mechanicPage(progress,ctx);
 if(page==='Mapa do mundo')return '<h2>Mapa de Santuário</h2><section class="card"><h3 data-clock>'+bossTime()+'</h3><p>Previsão do calendário · World Boss</p>'+button('worldmap','Abrir mapa do mundo','primary action')+'</section>';
 if(page==='Planejador')return plannerPage(ctx);
 if(page==='Aspectos')return '<h2>Aspectos da build</h2>'+items.filter(i=>i.group==='Equipamentos').map(i=>'<section class="card"><h3>'+esc(i.name)+'</h3><p>'+esc(i.slot)+' · '+esc(i.origin||'Origem a confirmar')+'</p>'+check('aspect/'+i.id,'Aspecto obtido')+'</section>').join('');
}

// ---------- Planejador: objetivos da build agrupados por tipo ----------
const PLAN_GROUPS=['Equipamentos','Talismãs','Runas','Habilidades'];
// Raridade vem do importador (i.rarity); enquanto não houver, deduz pelo tipo base.
function rarityOf(i){
 if(i.rarity)return i.rarity;
 const b=String(i.base||'');
 return /Mítico|Mythic/i.test(b)?'mythic':/Único|Unique/i.test(b)?'unique':/Lendári|Legendary/i.test(b)?'legendary':'';
}
function plannerFrame(i,cls=''){const r=rarityOf(i);return frame(i,(r?'r-'+r+' ':'')+cls);}
function plannerPage(ctx){
 const {items,progress,item,target}=ctx;
 const st=i=>stateOf(progress,i), isDone=i=>st(i)==='equipado';
 const bar=(n,t)=>'<span class="pbar"><i data-pct="'+(t?Math.round(n/t*20)*5:0)+'"></i></span>';
 const groups=PLAN_GROUPS.map(g=>{const list=items.filter(i=>i.group===g);return {g,list,n:list.filter(isDone).length};}).filter(x=>x.list.length);
 const total=items.length, doneN=items.filter(isDone).length;
 const pinBtn=i=>button('pin',ico('pin')+(progress.pin===i.id?'Fixado':'Fixar'),'ppin'+(progress.pin===i.id?' on':''),i.id,' aria-pressed="'+(progress.pin===i.id)+'" title="Fixar no overlay"');
 const summary='<section class="psum"><div class="ptotal"><b>'+doneN+' de '+total+' concluídos</b>'+bar(doneN,total)+'</div>'+
  '<ul class="pgroups">'+groups.map(x=>'<li class="'+(x.n===x.list.length?'full':'')+'"><span>'+esc(x.g)+'</span><b>'+x.n+' / '+x.list.length+'</b>'+bar(x.n,x.list.length)+'</li>').join('')+'</ul>'+
  '<label class="filter ptoggle"><input id="pending" type="checkbox" '+(pendingOnly?'checked':'')+'><span class="switch'+(pendingOnly?' on':'')+'" aria-hidden="true"></span><span>Só pendentes</span></label></section>';
 const pinned=!!progress.pin&&target.id===progress.pin, ts=st(target);
 const focus=doneN===total?'<section class="ptarget empty">'+ico('checkcircle','cardico ok')+'<div><h3>Build concluída.</h3><p>Todas as peças estão equipadas.</p></div></section>':
  '<section class="ptarget'+(pinned?' pinned':'')+'"><span class="plabel">'+ico(pinned?'pin':'target')+'<span>'+(pinned?'Objetivo fixado':'Próximo objetivo')+'</span></span>'+
  button('select',plannerFrame(target)+'<span class="slottext"><b>'+esc(target.group==='Runas'?target.name:target.slot)+'</b><small>'+esc(target.group==='Runas'?'Runa':target.name)+'</small><small class="porigin">'+esc(target.origin||'Origem a confirmar')+'</small></span>','slot pfocus'+(target.id===item.id?' selected':''),target.id)+
  '<div class="pside">'+badge(target,ts).replace('class="status','class="status pill')+pinBtn(target)+'</div>'+
  (pinned?'':'<p class="phint">Nenhum objetivo fixado. Fixe uma peça para acompanhá-la no overlay.</p>')+'</section>';
 const row=i=>{const s=st(i);return '<div class="prow'+(s==='equipado'?' isdone':'')+(progress.pin===i.id?' pinned':'')+'">'+
  button('select',plannerFrame(i)+'<span class="slottext"><b>'+esc(i.group==='Runas'?i.name:i.slot)+'</b><small>'+esc(i.group==='Runas'?(i.base||'Runa'):i.name)+'</small>'+badge(i,s)+'</span>','slot prowbtn'+(i.id===item.id?' selected':''),i.id)+pinBtn(i)+'</div>';};
 const order={falta:0,conferir:1,mochila:2,equipado:3};
 const sections=groups.map(x=>{
  const list=x.list.filter(i=>!pendingOnly||!isDone(i)).sort((a,b)=>order[st(a)]-order[st(b)]);
  return '<section class="pgroup"><header class="phead"><h3>'+esc(x.g)+'</h3><span>'+x.n+' / '+x.list.length+'</span></header>'+
   (list.length?'<div class="prows">'+list.map(row).join('')+'</div>':'<p class="pempty">'+ico('check')+'<span>Grupo concluído.</span></p>')+'</section>';
 }).join('');
 return '<div class="planner"><h2 class="pagetitle">Planejador</h2><p class="muted psub">Escolha o próximo objetivo para acompanhar durante a partida.</p>'+summary+focus+sections+'</div>';
}
