// Mercenários: o contratado (retrato, nome e árvore com os nós escolhidos acesos) e o reforço (habilidade e gatilho),
// como a seção Mercenary dos guias Maxroll (molduras de assets/skilltree/frames.webp, regras .d4t-node-merc-* de embed.css;
// sprite dos retratos e da moldura das habilidades do reforço em assets/mercenary).
// Dados: MERCENARIES (src/mercenary-data.js, gerado por scripts/extract-mercenary.cjs a partir de data/generated/mercenary).
// Marcação: progress.guideChecks recebe 'merc/<buildId>/<id do nó>' e 'merc/<buildId>/support' (habilidade do reforço).
const MC={build:'',variant:'',sel:null,tipKey:''};
let MCDATA=null;
function mcUse(buildId){
 MCDATA=MERCENARIES[buildId+'|'+LANG]||MERCENARIES[buildId+'|en']||null;
 if(buildId!==MC.build){MC.build=buildId;MC.variant='';MC.sel=null;}
 return MCDATA;
}
function mcVariant(appVariant){
 const by=n=>MCDATA.variants.find(v=>v.name===n);
 return by(MC.variant)||by(appVariant)||by('Endgame')||MCDATA.variants[0];
}
const mcCheckId=id=>'merc/'+MC.build+'/'+id;
const mcFmt=s=>esc(s).replace(/\{([^}]+)\}/g,'<b class="wpnum">$1</b>').replace(/__([^_]+)__/g,'<b class="wpimp">$1</b>').replace(/\n/g,'<br>');
const mcIcon=src=>src&&!(MCDATA.missingIcons||[]).includes(src)?src:'';
const mcPortrait=(m,cls='')=>'<span class="mcport'+cls+'"><i class="p'+m.portrait+'"></i></span>';

// Tooltip/cartão de uma habilidade (nó da árvore, habilidade do reforço ou gatilho).
function mcTip(s,shape,state){
 const ic=mcIcon(s.icon);
 return '<div class="wptop mctop '+shape+'">'+(ic?'<i data-bg="'+esc(ic)+'"></i>':'')+'</div><div class="wpttitle">'+esc(s.name)+'</div>'+
  (s.tag?'<div class="wptrank">'+esc(s.tag)+'</div>':'')+'<div class="wptsep"></div>'+
  (s.label||[]).map(l=>'<p class="mclabel">'+mcFmt(l)+'</p>').join('')+'<p class="wptdesc">'+mcFmt(s.desc||s.text||'')+'</p>'+(state||'');
}
function mcNodeState(n,v,checks){
 if(n.t==='root')return '<p class="wptstate on">Benefício fixo do mercenário</p>';
 const on=v.tree.includes(n.id),done=checks.includes(mcCheckId(n.id));
 return '<p class="wptstate'+(on?' on':'')+'">'+(on?'Escolhido nesta variante':'Não usado nesta variante')+(done?' · ✓ Feito':'')+'</p>';
}

function mcGraph(m,v,checks){
 const lit=new Set(v.lit),N=m.nodes;
 let lines='',nodes='';
 for(const [a,b,...corners] of m.links){
  const pts=[[N[a].x,N[a].y],...corners,[N[b].x,N[b].y]],on=lit.has(a)&&lit.has(b);
  for(let k=0;k+1<pts.length;k++){
   const [x1,y1]=pts[k],[x2,y2]=pts[k+1];
   lines+='<i class="wpl mcl'+(on?' on':'')+'" data-l="'+x1+','+y1+','+Math.hypot(x2-x1,y2-y1).toFixed(1)+','+Math.atan2(y2-y1,x2-x1).toFixed(5)+'"></i>';
   if(k)lines+='<i class="mccorner'+(on?' on':'')+'" data-x="'+x1+'" data-y="'+y1+'"></i>';
  }
 }
 for(const n of N){
  const on=lit.has(n.i),pos=' data-x="'+n.x+'" data-y="'+n.y+'"';
  if(n.t==='joint'){nodes+='<i class="wpn joint'+(on?' on':'')+'"'+pos+'></i>';continue;}
  const ic=mcIcon(n.icon),icon=ic?'<i class="ic" data-bg="'+esc(ic)+'"></i>':'';
  const done=n.t!=='root'&&checks.includes(mcCheckId(n.id)),sel=MC.sel===n.i;
  nodes+='<button class="mcn '+n.t+(on?' on':'')+(done?' done':'')+(sel?' sel':'')+'" data-action="mcnode" data-value="'+n.i+'"'+pos+' aria-label="'+esc(n.name)+'">'+icon+(done?'<i class="chk"></i>':'')+'</button>';
 }
 return '<div class="mcgraph">'+lines+nodes+'</div>';
}

