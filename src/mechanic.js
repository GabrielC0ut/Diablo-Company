// Mecânica da classe: o bloco de mecânica do guia Maxroll (lateral do equipamento) com o que o planner guarda por variante.
// - Bárbaro: perícias das armas do arsenal + técnica (moldura vermelha), e quais habilidades usam cada arsenal.
// - Bruxo: fragmento de alma escolhido e o sub-fragmento dele.
// - Outras classes: aviso de que a build não tem escolhas de mecânica no planner.
// Dados: MECHANICS (src/mechanic-data.js, gerado por scripts/extract-mechanic.cjs a partir de data/generated/mechanic).
// Molduras: sprites do planner em assets/mechanic/spec-barbarian.webp e spec-warlock.webp (mesmos recortes do guia).
iconPaths.mechanic='<path d="M4 20L15 9M15 9l1-5 4-1-1 4-5 1M20 20L9 9M9 9L8 4 4 3l1 4 5 1"/><path d="M6.5 15.5l2 2M17.5 15.5l-2 2"/>';
const MECH={build:'',variant:'',sel:''};
let MECHDATA=null;
function mechUse(buildId){
 MECHDATA=MECHANICS[buildId+'|'+LANG]||MECHANICS[buildId+'|en']||null;
 if(buildId!==MECH.build){MECH.build=buildId;MECH.variant='';MECH.sel='';}
 return MECHDATA;
}
function mechVariant(appVariant){
 const by=n=>MECHDATA.variants.find(v=>v.name===n);
 return by(MECH.variant)||by(appVariant)||by('Endgame')||MECHDATA.variants[0];
}
const mechFmt=s=>esc(s).replace(/\{([^}]+)\}/g,'<b class="wpnum">$1</b>').replace(/__([^_]+)__/g,'<b class="wpimp">$1</b>').replace(/\n/g,'<br>');
const mechIcon=src=>src&&!(MECHDATA.missingIcons||[]).includes(src)?src:'';
const mechExp=power=>MECHDATA.expertise.find(e=>e.power===power);
const mechArs=key=>MECHDATA.arsenals.find(a=>a.key===key)||{name:key,short:key};

