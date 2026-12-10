const root=document.querySelector('#app'), desk=window.desktop;
const compact=new URLSearchParams(location.search).get('mode')==='compact';
const stateKey='sanctuary.progress.v1';
let data={}, page='Visão geral', selected='', pendingOnly=false, unlocked=false, status='', search='';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const el=id=>document.getElementById(id);
function save(){
  try{
    if(desk){if(!desk.write(data))throw Error();}
    else localStorage.setItem(stateKey,JSON.stringify(data));
  }catch{el('alert').textContent='Falha ao salvar o progresso. Verifique o espaço disponível.';}
}
function context(){
  data.profiles??=['Meu personagem'];data.profile??=data.profiles[0];data.progress??={};
  const build=catalog.find(b=>b.id===data.build)||catalog[0];
  const variant=build.variants.find(v=>v.id===data.variant)||build.variants.find(v=>/endgame/i.test(v.name))||build.variants[0];
  const key=JSON.stringify([data.profile,build.id,variant.id]);
  const progress=data.progress[key]??={done:[],pin:''};
  progress.state??={};
  const items=variant.items, done=id=>progress.done.includes(id);
  const target=items.find(i=>i.id===progress.pin)||items.find(i=>!done(i.id))||items[0];
  const item=items.find(i=>i.id===selected)||target;
  return {build,variant,progress,items,done,target,item};
}
// Item states. "Equipado" is stored in progress.done to stay compatible with earlier saves.
const STATES={
 equipado:{label:'Equipado',skill:'Na barra',icon:'check',cls:'st-ok'},
 mochila:{label:'Na mochila',skill:'Na mochila',icon:'bag',cls:'st-bag'},
 falta:{label:'Falta',skill:'Falta',icon:'dash',cls:'st-miss'},
 conferir:{label:'A conferir',skill:'A conferir',icon:'qmark',cls:'st-check'}
};
function stateOf(progress,i){return progress.done.includes(i.id)?'equipado':(STATES[progress.state[i.id]]?progress.state[i.id]:'falta');}
function setState(progress,id,s){
 progress.done=progress.done.filter(x=>x!==id);delete progress.state[id];
 if(s==='equipado')progress.done.push(id);
 else if(s==='mochila'||s==='conferir')progress.state[id]=s;
}
function stateLabel(i,s){return i.group==='Habilidades'?STATES[s].skill:STATES[s].label;}
function badge(i,s){return '<span class="status '+STATES[s].cls+'">'+ico(STATES[s].icon)+stateLabel(i,s)+'</span>';}
function button(a,label,cls='',val='',extra=''){return '<button class="'+cls+'" data-action="'+a+'" data-value="'+esc(val)+'"'+extra+'>'+label+'</button>';}
const NAV=[
 ['Visão geral','Minhas builds','builds'],['Planejador','Planejador','planner'],['Equipamentos','Itens','items'],
 ['Aspectos','Aspectos','aspects'],['Runas','Runas','runes'],['Árvore de habilidades','Habilidades','skills'],
 ['Paragon','Paragon','paragon'],['Talismãs','Talismãs','star'],['Guia','Guia da build','book'],['Mapa do mundo','Mapa do mundo','map']
];
const WIDE=['Paragon','Árvore de habilidades','Mapa do mundo','Catálogo','Configurações','Guia'];
NAV.splice(NAV.findIndex(n=>n[0]==='Paragon')+1,0,['Planos de guerra','Planos de guerra','warplans']);
WIDE.push('Planos de guerra');
NAV.splice(NAV.findIndex(n=>n[0]==='Planos de guerra')+1,0,['Mercenários','Mercenários','mercenary']);
WIDE.push('Mercenários');
NAV.splice(NAV.findIndex(n=>n[0]==='Planos de guerra')+1,0,['Mecânica da classe','Mecânica','mechanic']);
WIDE.push('Mecânica da classe');
// Ícone do item com os engastes por cima (gemas/runas encaixadas ou espaços vazios), como no Maxroll.
function frame(i,cls=''){
 const socks=Array.isArray(i.sockets)&&i.sockets.length?'<span class="gsocks n'+i.sockets.length+'">'+i.sockets.map(s=>'<i class="gsock'+(s?'':' empty')+'">'+(s?'<img src="'+esc(s)+'" alt="">':'')+'</i>').join('')+'</span>':'';
 return '<span class="frame '+cls+(i.rarity?' r-'+i.rarity:'')+'"><img src="'+esc(i.image)+'" alt="">'+socks+'</span>';
}
function sidebar(){
 const nav=NAV.map(([id,label,icon])=>button('page',ico(icon)+'<span>'+label+'</span>','nav'+(page===id?' active':''),id)).join('');
 return '<aside class="side"><div class="brand"><b>SANCTUARY</b><small>COMPANION</small></div><nav>'+nav+'</nav>'+
  '<footer><label for="profile">'+ico('user')+'Personagem</label>'+dropdown('profile',data.profiles.map(p=>[p,p]),data.profile,'profiledd','Personagem')+
  button('new','+ Novo personagem','sidelink')+button('page',ico('settings')+'<span>Configurações</span>','nav'+(page==='Configurações'?' active':''),'Configurações')+
  (status?button('update',esc(status),'sidelink muted'):'')+'</footer></aside>';
}
function titlebar(build){
 const controls=desk?'':'<span class="winctl" aria-hidden="true"><i>&#8211;</i><i>&#9744;</i><i>&#10005;</i></span>';
 return '<header class="titlebar"><nav class="crumb">'+button('page',ico('home'),'crumbhome','Catálogo',' aria-label="Catálogo de builds"')+'<span class="sep">›</span>'+
  button('page','Minhas builds','crumblink','Catálogo')+'<span class="sep">/</span><b>'+esc(build.hero)+'</b></nav>'+controls+'</header>';
}
function overview(ctx){
 const {build,variant,progress,items,done,item}=ctx;
 const count=items.filter(i=>done(i.id)).length;
 const slot=i=>{const s=stateOf(progress,i);return button('select',frame(i)+'<span class="slottext"><b class="nm r-'+esc(i.rarity||'')+'" title="'+esc(i.title||i.slot)+'">'+esc(i.title||i.slot)+'</b><small class="rt r-'+esc(i.rarity||'')+'">'+esc(i.base)+((i.tip?.affixes||[]).some(a=>a.kind==='horadric')?' <i class="horbadge" title="Afixo horádrico">◈ Horádrico</i>':'')+'</small>'+badge(i,s)+'</span>','slot'+(i.id===item.id?' selected':'')+(pendingOnly&&s==='equipado'?' dim':''),i.id);};
 const tile=i=>button('select',frame(i)+(i.group==='Runas'?'<b>'+esc(i.name)+'</b>':'')+(done(i.id)?'<i class="tick">'+ico('check')+'</i>':''),'tile'+(i.id===item.id?' selected':''),i.id,' title="'+esc(i.name)+'"');
 const group=g=>items.filter(i=>i.group===g);
 return '<div class="top">'+classEmblem+'<h1>'+esc(build.name)+'</h1>'+dropdown('variant',build.variants.map(v=>[v.id,v.name]),variant.id,'variant','Variante')+
  '<span class="count">'+count+' de '+items.length+' concluídos</span></div>'+
  '<div class="board"><img class="portrait" src="'+esc(build.portrait)+'" alt="">'+['left','right'].map(s=>'<div class="rail '+s+'">'+group('Equipamentos').filter(i=>i.side===s).map(slot).join('')+'</div>').join('')+'</div>'+
  '<section class="band"><h3 class="label">Runas</h3><div class="runes">'+group('Runas').map(tile).join('')+'</div></section>'+
  '<section class="band"><h3 class="label">Habilidades</h3><div class="skillbar">'+group('Habilidades').map(tile).join('')+'</div></section>';
}
function listPage(title,list,ctx){
 const {progress,item,build,variant}=ctx;
 // Troca de versão da build (Starter, Midgame…) também nas listas (Itens, Runas, Talismãs).
 return '<div class="listhead"><h2 class="pagetitle">'+title+'</h2>'+dropdown('variant',build.variants.map(v=>[v.id,v.name]),variant.id,'variant','Variante')+'</div><label class="filter"><input id="pending" type="checkbox" '+(pendingOnly?'checked':'')+'> Só pendentes</label><div class="list">'+
  list.filter(i=>!pendingOnly||stateOf(progress,i)!=='equipado').map(i=>button('select',frame(i)+'<span class="slottext"><b class="nm r-'+esc(i.rarity||'')+'">'+esc(i.title||i.name)+'</b><small><span class="rt r-'+esc(i.rarity||'')+'">'+esc(i.base)+'</span> · '+esc(i.slot)+'</small>'+badge(i,stateOf(progress,i))+'</span>','slot row'+(i.id===item.id?' selected':''),i.id)).join('')+'</div>';
}
function details(ctx){
 const {build,progress,item}=ctx, s=stateOf(progress,item), equip=item.group==='Equipamentos';
 const card=(icon,cls,title,body,action='',val='',chev=true)=>{
  const inner=ico(icon,'cardico '+cls)+'<div class="cardbody"><h3>'+title+'</h3>'+body+'</div>'+(chev&&action?ico('chevron','chev'):'');
  return action?button(action,inner,'dcard',val):'<section class="dcard">'+inner+'</section>';
 };
 const seg='<div class="seg" role="group" aria-label="Estado da peça">'+Object.keys(STATES).map(k=>button('state',ico(STATES[k].icon)+stateLabel(item,k),'segbtn '+STATES[k].cls+(k===s?' on':''),item.id+'|'+k,' aria-pressed="'+(k===s)+'"')).join('')+'</div>';
 const stats=(item.tip?.affixes||[]).filter(a=>!a.kind||a.kind==='tempered');
 const goal=stats.length?'<ul class="goal">'+stats.map(a=>'<li class="'+(a.kind||'')+(a.greater?' greater':'')+'">'+fmt(a.text)+'</li>').join('')+'</ul>'
  :equip?esc(item.base)+'. Atributos a conferir no guia da build.':item.group==='Runas'?'Engastar a runa '+esc(item.name)+' conforme o guia da build.':'Colocar esta habilidade na barra conforme o guia da build.';
 const aspectText=(item.tip?.affixes||[]).filter(a=>a.kind==='aspect').map(a=>fmt(a.text)).join('<br>');
 // Mecânica da temporada: afixo horádrico (bônus que vale com o conjunto ativo no Selo).
 const hor=(item.tip?.affixes||[]).filter(a=>a.kind==='horadric');
 const horadric=hor.length?'<section class="dcard horcard">'+ico('aspects','cardico set')+'<div class="cardbody"><h3>Afixo horádrico</h3>'+hor.map(a=>{const [set,...rest]=a.text.split('\n');return '<p class="horset">'+fmt(set.replace(/:$/,''))+'</p><p>'+fmt(rest.join(' ')||set)+'</p>';}).join('')+'<p class="muted small">Ativo quando o conjunto correspondente está ativo no Selo (Talismãs).</p></div></section>':'';
 const aspectId='aspect/'+item.id, aspectDone=progress.guideChecks?.includes(aspectId);
 const aspect=equip?button('guidecheck',ico('flame','cardico fire')+'<div class="cardbody"><h3>'+(/Único|Mítico/.test(item.base)?(aspectDone?'Poder único obtido':'Poder único'):(aspectDone?'Aspecto obtido':'Aspecto pendente'))+'</h3><div class="aspect"><span class="frame small">'+ico('aspects')+'</span><div><b>'+esc(item.name)+'</b><p>'+(aspectText||(aspectDone?'Marcado como obtido. Clique para desmarcar.':'Clique quando tiver o aspecto no Códice ou numa peça.'))+'</p></div></div></div>'+ico(aspectDone?'check':'chevron','chev'),'dcard',aspectId):'';
 const chips=item.origin?'<p>'+esc(item.origin)+'</p>':'<div class="chips"><span class="chip">'+ico('dungeon')+'Origem ainda não cadastrada</span></div>';
 const where=card('pin','gold','Onde conseguir',chips,'','',false);
 const source=item.source?card('link','gold','Fonte confirmada','<p>Abrir a página de referência deste item.</p>','url',item.source):card('question','muted','Fonte a confirmar','<p>A fonte exata '+(equip?'deste aspecto':'deste item')+' ainda não foi confirmada.</p>','','',false);
 const pinned=progress.pin===item.id;
 return '<aside class="detail"><div class="dhead">'+frame(item,'big')+'<div class="dtitle r-'+esc(item.rarity||'')+'"><h2>'+esc(item.group==='Runas'?item.name:item.slot)+'</h2><p>'+esc(equip?item.base:item.group==='Runas'?'Runa':item.name)+'</p></div>'+badge(item,s).replace('class="status','class="status pill')+'</div>'+
  card('checkcircle','ok',equip?'Sua peça':'Seu progresso','<p>'+esc(item.base)+(equip?' · '+esc(/Único|Mítico|Unique|Mythic/.test(item.base)||/^aspec/i.test(item.name)?item.name:(item.aspectName||'Aspecto '+item.name)):'')+'</p>'+seg,'','',false)+
  card('target','gold','Objetivo da build',(goal.startsWith('<ul')?goal:'<p>'+goal+'</p>'),'url',build.guide)+aspect+horadric+where+source+
  button('pin',ico('layers','cardico muted')+'<h3>Fixar no overlay</h3><span class="switch'+(pinned?' on':'')+'" role="switch" aria-checked="'+pinned+'"></span>','dcard toggle',item.id)+
  '<div class="dlinks">'+button('compact',ico('overlay')+'Abrir overlay compacto','dlink')+button('url',ico('link')+'Guia no Maxroll','dlink',build.guide)+'</div></aside>';
}
let appVersion='';
function perfCard(){
 const on=data.gpu!==false;
 return '<section class="card updates"><h3>Desempenho</h3><label class="filter"><input id="gpu" type="checkbox" '+(on?'checked':'')+'> Aceleração de vídeo (GPU)</label><p class="muted">Desligue se o jogo perder FPS com o app aberto. Vale depois de reiniciar o app. No modo overlay, a janela principal é descarregada para liberar memória.</p></section>';
}
function updatesCard(){
 const ready=status==='Reiniciar para atualizar';
 return '<section class="card updates"><h3>Atualizações</h3><p>Versão instalada: <b>'+esc(appVersion||'prévia no navegador')+'</b></p><p class="muted">O app procura atualizações ao abrir e a cada 6 horas. A atualização baixada é instalada ao reiniciar ou ao fechar o app.</p><p class="upstatus">'+esc(status||'Atualizações disponíveis na edição instalada.')+'</p>'+
  (ready?button('update','Reiniciar e instalar agora','action primary'):button('checkupdate','Verificar atualizações agora','action'))+'</section>';
}
function settings(){
 return '<h2 class="pagetitle">Configurações</h2><form class="card" id="prefs"><p>Idioma / Language</p>'+dropdown('lang',[['pt','Português (Brasil)'],['en','English']],LANG,'langdd','Idioma / Language')+'<p>Atalho do overlay (mostra/esconde o app por cima do jogo)</p><input required name="overview" value="'+esc(data.keys?.[0]||'Ctrl+D')+'"><p>Atalho de interação (só no overlay compacto)</p><input required name="interactive" value="'+esc(data.keys?.[1]||'Ctrl+Shift+F10')+'"><p>Opacidade do overlay</p><p class="muted">Use o jogo em "Tela cheia em janela" (sem bordas) para o overlay aparecer por cima.</p><input name="opacity" type="range" min="45" max="100" value="'+(data.opacity||95)+'"><p><button class="action primary">Salvar preferências</button></p></form>'+perfCard()+updatesCard();
}
function show(){
 ddClose(false);
 const ctx=context(),{build,progress,items,done,target}=ctx;
 const count=items.filter(i=>done(i.id)).length;
 let html='';
 if(compact){
  html='<section class="compact"><header class="line"><b>'+esc(build.name)+'</b><small>'+count+' / '+items.length+'</small></header><div class="ctarget">'+frame(target)+'<div><h2>'+esc(target.slot)+'</h2><p>'+esc(target.base)+' · '+esc(target.name)+'</p>'+badge(target,stateOf(progress,target))+'</div></div><p class="corigin">'+esc(target.origin||'Origem a confirmar')+'</p>'+button('done',done(target.id)?'Desmarcar':'Marcar equipado','action',target.id)+' '+button('overview','Visão geral','action')+'<footer><span data-clock>'+bossTime()+'</span><br>'+esc(data.keys?.[1]||'Ctrl+Shift+F10')+' · '+(unlocked?'Interativo':'Ativar interação')+'</footer></section>';
 }else{
  let body='';
  if(page==='Visão geral')body=overview(ctx);
  else if(page==='Catálogo')body='<h2 class="pagetitle">Minhas builds</h2><input id="search" placeholder="Buscar build ou classe" value="'+esc(search)+'"><div class="list" id="results"></div>';
  else if(page==='Configurações')body=settings();
  else if(page==='Equipamentos')body=listPage('Itens',items.filter(i=>i.group==='Equipamentos'),ctx);
  else if(page==='Runas')body=listPage('Runas',items.filter(i=>i.group==='Runas'),ctx);
  else if(page==='Talismãs')body=listPage('Talismãs',items.filter(i=>i.group==='Talismãs'),ctx);
  else if(page==='Guia')body=buildGuide(ctx);
  else body='<div class="guide">'+guidePage(page,ctx)+'</div>';
  const wide=WIDE.includes(page);
  html='<div class="layout'+(wide?' wide':'')+'">'+sidebar()+titlebar(build)+'<main class="middle page-'+esc(page.replace(/\W+/g,'-'))+'">'+body+'</main>'+(wide?'':details(ctx))+'</div>';
 }
 root.innerHTML=html;
 document.querySelector('.tip.on')?.classList.remove('on');
 translateDom(root);
 if(el('results'))results();
}
function results(){el('results').innerHTML=catalog.filter(b=>(b.name+' '+b.hero).toLowerCase().includes(search.toLowerCase())).map(b=>button('build','<img src="'+esc(b.portrait)+'" alt=""><span><b>'+esc(b.name)+'</b><small>'+esc(b.hero)+' · '+b.variants.map(v=>esc(v.name)).join(', ')+'</small></span>','card buildcard',b.id)).join('')||'Nenhuma build encontrada.';}
// Scale the whole layout from the approved 1672 × 941 composition so proportions hold at any window size.
function fit(){
 if(compact)return;
 const z=Math.max(.62,Math.min(1.4,Math.min(innerWidth/1672,innerHeight/941)));
 root.style.zoom=z;root.style.width=innerWidth/z+'px';root.style.height=innerHeight/z+'px';
 root.classList.toggle('narrow',innerWidth/z<1560);
}
addEventListener('resize',fit);fit();
root.onclick=e=>{
 const btn=e.target.closest('[data-action]');if(!btn)return;
 const a=btn.dataset.action,v=btn.dataset.value,{progress,done}=context();
 if(/^st(node|var|zoom)$/.test(a)&&!skillTreeAction(a,v))return;
 if(a.startsWith('pg')){if(paragonAction(a,v))show();return;}
 if(/^wp(node|variant|tree|zoom)$/.test(a)){if(warPlansAction(a,v))show();return;}
 if(/^mc(node|support|variant)$/.test(a)){if(mercenaryAction(a,v))show();return;}
 if(/^mh(variant|sel)$/.test(a)){if(mechanicAction(a,v))show();return;}
 if(a==='guidecheck'){progress.guideChecks??=[];progress.guideChecks=progress.guideChecks.includes(v)?progress.guideChecks.filter(k=>k!==v):[...progress.guideChecks,v];save();}
 if(a==='select')selected=v;
 if(a==='guidetab')guideTab=v;
 if(a==='page'){page=v;if(v==='Mapa do mundo')openWorldMap();}
 if(a==='worldmap')openWorldMap();
 if(a==='done'){setState(progress,v,done(v)?'falta':'equipado');save();}
 if(a==='state'){const [id,s]=v.split('|');setState(progress,id,s);save();}
 if(a==='pin'){progress.pin=progress.pin===v?'':v;save();}
 if(a==='build'){data.build=v;data.variant='';selected='';page='Visão geral';save();}
 if(a==='new'){const dialog=document.createElement('dialog');dialog.innerHTML='<form><label>Nome do personagem <input required maxlength="50"></label><button class="action">Criar</button><button type="button" class="action">Cancelar</button></form>';document.body.append(dialog);dialog.querySelector('[type=button]').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();dialog.querySelector('form').onsubmit=ev=>{ev.preventDefault();const name=dialog.querySelector('input').value.trim();if(!name)return;if(!data.profiles.includes(name))data.profiles.push(name);data.profile=name;selected='';save();dialog.close();show();};dialog.showModal();return;}
 if(a==='url'){if(desk)desk.url(v);else window.open(v,'_blank','noopener');return;}
 if(a==='update'){if(status==='Reiniciar para atualizar')desk?.restart();return;}
 if(a==='checkupdate'){if(desk?.checkUpdate){status='Buscando atualização…';desk.checkUpdate();}else status='Disponível só no app instalado.';}
 if(a==='compact'||a==='overview'){if(desk)desk.mode(a);else location.search=a==='compact'?'?mode=compact':'';return;}
 show();
};
root.oninput=e=>{
 if(e.target.id==='search'){search=e.target.value;results();}
 // Opacidade aplicada na hora, sem precisar salvar.
 if(e.target.name==='opacity'){data.opacity=Number(e.target.value);desk?.opacity?.(data.opacity);clearTimeout(root._op);root._op=setTimeout(save,300);}
};
root.onchange=e=>{
 if(e.target.id==='profile'){data.profile=e.target.value;selected='';save();}
 else if(e.target.id==='variant'){data.variant=e.target.value;selected='';save();}
 else if(e.target.id==='pending')pendingOnly=e.target.checked;
 else if(e.target.id==='gpu'){data.gpu=e.target.checked;save();}
 else if(e.target.id==='lang'){data.lang=e.target.value;setLang(data.lang);save();}
 else return;
 show();
};
root.onsubmit=async e=>{if(e.target.id!=='prefs')return;e.preventDefault();const f=new FormData(e.target),keys=[f.get('overview').trim(),f.get('interactive').trim()],opacity=Number(f.get('opacity'));
 if(desk && !await desk.prefs(keys,opacity)){el('alert').textContent='Atalho inválido ou em uso. Escolha outra combinação.';return;}
 el('alert').textContent='';data.keys=keys;data.opacity=opacity;save();show();};
