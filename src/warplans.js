// Planos de guerra: as árvores de War Plans da build, desenhadas como no planner Maxroll
// (mesmas molduras de assets/skilltree/frames.webp, linha de assets/warplans/line.webp, mesmas posições).
// Dados: WARPLANS (src/warplans-data.js, gerado por scripts/extract-warplans.cjs a partir de data/generated/warplans).
// Pan/zoom, árvore e variante ficam no estado do módulo para sobreviver aos re-renders.
// Marcação: progress.guideChecks recebe 'wp/<buildId>/<árvore>:<id do nó>' (ids de nó se repetem entre árvores).
const WP={build:'',variant:'',tree:0,sel:null,view:null,fitFor:'',tipKey:'',drag:null,moved:false};
let WPDATA=null;
function wpUse(buildId){
 WPDATA=WARPLANS[buildId+'|'+LANG]||WARPLANS[buildId+'|en']||null;
 if(buildId!==WP.build){WP.build=buildId;WP.variant='';WP.tree=0;WP.sel=null;WP.view=null;WP.fitFor='';}
 return WPDATA;
}
function wpVariant(appVariant){
 const by=n=>WPDATA.variants.find(v=>v.name===n);
 return by(WP.variant)||by(appVariant)||by('Endgame')||WPDATA.variants[0];
}
const wpCheckId=(tree,node)=>'wp/'+WP.build+'/'+tree.key+':'+node.id;
// Texto do jogo com as marcações do importador: {número} e __termo__.
const wpFmt=s=>esc(s).replace(/\{([^}]+)\}/g,'<b class="wpnum">$1</b>').replace(/__([^_]+)__/g,'<b class="wpimp">$1</b>').replace(/\n/g,'<br>');
const wpIcon=src=>src&&!(WPDATA.missingIcons||[]).includes(src)?src:'';

function wpTip(tree,plan,n,checks){
 const rank=plan.alloc[n.id]||0,desc=n.desc[Math.min(Math.max(rank,1),n.desc.length)-1]||'',done=checks.includes(wpCheckId(tree,n)),ic=wpIcon(n.icon);
 return '<div class="wptop'+(n.t==='choice'?' choice':'')+'">'+(ic?'<i data-bg="'+esc(ic)+'"></i>':'')+'</div><div class="wpttitle">'+esc(n.name)+'</div>'+
  (n.max>1?'<div class="wptrank">Rank <b>'+rank+'</b>/'+n.max+'</div>':'')+'<div class="wptsep"></div><p class="wptdesc">'+wpFmt(desc)+'</p>'+
  (n.tags||[]).map(t=>'<p class="wpttag">'+wpFmt(t)+'</p>').join('')+
  '<p class="wptstate'+(rank?' on':'')+'">'+(rank?'Escolhido nesta variante':'Não usado nesta variante')+(done?' · ✓ Feito':'')+'</p>';
}

function wpGraph(tree,plan,checks){
 const lit=new Set(plan.lit),N=tree.nodes;
 let lines='',nodes='';
 for(const [a,b] of tree.links){
  const A=N[a],B=N[b],w=Math.hypot(B.x-A.x,B.y-A.y),ang=Math.atan2(B.y-A.y,B.x-A.x);
  lines+='<i class="wpl'+(lit.has(a)&&lit.has(b)?' on':'')+'" data-l="'+A.x+','+A.y+','+w.toFixed(1)+','+ang.toFixed(5)+'"></i>';
 }
 for(const n of N){
  const on=lit.has(n.i),pos=' data-x="'+n.x+'" data-y="'+n.y+'"';
  if(n.t==='joint'){nodes+='<i class="wpn joint'+(on?' on':'')+'"'+pos+'></i>';continue;}
  const ic=wpIcon(n.icon),icon=ic?'<i class="ic" data-bg="'+esc(ic)+'"></i>':'';
  if(n.t==='root'){nodes+='<i class="wpn root on"'+pos+'>'+icon+'</i>';continue;}
  const rank=plan.alloc[n.id]||0,done=checks.includes(wpCheckId(tree,n)),sel=WP.sel===n.i;
  nodes+='<button class="wpn '+n.t+(on?' on':'')+(done?' done':'')+(sel?' sel':'')+'" data-action="wpnode" data-value="'+n.i+'"'+pos+' aria-label="'+esc(n.name)+'">'+icon+
   (n.max>1&&rank?'<b class="rank">'+rank+'/'+n.max+'</b>':'')+(done?'<i class="chk"></i>':'')+'</button>';
 }
 return '<div class="wpgraph">'+lines+nodes+'</div>';
}

