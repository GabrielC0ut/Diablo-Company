const root=document.querySelector('#app'), desktop=window.desktop;
const compact=new URLSearchParams(location.search).get('mode')==='compact';
const stateKey='sanctuary.progress.v1';
let data={}, page='Visão geral', selected='', pendingOnly=false, unlocked=false, status='', search='';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const el=id=>document.getElementById(id);
function save(){
  try{
    if(desktop){if(!desktop.write(data))throw Error();}
    else localStorage.setItem(stateKey,JSON.stringify(data));
  }catch{el('alert').textContent='Falha ao salvar o progresso. Verifique o espaço disponível.';}
}
function context(){
  data.profiles??=['Meu personagem'];data.profile??=data.profiles[0];data.progress??={};
  const build=catalog.find(b=>b.id===data.build)||catalog[0];
  const variant=build.variants.find(v=>v.id===data.variant)||build.variants[0];
  const key=JSON.stringify([data.profile,build.id,variant.id]);
  const progress=data.progress[key]??={done:[],pin:''};
  const items=variant.items, done=id=>progress.done.includes(id);
  const target=items.find(i=>i.id===progress.pin)||items.find(i=>!done(i.id))||items[0];
  const item=items.find(i=>i.id===selected)||target;
  return {build,variant,progress,items,done,target,item};
}
function button(a,label,cls='',val=''){return '<button class="'+cls+'" data-action="'+a+'" data-value="'+esc(val)+'">'+label+'</button>';}
function options(list,current){return list.map(([id,name])=>'<option value="'+esc(id)+'" '+(current===id?'selected':'')+'>'+esc(name)+'</option>').join('');}
function show(){
 const {build,variant,progress,items,done,target,item}=context();
 const count=items.filter(i=>done(i.id)).length;
 const pic=i=>'<img src="'+esc(i.image)+'" alt="">';
 const marker=i=>done(i.id)?'✓ Concluído':'○ Pendente';
 const state=i=>(done(i.id)&&pendingOnly?' dim':'')+(i.id===item.id?' selected':'');
 const slot=i=>button('select',pic(i)+'<span><b>'+esc(i.slot)+'</b><small>'+esc(i.name)+'</small><small class="'+(done(i.id)?'ok':'')+'">'+marker(i)+'</small></span>','slot'+state(i),i.id);
 const tile=i=>button('select',pic(i)+'<small>'+esc(i.name)+'</small>'+(done(i.id)?'<b class="tick">✓</b>':''),'tile'+state(i),i.id);
 let html='';
 if(compact){
 html='<section class="compact"><header class="line"><b>'+esc(build.name)+'</b><small>'+count+' / '+items.length+'</small></header><h2>'+esc(target.slot)+' · '+esc(target.name)+'</h2><p>'+esc(target.origin||'Origem a confirmar')+'</p>'+button('done',done(target.id)?'Desmarcar':'Marcar concluído','action',target.id)+' '+button('overview','Visão geral','action')+'<footer><span data-clock>'+bossTime()+'</span><br>'+esc(data.keys?.[1]||'Ctrl+Shift+F10')+' · '+(unlocked?'Interativo':'Ativar interação')+'</footer></section>';
 }else{
 const nav=['Minhas builds','Visão geral','Planejador','Equipamentos','Aspectos','Runas','Habilidades','Árvore de habilidades','Paragon','Mapa do mundo','Configurações'];
 const side='<aside class="side"><div class="brand">SANCTUARY<small>COMPANION</small></div>'+nav.map((n,k)=>button('page','<img alt="" src="assets/nav'+[0,0,1,2,3,4,5,5,3,6,1][k]+'.webp">'+n,'nav '+(page===n?'active':''),n)).join('')+'<footer><label for="profile">Personagem</label><select id="profile">'+options(data.profiles.map(p=>[p,p]),data.profile)+'</select>'+button('new','+ Novo personagem','')+button('update',esc(status),'muted')+'</footer></aside>';
 const head='<div class="crumb">Minhas builds　/　'+esc(build.hero)+'</div><div class="top"><h1>'+esc(build.name)+'</h1><select aria-label="Variante" id="variant">'+options(build.variants.map(v=>[v.id,v.name]),variant.id)+'</select></div>';
 const tools='<div class="tools"><span>'+count+' de '+items.length+' concluídos</span><label><input id="pending" type="checkbox" '+(pendingOnly?'checked':'')+'> Só pendentes</label></div>';
 const band=g=>'<section class="band"><h3>'+g+'</h3>'+items.filter(i=>i.group===g).map(tile).join('')+'</section>';
 let body='';
 if(page==='Visão geral')body=tools+'<div class="board"><img class="portrait" src="'+esc(build.portrait)+'" alt="">'+['left','right'].map(s=>'<div class="rail">'+items.filter(i=>i.side===s).map(slot).join('')+'</div>').join('')+'</div>'+band('Runas')+band('Habilidades');
 else if(page==='Minhas builds')body='<h2>Catálogo</h2><input id="search" placeholder="Buscar build ou classe" value="'+esc(search)+'"><div class="list" id="results"></div>';
 else if(page==='Configurações')body='<h2>Configurações</h2><form class="card" id="prefs"><p>Atalho da visão geral</p><input required name="overview" value="'+esc(data.keys?.[0]||'Ctrl+D')+'"><p>Atalho de interação</p><input required name="interactive" value="'+esc(data.keys?.[1]||'Ctrl+Shift+F10')+'"><p>Opacidade do overlay</p><input name="opacity" type="range" min="45" max="100" value="'+(data.opacity||95)+'"><p><button class="action">Salvar preferências</button></p></form>';
 else if(['Planejador','Aspectos','Mapa do mundo','Paragon','Árvore de habilidades'].includes(page))body=guidePage(page,context());
 else body=tools+'<div class="list">'+items.filter(i=>i.group===page&&(!pendingOnly||!done(i.id))).map(slot).join('')+'</div>';
 const card=(title,body)=>'<section class="card"><h3>'+title+'</h3>'+body+'</section>';
 const details='<aside class="detail"><div class="itemhead">'+pic(item)+'<div><h2>'+esc(item.slot)+'</h2>'+esc(item.name)+'</div></div>'+card('Meu progresso',button('done',marker(item),'action '+(done(item.id)?'ok':''),item.id))+card('Objetivo da build','<p>'+esc(item.group==='Equipamentos'?'Usar '+item.slot.toLowerCase()+' com '+item.name:item.group==='Runas'?'Adicionar a runa '+item.name:'Conferir o ícone da habilidade na '+item.name.toLowerCase())+'.</p>')+card('Onde conseguir','<p>'+esc(item.origin||'Origem a confirmar')+'</p>'+(item.source?button('url','Consultar fonte ↗','action',item.source):''))+button('pin',progress.pin===item.id?'◆ Desafixar objetivo':'◇ Fixar no overlay','action full',item.id)+button('compact','Abrir overlay compacto','primary action full')+button('url','Abrir guia no Maxroll ↗','action full',build.guide)+'</aside>';
 html='<div class="layout '+(['Paragon','Árvore de habilidades','Mapa do mundo'].includes(page)?'wide':'')+'">'+side+'<main class="middle">'+head+body+'</main>'+(['Paragon','Árvore de habilidades','Mapa do mundo'].includes(page)?'':details)+'</div>';
 }
 root.innerHTML=html;
 if(el('results'))results();
}
function results(){el('results').innerHTML=catalog.filter(b=>(b.name+' '+b.hero).toLowerCase().includes(search.toLowerCase())).map(b=>button('build','<b>'+esc(b.name)+'</b> · '+esc(b.hero),'card',b.id)).join('')||'Nenhuma build encontrada.';}
root.onclick=e=>{
 const btn=e.target.closest('[data-action]');if(!btn)return;
 const a=btn.dataset.action,v=btn.dataset.value,{progress,done}=context();
 if(a==='arena')arena=Number(v);
 if(a==='guidecheck'){progress.guideChecks??=[];progress.guideChecks=progress.guideChecks.includes(v)?progress.guideChecks.filter(k=>k!==v):[...progress.guideChecks,v];save();}
 if(a==='select')selected=v;
 if(a==='page'){page=v;if(v==='Mapa do mundo')openWorldMap();}
 if(a==='worldmap')openWorldMap();
 if(a==='branch')branchIndex=Number(v);
 if(a==='paraboard'){boardIndex=Number(v);nodeIndex=0;}
 if(a==='paranode')nodeIndex=Number(v);
 if(a==='done'){progress.done=done(v)?progress.done.filter(id=>id!==v):[...progress.done,v];save();}
 if(a==='pin'){progress.pin=progress.pin===v?'':v;save();}
 if(a==='build'){data.build=v;data.variant='';selected='';page='Visão geral';save();}
 if(a==='new'){const dialog=document.createElement('dialog');dialog.innerHTML='<form><label>Nome do personagem <input required maxlength="50"></label><button class="action">Criar</button><button type="button" class="action">Cancelar</button></form>';document.body.append(dialog);dialog.querySelector('[type=button]').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();dialog.querySelector('form').onsubmit=ev=>{ev.preventDefault();const name=dialog.querySelector('input').value.trim();if(!name)return;if(!data.profiles.includes(name))data.profiles.push(name);data.profile=name;selected='';save();dialog.close();show();};dialog.showModal();return;}
 if(a==='url'){if(desktop)desktop.url(v);else window.open(v,'_blank','noopener');return;}
 if(a==='update'){if(status==='Reiniciar para atualizar')desktop?.restart();return;}
 if(a==='compact'||a==='overview'){if(desktop)desktop.mode(a);else location.search=a==='compact'?'?mode=compact':'';return;}
 show();
};
root.oninput=e=>{if(e.target.id==='search'){search=e.target.value;results();}};
root.onchange=e=>{
 if(e.target.id==='profile'){data.profile=e.target.value;selected='';save();}
 else if(e.target.id==='variant'){data.variant=e.target.value;selected='';save();}
 else if(e.target.id==='pending')pendingOnly=e.target.checked;
 else return;
 show();
};
root.onsubmit=async e=>{if(e.target.id!=='prefs')return;e.preventDefault();const f=new FormData(e.target),keys=[f.get('overview').trim(),f.get('interactive').trim()],opacity=Number(f.get('opacity'));
 if(desktop && !await desktop.prefs(keys,opacity)){el('alert').textContent='Atalho inválido ou em uso. Escolha outra combinação.';return;}
 el('alert').textContent='';data.keys=keys;data.opacity=opacity;save();show();};
(async()=>{
 try{data=desktop?await desktop.read():JSON.parse(localStorage.getItem(stateKey)||'{}');}
 catch{el('alert').textContent='Falha ao abrir o progresso salvo. Reinicie o aplicativo.';return;}
 if(desktop){status=await desktop.status();desktop.onStatus(v=>{status=v;show();});desktop.sync(v=>{data=v;show();});desktop.interaction(v=>{unlocked=v;show();});}
 show();
})();

root.addEventListener('keydown',e=>{
 if(e.target.matches('.paraview svg [data-action],.skillbranch [data-action]') && ['Enter',' '].includes(e.key)){
   e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));return;
 }
 if(!e.target.matches('#prefs input[name=overview],#prefs input[name=interactive]'))return;
 if(['Tab','Shift','Alt','Control','Meta'].includes(e.key))return;
 const mods=[e.ctrlKey?'Ctrl':'',e.altKey?'Alt':'',e.shiftKey?'Shift':'',e.metaKey?'Super':''].filter(Boolean);
 if(!mods.length && !/^F(\d{1,2})$/.test(e.key))return;
 e.preventDefault();e.target.value=[...mods,e.key.toUpperCase()].join('+');
});