(async()=>{
 try{data=desk?await desk.read():JSON.parse(localStorage.getItem(stateKey)||'{}');}
 catch{el('alert').textContent='Falha ao abrir o progresso salvo. Reinicie o aplicativo.';return;}
 setLang(data.lang||'pt');
 if(desk){status=await desk.status();appVersion=await desk.version?.()||'';desk.onStatus(v=>{status=v;show();});desk.sync(v=>{data=v;if((data.lang||'pt')!==LANG)setLang(data.lang);show();});desk.interaction(v=>{unlocked=v;show();});}
 show();
})();

root.addEventListener('keydown',e=>{
 if(e.target.matches('.st-svg [data-action],.pg [data-action],.paragon [data-action]') && ['Enter',' '].includes(e.key)){
   e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));return;
 }
 if(!e.target.matches('#prefs input[name=overview],#prefs input[name=interactive]'))return;
 if(['Tab','Shift','Alt','Control','Meta'].includes(e.key))return;
 const mods=[e.ctrlKey?'Ctrl':'',e.altKey?'Alt':'',e.shiftKey?'Shift':'',e.metaKey?'Super':''].filter(Boolean);
 if(!mods.length && !/^F(\d{1,2})$/.test(e.key))return;
 e.preventDefault();e.target.value=[...mods,e.key.toUpperCase()].join('+');
});