function warPlansPage(progress,ctx){
 if(!wpUse(ctx.build.id))return '<h2>Planos de guerra</h2><p class="muted">Planos de guerra ainda não importados para esta build.</p>';
 const v=wpVariant(ctx.variant.name),checks=progress.guideChecks||[];
 if(!WPDATA.trees[WP.tree])WP.tree=0;
 const ti=WP.tree,tree=WPDATA.trees[ti],plan=v.plans[ti];
 if(WP.sel!==null&&!tree.nodes[WP.sel])WP.sel=null;
 const chosen=[...new Set(plan.order)].map(id=>tree.nodes.find(n=>n.id===id));
 const doneN=chosen.filter(n=>checks.includes(wpCheckId(tree,n))).length;
 const vtabs=WPDATA.variants.map(x=>button('wpvariant',esc(x.name),'pgtab'+(x===v?' on':''),x.name)).join('');
 const ttabs=WPDATA.trees.map((t,i)=>{
  const p=v.plans[i],ic=wpIcon(t.icon),all=[...new Set(p.order)],ok=all.length&&all.every(id=>checks.includes('wp/'+WP.build+'/'+t.key+':'+id));
  return button('wptree','<i class="ic"'+(ic?' data-bg="'+esc(ic)+'"':'')+'></i><small>'+p.points+'</small>','wptt'+(i===ti?' on':'')+(ok?' ok':''),i,' title="'+esc(t.name)+'" aria-label="'+esc(t.name)+'"');
 }).join('');
 const node=WP.sel!==null?tree.nodes[WP.sel]:null;
 const side=node?'<section class="pgcard wpsel">'+wpTip(tree,plan,node,checks)+
   button('guidecheck',checks.includes(wpCheckId(tree,node))?'Desmarcar':'Marcar como feito','action primary',wpCheckId(tree,node))+'</section>'
  :'<section class="pgcard pghelp"><h3>Como usar</h3><p>Escolha a atividade nos ícones acima. Passe o mouse num nó para ver o efeito. Clique para selecionar e marcar como feito. Duplo clique marca direto.</p></section>';
 const list=chosen.map(n=>{
  const id=wpCheckId(tree,n),d=checks.includes(id),ic=wpIcon(n.icon);
  return '<li class="'+(d?'done':'')+(WP.sel===n.i?' sel':'')+'">'+button('wpnode','<i class="ic'+(n.t==='choice'?' choice':'')+'"'+(ic?' data-bg="'+esc(ic)+'"':'')+'></i><span><em>'+esc(n.name)+'</em>'+(n.max>1?'<small>Rank '+plan.alloc[n.id]+'/'+n.max+'</small>':'')+'</span>','wpitem',n.i)+
   button('guidecheck',d?'✓':'○','pgbcheck'+(d?' on':''),id,' title="'+(d?'Desmarcar':'Marcar como feito')+'" aria-label="'+(d?'Desmarcar':'Marcar como feito')+' '+esc(n.name)+'"')+'</li>';
 }).join('');
 const notes=noteBlocks(ctx.variant.notes&&ctx.variant.notes.warPlans);
 queueMicrotask(wpMount);
 return '<div class="pghead"><h2>Planos de guerra</h2><div class="pgtabs" role="tablist">'+vtabs+'</div><span class="pgchip">Pontos <b>'+plan.points+'</b></span><span class="pgchip">Feitos <b>'+doneN+'/'+chosen.length+'</b></span></div>'+
  '<div class="wptrees" role="tablist">'+ttabs+'</div>'+
  '<div class="pgmain"><div class="wpview" id="wpview" data-key="'+esc(v.name+'|'+tree.key)+'"><h3 class="wptitle">'+esc(tree.name)+'</h3>'+wpGraph(tree,plan,checks)+
  '<div class="pgctl">'+button('wpzoom','+','',1.25,' title="Aproximar" aria-label="Aproximar"')+button('wpzoom','−','',0.8,' title="Afastar" aria-label="Afastar"')+button('wpzoom','⌖','','fit',' title="Enquadrar tudo" aria-label="Enquadrar tudo"')+'</div>'+
  '<div class="wptip" id="wptip" hidden></div></div>'+
  '<aside class="pgside">'+side+'<section class="pgcard"><h3>Nós escolhidos <small>'+chosen.length+'</small></h3>'+(list?'<ol class="wplist">'+list+'</ol>':'<p class="muted">Nenhum ponto nesta árvore.</p>')+'</section>'+
  (notes?'<section class="pgcard wpnotes">'+notes+'</section>':'')+
  '<p class="pgsrc">Fonte: planner Maxroll ('+esc(WPDATA.source.profileName)+', '+esc(WPDATA.source.profileDate.slice(0,10))+'), dados do jogo '+esc(WPDATA.source.gameDataVersion)+'.</p></aside></div>';
}