function mercenaryPage(progress,ctx){
 if(!mcUse(ctx.build.id))return '<h2>Mercenários</h2><p class="muted">Mercenários ainda não importados para esta build.</p>';
 const v=mcVariant(ctx.variant.name),checks=progress.guideChecks||[];
 const vtabs=MCDATA.variants.map(x=>button('mcvariant',esc(x.name),'pgtab'+(x===v?' on':''),x.name)).join('');
 const notes=noteBlocks(ctx.variant.notes&&ctx.variant.notes.mercenary);
 const src='<p class="pgsrc">Fonte: planner Maxroll ('+esc(MCDATA.source.profileName)+', '+esc(MCDATA.source.profileDate.slice(0,10))+'), dados do jogo '+esc(MCDATA.source.gameDataVersion)+'.</p>';
 if(!v||!v.hired)return '<div class="pghead"><h2>Mercenários</h2><div class="pgtabs" role="tablist">'+vtabs+'</div></div><p class="muted">Esta variante não tem mercenário no planner.</p>'+src;
 const m=MCDATA.mercs[v.hired],sup=v.support,sm=sup&&MCDATA.mercs[sup.key];
 if(MC.sel!==null&&!m.nodes[MC.sel])MC.sel=null;
 const chosen=v.tree.map(id=>m.nodes.find(n=>n.id===id)).filter(Boolean);
 const supId=mcCheckId('support'),supDone=checks.includes(supId);
 const total=chosen.length+(sup&&sup.skill?1:0),doneN=chosen.filter(n=>checks.includes(mcCheckId(n.id))).length+(sup&&sup.skill&&supDone?1:0);
 const sbtn=(s,cls,val)=>{const ic=s&&mcIcon(s.icon);return button('mcsupport','<i class="ic"'+(ic?' data-bg="'+esc(ic)+'"':'')+'></i>'+(cls==='skill'&&supDone?'<i class="chk"></i>':''),'mcsb '+cls+(s?'':' empty')+(MC.sel===val?' sel':''),val,s?' aria-label="'+esc(s.name)+'"':'');};
 const head='<div class="mcactive"><div class="mcblock"><div class="mcbt">Contratado</div><div class="mcbc"><div class="mcmerc">'+mcPortrait(m)+'<b>'+esc(m.name)+'</b></div></div></div>'+
  (sup?'<div class="mcblock group"><div class="mcbt">Reforço</div><div class="mcbc"><div class="mcmerc">'+mcPortrait(sm)+'<b>'+esc(sm.name)+'</b></div>'+sbtn(sup.skill,'skill','skill')+sbtn(sup.trigger,'trigger','trigger')+'</div></div>':'')+'</div>';
 let side;
 if(MC.sel==='skill'&&sup.skill)side='<section class="pgcard wpsel">'+mcTip(sup.skill,'',supDone?'<p class="wptstate on">Reforço · ✓ Feito</p>':'<p class="wptstate on">Habilidade do reforço</p>')+button('guidecheck',supDone?'Desmarcar':'Marcar como feito','action primary',supId)+'</section>';
 else if(MC.sel==='trigger'&&sup.trigger)side='<section class="pgcard wpsel">'+mcTip(sup.trigger,'diamond','<p class="wptstate on">Gatilho do reforço</p>')+'</section>';
 else if(typeof MC.sel==='number'){const n=m.nodes[MC.sel];side='<section class="pgcard wpsel">'+mcTip(n,n.t,mcNodeState(n,v,checks))+(n.t==='root'?'':button('guidecheck',checks.includes(mcCheckId(n.id))?'Desmarcar':'Marcar como feito','action primary',mcCheckId(n.id)))+'</section>';}
 else side='<section class="pgcard pghelp"><h3>Como usar</h3><p>Passe o mouse num nó ou nas habilidades do reforço para ver o efeito. Clique para selecionar e marcar como feito. Duplo clique marca direto.</p></section>';
 const item=(label,ic,shape,id,val,done,sub)=>'<li class="'+(done?'done':'')+(MC.sel===val?' sel':'')+'">'+button(val==='skill'||val==='trigger'?'mcsupport':'mcnode','<i class="ic '+shape+'"'+(ic?' data-bg="'+esc(ic)+'"':'')+'></i><span><em>'+esc(label)+'</em>'+(sub?'<small>'+sub+'</small>':'')+'</span>','wpitem',val)+
  (id?button('guidecheck',done?'✓':'○','pgbcheck'+(done?' on':''),id,' title="'+(done?'Desmarcar':'Marcar como feito')+'" aria-label="'+(done?'Desmarcar':'Marcar como feito')+' '+esc(label)+'"'):'')+'</li>';
 const list=chosen.map(n=>item(n.name,mcIcon(n.icon),n.t,mcCheckId(n.id),n.i,checks.includes(mcCheckId(n.id)),n.t==='skill'?'Habilidade':'Passiva')).join('');
 const sup2=sup?(sup.skill?item(sup.skill.name,mcIcon(sup.skill.icon),'skill',supId,'skill',supDone,'Habilidade do reforço'):'')+(sup.trigger?item(sup.trigger.name,mcIcon(sup.trigger.icon),'diamond','','trigger',false,'Gatilho'):''):'';
 queueMicrotask(mcMount);
 return '<div class="mcpage"><div class="pghead"><h2>Mercenários</h2><div class="pgtabs" role="tablist">'+vtabs+'</div><span class="pgchip">Feitos <b>'+doneN+'/'+total+'</b></span></div>'+
  '<div class="pgmain"><div class="mcview" id="mcview">'+head+'<div class="mctree" id="mctree" data-key="'+esc(v.name+'|'+m.key)+'">'+mcGraph(m,v,checks)+'</div>'+
  '<p class="mccap">'+esc(m.name)+(sm?' · '+esc(sm.name):'')+' — '+esc(v.name)+'</p><div class="wptip mctip" id="mctip" hidden></div></div>'+
  '<aside class="pgside">'+side+'<section class="pgcard"><h3>Nós escolhidos <small>'+chosen.length+'</small></h3>'+(list?'<ol class="wplist">'+list+'</ol>':'<p class="muted">Nenhum nó escolhido.</p>')+'</section>'+
  (sup2?'<section class="pgcard"><h3>Reforço · '+esc(sm.name)+'</h3><ol class="wplist">'+sup2+'</ol></section>':'')+
  (notes?'<section class="pgcard wpnotes">'+notes+'</section>':'')+src+'</aside></div></div>';
}