// ---------- Bárbaro ----------
// Item de perícia: {power, rank, arsenal?, technique?}
function mechExpTip(x){
 const e=mechExp(x.power);if(!e)return '';
 const r=Math.max(1,Math.min(x.rank||e.max,e.max)),sub=x.technique?MECHDATA.labels.technique:x.arsenal?mechArs(x.arsenal).name:e.weapon;
 const head=x.technique?MECHDATA.labels.anyWeapon:MECHDATA.labels.using[e.power];
 return '<div class="mctop'+(x.technique?' tech':'')+'"><i data-bg="'+esc(mechIcon(e.icon))+'"></i></div><div class="wpttitle">'+esc(e.name)+'</div><div class="mcsub">'+esc(sub)+'</div>'+
  '<div class="mcrank">Rank '+r+'/'+e.max+'</div><div class="wptsep"></div><p class="mchead">'+esc(head)+'</p><p class="wptdesc">'+mechFmt(e.desc[r-1])+'</p>';
}
function mechExpSlot(x,big){
 const e=mechExp(x.power);if(!e)return '';
 const id=(x.technique?'t:':'w:'+x.arsenal+':')+x.power;
 return button('mhsel','<span class="mcframe"><i data-bg="'+esc(mechIcon(e.icon))+'"></i></span><span class="mclvl">'+x.rank+'</span>','mcexp'+(big?' tech':'')+(MECH.sel===id?' sel':''),id,' data-tip="'+esc(id)+'" aria-label="'+esc(e.name)+'"');
}
function mechSelected(v){
 if(MECHDATA.kind==='barbarian'){
  const [k,a,p]=MECH.sel.split(':');
  if(k==='t'&&v.technique)return {...v.technique,technique:true};
  if(k==='w')return v.weapons.find(w=>w.arsenal===a&&w.power===p)||(mechExp(p)?{power:p,rank:mechExp(p).max}:null);
  if(k==='x'&&mechExp(a))return {power:a,rank:mechExp(a).max};
  return v.technique?{...v.technique,technique:true}:null;
 }
 return null;
}
function mechBarbarian(v){
 const slots=v.weapons.map(w=>mechExpSlot(w)).join('');
 const tech=v.technique?mechExpSlot({...v.technique,technique:true},true):'';
 const cols=MECHDATA.arsenals.map(a=>{
  const w=v.weapons.filter(x=>x.arsenal===a.key),sk=v.arsenal.filter(s=>s.arsenal===a.key);
  const weapons=w.map(x=>{const e=mechExp(x.power);return '<li class="mcweap"><i class="ic" data-bg="'+esc(mechIcon(e.icon))+'"></i><span>'+esc(e.weapon)+'</span></li>';}).join('')||'<li class="muted">Sem arma neste arsenal.</li>';
  const skills=sk.map(s=>'<li class="mcskill"><i class="ic" data-bg="'+esc(mechIcon(s.icon))+'"></i><span>'+esc(s.name)+'</span></li>').join('')||'<li class="muted">Nenhuma habilidade ligada.</li>';
  return '<section class="mcars'+(sk.length?' used':'')+'"><h4>'+esc(a.name)+'</h4><ul>'+weapons+'</ul><h5>Habilidades</h5><ul>'+skills+'</ul></section>';
 }).join('');
 const other=v.arsenal.filter(s=>!MECHDATA.arsenals.some(a=>a.key===s.arsenal));
 const used=new Set([...v.weapons.map(w=>w.power),v.technique&&v.technique.power]);
 const rest=MECHDATA.expertise.filter(e=>!used.has(e.power)).map(e=>button('mhsel','<span class="mcframe"><i data-bg="'+esc(mechIcon(e.icon))+'"></i></span>','mcexp dim'+(MECH.sel==='x:'+e.power?' sel':''),'x:'+e.power,' data-tip="'+esc('x:'+e.power)+'" aria-label="'+esc(e.name)+'"')).join('');
 return '<section class="mcpanel"><h3 class="mctitle">Perícia com armas</h3><div class="mcbar"><div class="mcexps">'+slots+'</div>'+(tech?'<div class="mctech">'+tech+'<small>'+esc(MECHDATA.labels.technique)+'</small></div>':'')+'</div></section>'+
  '<section class="mcpanel"><h3 class="mctitle">'+esc(MECHDATA.labels.selection)+'</h3><div class="mcarsgrid">'+cols+'</div>'+
  (other.length?'<p class="muted">Outros vínculos: '+other.map(s=>esc(s.name+' → '+s.raw)).join(', ')+'</p>':'')+'</section>'+
  (rest?'<section class="mcpanel"><h3 class="mctitle">Outras perícias</h3><div class="mcrest">'+rest+'</div></section>':'');
}
function mechBarbarianSide(v){
 const x=mechSelected(v);if(!x)return '';
 const e=mechExp(x.power),r=Math.max(1,Math.min(x.rank||e.max,e.max));
 const ranks=e.desc.map((d,i)=>'<li class="'+(i+1===r?'on':'')+'"><b>'+(i+1)+'</b><span>'+mechFmt(d.split('\n')[0])+'</span></li>').join('');
 return '<section class="pgcard mcsel">'+mechExpTip(x)+'</section><section class="pgcard"><h3>Por rank</h3><ol class="mcranks">'+ranks+'</ol>'+
  (e.bonus?'<p class="mcbonus"><b>Bônus do rank 10:</b> '+mechFmt(e.bonus)+'</p>':'')+'</section>';
}

// ---------- Bruxo ----------
function mechShardTip(s,f){
 if(f)return '<div class="wpttitle">'+esc(f.name)+'</div><div class="mcsub">'+esc(s.name)+'</div><div class="wptsep"></div><p class="wptdesc">'+mechFmt(f.desc)+'</p>';
 const ic=mechIcon(s.summonIcon);
 return '<div class="wpttitle">'+esc(s.name)+'</div><div class="wptsep"></div><p class="wptdesc">'+mechFmt(s.desc)+'</p>'+
  (s.grants?'<div class="wptsep"></div><p class="mcgrant">'+(ic?'<i class="ic" data-bg="'+esc(ic)+'"></i>':'')+'<span>'+mechFmt(s.grants)+'</span></p>':'');
}
function mechWarlockFind(id){
 for(const s of MECHDATA.shards){if(s.power===id)return [s,null];const f=s.fragments.find(f=>f.power===id);if(f)return [s,f];}
 return [null,null];
}
function mechWarlock(v){
 const cur=MECHDATA.shards.find(s=>s.power===v.shard);
 const shards=MECHDATA.shards.map(s=>button('mhsel','','mcshard s'+s.sprite+(s===cur?' on':'')+(MECH.sel===s.power?' sel':''),s.power,' data-tip="'+esc(s.power)+'" aria-label="'+esc(s.name)+'"')).join('');
 const frags=cur?cur.fragments.map(f=>button('mhsel','','mcfrag s'+cur.sprite+' f'+f.sprite+(f.power===v.fragment?' on':'')+(MECH.sel===f.power?' sel':''),f.power,' data-tip="'+esc(f.power)+'" aria-label="'+esc(f.name)+'"')).join(''):'';
 const chosen=[cur,cur&&cur.fragments.find(f=>f.power===v.fragment)].filter(Boolean);
 return '<section class="mcpanel"><h3 class="mctitle">Fragmentos de alma</h3><div class="mcshards">'+shards+'</div><div class="mcfrags">'+frags+'</div></section>'+
  '<section class="mcpanel"><h3 class="mctitle">Escolha desta variante</h3>'+(chosen.length?'<ul class="mcchosen">'+chosen.map((x,i)=>'<li>'+button('mhsel','<b>'+esc(x.name)+'</b><small>'+(i?'Sub-fragmento':'Fragmento de alma')+'</small>','mcpick',x.power)+'</li>').join('')+'</ul>':'<p class="muted">Nenhum fragmento escolhido nesta variante.</p>')+
  '<p class="mcnote">Valores base: o guia soma a Potência dos demônios que vem do equipamento.</p></section>';
}
function mechWarlockSide(v){
 const [s,f]=mechWarlockFind(MECH.sel||v.shard);if(!s)return '';
 return '<section class="pgcard mcsel">'+mechShardTip(s,f)+'</section>';
}