// ----- vista (arrastar / zoom) -----
function wpBounds(){
 const t=WPDATA.trees[WP.tree],xs=t.nodes.map(n=>n.x),ys=t.nodes.map(n=>n.y),m=80;
 return {x:Math.min(...xs)-m,y:Math.min(...ys)-m,w:Math.max(...xs)-Math.min(...xs)+2*m,h:Math.max(...ys)-Math.min(...ys)+2*m};
}
function wpFit(view){
 const r=wpBounds(),W=view.clientWidth,H=view.clientHeight-40,s=Math.min(1.2,Math.min(W/r.w,H/r.h)*0.94);
 WP.view={s,x:(W-r.w*s)/2-r.x*s,y:40+(H-r.h*s)/2-r.y*s};
}
function wpApply(){
 const g=document.querySelector('#wpview .wpgraph');
 if(g&&WP.view)g.style.transform='translate('+WP.view.x+'px,'+WP.view.y+'px) scale('+WP.view.s+')';
}
function wpZoomAt(f,px,py){
 const v=WP.view,s=Math.max(0.15,Math.min(2,v.s*f));
 v.x=px-(px-v.x)*s/v.s;v.y=py-(py-v.y)*s/v.s;v.s=s;wpApply();
}
// Posição do ponteiro em pixels CSS da vista. O app aplica CSS zoom em #app (fit() em ui.js).
function wpLocal(view,e){
 const r=view.getBoundingClientRect(),z=r.width/view.offsetWidth||1;
 return [(e.clientX-r.left)/z,(e.clientY-r.top)/z];
}
function wpBg(scope){for(const el of scope.querySelectorAll('[data-bg]'))el.style.backgroundImage='url("'+el.dataset.bg+'")';}
function wpMount(){
 const page=document.querySelector('.page-Planos-de-guerra');
 if(page)wpBg(page);
 const view=document.getElementById('wpview');
 if(!view||view.dataset.ready)return;
 view.dataset.ready='1';
 for(const el of view.querySelectorAll('[data-x]')){el.style.left=el.dataset.x+'px';el.style.top=el.dataset.y+'px';}
 for(const el of view.querySelectorAll('[data-l]')){const [x,y,w,a]=el.dataset.l.split(',').map(Number);el.style.left=x+'px';el.style.top=y+'px';el.style.width=w+'px';el.style.transform='rotate('+a+'rad)';}
 if(!WP.view||WP.fitFor!==view.dataset.key){wpFit(view);WP.fitFor=view.dataset.key;}
 wpApply();
 const tip=document.getElementById('wptip');
 const current=()=>{const v=wpVariant(document.querySelector('.pghead .pgtab.on')?.dataset.value);return [WPDATA.trees[WP.tree],v.plans[WP.tree]];};
 view.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.target.closest('.pgctl'))return;
  const [x,y]=wpLocal(view,e);WP.drag={x,y,vx:WP.view.x,vy:WP.view.y,id:e.pointerId};WP.moved=false;
 });
 view.addEventListener('pointermove',e=>{
  const [x,y]=wpLocal(view,e);
  if(WP.drag&&WP.drag.id===e.pointerId){
   if(!WP.moved&&Math.hypot(x-WP.drag.x,y-WP.drag.y)>4){WP.moved=true;view.setPointerCapture(e.pointerId);view.classList.add('dragging');tip.hidden=true;}
   if(WP.moved){WP.view.x=WP.drag.vx+x-WP.drag.x;WP.view.y=WP.drag.vy+y-WP.drag.y;wpApply();return;}
  }
  const n=e.target.closest('button.wpn');
  if(!n){tip.hidden=true;WP.tipKey='';return;}
  const [tree,plan]=current();
  if(WP.tipKey!==tree.key+n.dataset.value){
   WP.tipKey=tree.key+n.dataset.value;
   tip.innerHTML=wpTip(tree,plan,tree.nodes[Number(n.dataset.value)],context().progress.guideChecks||[]);wpBg(tip);
  }
  tip.hidden=false;
  const W=view.clientWidth,H=view.clientHeight,tw=tip.offsetWidth,th=tip.offsetHeight;
  tip.style.left=Math.max(6,x+22+tw>W?x-22-tw:x+22)+'px';tip.style.top=Math.max(40,Math.min(H-th-6,y-th/3))+'px';
 });
 const end=e=>{if(WP.drag&&WP.drag.id===e.pointerId){WP.drag=null;view.classList.remove('dragging');}};
 view.addEventListener('pointerup',end);view.addEventListener('pointercancel',end);
 view.addEventListener('pointerleave',()=>{tip.hidden=true;WP.tipKey='';});
 view.addEventListener('click',e=>{if(WP.moved){e.stopPropagation();WP.moved=false;}},true);
 view.addEventListener('wheel',e=>{e.preventDefault();const [x,y]=wpLocal(view,e);wpZoomAt(Math.exp(-e.deltaY*0.0015),x,y);},{passive:false});
 view.addEventListener('dblclick',e=>{
  const n=e.target.closest('button.wpn');if(!n)return;
  const [tree]=current(),id=wpCheckId(tree,tree.nodes[Number(n.dataset.value)]),{progress}=context();progress.guideChecks??=[];
  progress.guideChecks=progress.guideChecks.includes(id)?progress.guideChecks.filter(k=>k!==id):[...progress.guideChecks,id];
  save();show();
 });
}
// Ações vindas de root.onclick (ui.js). Devolve true quando precisa redesenhar.
function warPlansAction(a,v){
 const view=document.getElementById('wpview');
 if(a==='wpnode'){const i=Number(v);WP.sel=WP.sel===i?null:i;return true;}
 if(a==='wpvariant'){WP.variant=v;WP.sel=null;return true;}
 if(a==='wptree'){WP.tree=Number(v);WP.sel=null;return true;}
 if(a==='wpzoom'&&view){if(v==='fit')wpFit(view),wpApply();else wpZoomAt(Number(v),view.clientWidth/2,view.clientHeight/2);return false;}
 return false;
}