// ---------- Item tooltip (game-style, shown on hover) ----------
const tipEl=document.createElement('div');tipEl.className='tip';tipEl.setAttribute('role','tooltip');document.body.append(tipEl);
function fmt(text){return esc(text).replace(/\{([^}]+)\}/g,'<em>$1</em>').replace(/__([^_]+)__/g,'<u>$1</u>').replace(/(\[[^\]]+\])/g,'<span class="rng">$1</span>').replace(/\n/g,'<br>');}
const runeSrc=r=>r.includes('/')?r:'assets/'+r+'.webp';
function tipHtml(i){
 const t=i.tip;
 if(!t)return '<h4>'+esc(i.slot)+'</h4><p class="tip-type">'+esc(i.base)+'</p><hr><p class="tip-aspect">'+(i.group==='Equipamentos'?esc(/^aspecto/i.test(i.name)?i.name:'Aspecto: '+i.name):esc(i.name))+'</p><p class="tip-muted">Atributos ainda não cadastrados para esta peça.</p>';
 const mark={cube:'<i class="mk cube">◈</i>',implicit:'<i class="mk dot">◇</i>',horadric:'<i class="mk hor">◈</i>',skill:'<i class="mk dot">·</i>',tempered:'<i class="mk anvil"><svg viewBox="0 0 24 14"><path d="M0 2h18l6-2v3l-5 3v3h-4l2 5H7l2-5H5C2 9 0 6 0 2z"/></svg></i>',aspect:'<i class="mk star">★</i>'};
 return '<h4>'+esc(t.name)+'</h4><p class="tip-type">'+esc(t.type)+'</p>'+(t.power?'<p class="tip-power">'+esc(t.power)+'</p>':'')+'<hr>'+
  (t.base?'<p class="tip-base">'+esc(t.base)+'</p>':'')+
  '<ul>'+(t.affixes||[]).map(a=>'<li class="'+(a.kind||'')+(a.greater?' greater':'')+'">'+(a.greater&&!a.kind?'<i class="mk gr">✦</i>':mark[a.kind]||'<i class="mk dot">◆</i>')+'<span>'+fmt(a.text)+(a.range?' <span class="rng">'+esc(a.range)+'</span>':'')+'</span></li>').join('')+'</ul>'+
  (t.sockets||[]).map(s=>'<div class="sock"><span class="runes">'+s.runes.map(r=>'<img src="'+esc(runeSrc(r))+'" alt="">').join('')+'</span><div><p class="sockhead"><b>'+esc(s.name)+'</b> <span class="rng">'+esc(s.cost||'')+'</span>'+(s.title?' - <b>'+esc(s.title)+'</b>':'')+'</p>'+
   (s.lines||[]).map(l=>'<p class="tone-'+esc(l.tone||'')+'">'+fmt(l.text)+'</p>').join('')+'</div></div>').join('')+(t.set?'<div class="tipset"><b>'+esc(t.set.name)+'</b>'+t.set.bonuses.map(x=>'<p><span>('+x.req+')</span> '+fmt(x.text)+'</p>').join('')+'</div>':'')+(t.flavor?'<p class="flavor">'+esc(t.flavor)+'</p>':'');
}
function placeTip(target){
 const z=parseFloat(root.style.zoom)||1, r=target.getBoundingClientRect();
 tipEl.style.zoom=z;tipEl.classList.add('on');
 const w=tipEl.offsetWidth*z,h=tipEl.offsetHeight*z;
 let x=r.right+10; if(x+w>innerWidth-8)x=r.left-w-10; if(x<8)x=8;
 let y=Math.min(Math.max(8,r.top-10),innerHeight-h-8);
 tipEl.style.left=x/z+'px';tipEl.style.top=y/z+'px';
}
root.addEventListener('mouseover',e=>{
 const b=e.target.closest('.slot,.tile,.frame.big');if(!b||compact)return;
 const id=b.dataset.value||context().item.id, i=context().items.find(x=>x.id===id);if(!i)return;
 tipEl.innerHTML=tipHtml(i);tipEl.className='tip r-'+(i.rarity||'');placeTip(b);
});
root.addEventListener('mouseout',e=>{const b=e.target.closest('.slot,.tile,.frame.big');if(b&&!b.contains(e.relatedTarget))tipEl.classList.remove('on');});
root.addEventListener('click',()=>tipEl.classList.remove('on'),true);