function mechanicPage(progress,ctx){
 if(!mechUse(ctx.build.id))return '<h2>Mecânica da classe</h2><p class="muted">Mecânica da classe ainda não importada para esta build.</p>';
 const v=mechVariant(ctx.variant.name);
 const vtabs=MECHDATA.variants.map(x=>button('mhvariant',esc(x.name),'pgtab'+(x===v?' on':''),x.name)).join('');
 let main,side='';
 if(MECHDATA.kind==='barbarian'){main=mechBarbarian(v);side=mechBarbarianSide(v);}
 else if(MECHDATA.kind==='warlock'){main=mechWarlock(v);side=mechWarlockSide(v);}
 else main='<section class="mcpanel mcempty"><h3 class="mctitle">Sem escolhas de mecânica</h3><p>Esta build não tem escolhas de mecânica da classe no planner Maxroll.</p></section>';
 queueMicrotask(mechMount);
 return '<div class="pghead"><h2>Mecânica da classe</h2><div class="pgtabs" role="tablist">'+vtabs+'</div></div>'+
  '<div class="pgmain"><div class="mcview" id="mcview">'+main+'<div class="wptip mctip" id="mctip" hidden></div></div>'+
  '<aside class="pgside">'+(side||'<section class="pgcard pghelp"><h3>Como usar</h3><p>Passe o mouse num ícone para ver o efeito. Clique para ver os detalhes ao lado.</p></section>')+
  '<p class="pgsrc">Fonte: planner Maxroll ('+esc(MECHDATA.source.profileName)+', '+esc(MECHDATA.source.profileDate.slice(0,10))+'), dados do jogo '+esc(MECHDATA.source.gameDataVersion)+'.</p></aside></div>';
}
function mechTipFor(id,v){
 if(MECHDATA.kind==='barbarian'){const keep=MECH.sel;MECH.sel=id;const x=mechSelected(v);MECH.sel=keep;return x?mechExpTip(x):'';}
 const [s,f]=mechWarlockFind(id);return s?mechShardTip(s,f):'';
}
function mechMount(){
 const view=document.getElementById('mcview');
 if(!view)return;
 for(const el of document.querySelectorAll('.page-Mec-nica-da-classe [data-bg]'))if(el.dataset.bg)el.style.backgroundImage='url("'+el.dataset.bg+'")';
 if(view.dataset.ready)return;
 view.dataset.ready='1';
 const tip=document.getElementById('mctip');
 view.addEventListener('pointermove',e=>{
  const n=e.target.closest('[data-tip]');
  if(!n){tip.hidden=true;return;}
  if(tip.dataset.key!==n.dataset.tip){
   tip.dataset.key=n.dataset.tip;
   tip.innerHTML=mechTipFor(n.dataset.tip,mechVariant(document.querySelector('.pghead .pgtab.on')?.dataset.value));
   for(const el of tip.querySelectorAll('[data-bg]'))if(el.dataset.bg)el.style.backgroundImage='url("'+el.dataset.bg+'")';
  }
  tip.hidden=false;
  const r=view.getBoundingClientRect(),z=r.width/view.offsetWidth||1,x=(e.clientX-r.left)/z+view.scrollLeft,y=(e.clientY-r.top)/z+view.scrollTop;
  const W=view.clientWidth,tw=tip.offsetWidth,th=tip.offsetHeight;
  tip.style.left=Math.max(6,x+22+tw>W?x-22-tw:x+22)+'px';tip.style.top=Math.max(6,Math.min(view.scrollTop+view.clientHeight-th-6,y-th/3))+'px';
 });
 view.addEventListener('pointerleave',()=>{tip.hidden=true;});
}
// Ações vindas de root.onclick (ui.js). Devolve true quando precisa redesenhar.
function mechanicAction(a,v){
 if(a==='mhvariant'){MECH.variant=v;MECH.sel='';return true;}
 if(a==='mhsel'){MECH.sel=MECH.sel===v?'':v;return true;}
 return false;
}