function mcBg(scope){for(const el of scope.querySelectorAll('[data-bg]'))el.style.backgroundImage='url("'+el.dataset.bg+'")';}
function mcCurrent(){const v=mcVariant(document.querySelector('.mcpage .pgtab.on')?.dataset.value);return [MCDATA.mercs[v.hired],v];}
function mcMount(){
 const page=document.querySelector('.mcpage');
 if(!page)return;
 mcBg(page);
 const view=document.getElementById('mcview'),box=document.getElementById('mctree');
 if(!box||box.dataset.ready)return;
 box.dataset.ready='1';
 MC.tipKey='';
 for(const el of box.querySelectorAll('[data-x]')){el.style.left=el.dataset.x+'px';el.style.top=el.dataset.y+'px';}
 for(const el of box.querySelectorAll('[data-l]')){const [x,y,w,a]=el.dataset.l.split(',').map(Number);el.style.left=x+'px';el.style.top=y+'px';el.style.width=w+'px';el.style.transform='rotate('+a+'rad)';}
 // Enquadra a árvore inteira na caixa (a árvore é pequena: sem arrastar/zoom).
 const [m]=mcCurrent(),xs=m.nodes.map(n=>n.x),ys=m.nodes.map(n=>n.y),pad=70;
 const r={x:Math.min(...xs)-pad,y:Math.min(...ys)-pad,w:Math.max(...xs)-Math.min(...xs)+2*pad,h:Math.max(...ys)-Math.min(...ys)+2*pad};
 const W=box.clientWidth,H=box.clientHeight,s=Math.min(W/r.w,H/r.h);
 box.firstElementChild.style.transform='translate('+((W-r.w*s)/2-r.x*s)+'px,'+((H-r.h*s)/2-r.y*s)+'px) scale('+s+')';
 const tip=document.getElementById('mctip');
 const local=e=>{const b=view.getBoundingClientRect(),z=b.width/view.offsetWidth||1;return [(e.clientX-b.left)/z,(e.clientY-b.top)/z];};
 view.addEventListener('pointermove',e=>{
  const n=e.target.closest('button.mcn,button.mcsb');
  if(!n||n.classList.contains('empty')){tip.hidden=true;MC.tipKey='';return;}
  const [m,v]=mcCurrent(),checks=context().progress.guideChecks||[],key=v.name+n.dataset.action+n.dataset.value;
  if(MC.tipKey!==key){
   MC.tipKey=key;
   if(n.dataset.action==='mcnode'){const node=m.nodes[Number(n.dataset.value)];tip.innerHTML=mcTip(node,node.t,mcNodeState(node,v,checks));}
   else tip.innerHTML=n.dataset.value==='skill'?mcTip(v.support.skill,'',''):mcTip(v.support.trigger,'diamond','');
   mcBg(tip);
  }
  tip.hidden=false;
  const [x,y]=local(e),W=view.clientWidth,H=view.clientHeight,tw=tip.offsetWidth,th=tip.offsetHeight;
  tip.style.left=Math.max(6,x+22+tw>W?x-22-tw:x+22)+'px';tip.style.top=Math.max(40,Math.min(H-th-6,y-th/3))+'px';
 });
 view.addEventListener('pointerleave',()=>{tip.hidden=true;MC.tipKey='';});
 view.addEventListener('dblclick',e=>{
  const n=e.target.closest('button.mcn,button.mcsb.skill');if(!n)return;
  const [m]=mcCurrent();let id;
  if(n.classList.contains('mcsb'))id=mcCheckId('support');
  else{const node=m.nodes[Number(n.dataset.value)];if(node.t==='root')return;id=mcCheckId(node.id);}
  const {progress}=context();progress.guideChecks??=[];
  progress.guideChecks=progress.guideChecks.includes(id)?progress.guideChecks.filter(k=>k!==id):[...progress.guideChecks,id];
  save();show();
 });
}
// Ações vindas de root.onclick (ui.js). Devolve true quando precisa redesenhar.
function mercenaryAction(a,v){
 if(a==='mcnode'){const i=Number(v);MC.sel=MC.sel===i?null:i;return true;}
 if(a==='mcsupport'){MC.sel=MC.sel===v?null:v;return true;}
 if(a==='mcvariant'){MC.variant=v;MC.sel=null;return true;}
 return false;
}