// ---------- Guia da build (notas importadas do Maxroll) ----------
const NOTE_TITLES={equipment:'Equipamentos',skills:'Habilidades',paragon:'Paragon',mercenary:'Mercenário',warPlans:'Planos de guerra',lootFilter:'Filtro de itens',rotation:'Rotação'};
let guideTab='';
function noteBlocks(list){
 let html='',open=false;
 for(const b of list||[]){
  if(b.t==='li'){if(!open){html+='<ul>';open=true;}html+='<li>'+esc(b.text)+'</li>';continue;}
  if(open){html+='</ul>';open=false;}
  html+=b.t==='h'?'<h4>'+esc(b.text)+'</h4>':'<p>'+esc(b.text)+'</p>';
 }
 return html+(open?'</ul>':'');
}
function buildGuide(ctx){
 const {build,variant}=ctx, notes=variant.notes||{};
 const tabs=[['intro','Introdução'],...Object.keys(notes).filter(k=>notes[k]?.length).map(k=>[k,NOTE_TITLES[k]||k]),...(variant.faqs?.length?[['faq','FAQ']]:[]),...(build.changelog?.length?[['changelog','Changelog']]:[])];
 if(!tabs.some(([k])=>k===guideTab))guideTab='intro';
 let body='';
 if(guideTab==='intro')body=noteBlocks(build.intro)+(variant.mercenary?'<h4>Mercenários</h4><p>Contratado: <b>'+esc(variant.mercenary.hired)+'</b> · Reforço: <b>'+esc(variant.mercenary.reinforcement)+'</b></p>':'');
 else if(guideTab==='faq')body=variant.faqs.map(f=>'<details><summary>'+esc(f.title)+'</summary>'+noteBlocks(f.body)+'</details>').join('');
 else if(guideTab==='changelog')body=build.changelog.map(c=>'<h4>'+esc(c.date)+'</h4>'+noteBlocks(c.body)).join('');
 else body=noteBlocks(notes[guideTab]);
 const src=build.source?'<p class="muted small">Fonte: Maxroll · perfil '+esc(build.source.profile)+' · Temporada '+esc(build.source.season)+' · atualizado '+esc(build.source.updated)+'</p>':'';
 return '<div class="guidehead"><h2 class="pagetitle">Guia da build · '+esc(variant.name)+'</h2>'+button('url',ico('link')+'Abrir no Maxroll','action',build.guide)+'</div>'+src+
  '<div class="guidetabs">'+tabs.map(([k,l])=>button('guidetab',esc(l),k===guideTab?'on':'',k)).join('')+'</div><article class="guidetext">'+body+'</article>';
}
