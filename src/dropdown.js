// Custom dropdown (replaces the native <select>, whose white OS popup clashes with the theme).
// dropdown() renders a trigger <button id=…> plus a hidden listbox. On selection the button's
// value is updated and a bubbling 'change' event is fired from it, so the app's existing
// root.onchange handler (keyed by id, reading e.target.value) runs unchanged.
// While open, the listbox is moved to <body> (position:fixed) so no panel can clip it.
const ddEsc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DD_CHECK='<svg class="dd-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>';
const DD_CHEV='<svg class="dd-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
function dropdown(id,list,current,extraClass='',label=''){
 const cur=list.find(([v])=>v===current)||list[0]||['',''], k=ddEsc(id);
 return '<div class="dd'+(extraClass?' '+extraClass:'')+'">'+(label?'<span class="dd-sr" id="'+k+'-lbl">'+ddEsc(label)+'</span>':'')+
  '<button type="button" class="dd-btn" id="'+k+'" value="'+ddEsc(cur[0])+'" aria-haspopup="listbox" aria-expanded="false" aria-controls="'+k+'-menu"'+(label?' aria-labelledby="'+k+'-lbl '+k+'-val"':'')+'>'+
  '<span class="dd-val" id="'+k+'-val">'+ddEsc(cur[1])+'</span>'+DD_CHEV+'</button>'+
  '<ul class="dd-menu" id="'+k+'-menu" role="listbox" tabindex="-1"'+(label?' aria-labelledby="'+k+'-lbl"':'')+' hidden>'+list.map(([v,text],n)=>
   '<li role="option" id="'+k+'-opt-'+n+'" data-value="'+ddEsc(v)+'" aria-selected="'+(v===cur[0])+'"><span>'+ddEsc(text)+'</span>'+DD_CHECK+'</li>').join('')+'</ul></div>';
}
const dd={btn:null,menu:null,home:null,active:-1,typed:'',typedAt:0,timer:0};
function ddOptions(){return dd.menu?[...dd.menu.querySelectorAll('[role=option]')]:[];}
function ddSetActive(n){
 const opts=ddOptions();if(!opts.length)return;
 dd.active=Math.max(0,Math.min(opts.length-1,n));
 opts.forEach((o,k)=>o.classList.toggle('active',k===dd.active));
 dd.menu.setAttribute('aria-activedescendant',opts[dd.active].id);
 opts[dd.active].scrollIntoView({block:'nearest'});
}
function ddPlace(){
 const {btn,menu}=dd, app=document.getElementById('app');
 // The layout is scaled with CSS zoom (fit() in ui.js); give the menu the same zoom and convert screen px to its CSS px.
 const z=parseFloat(app?.style.zoom)||1, r=btn.getBoundingClientRect(), gap=4*z, pad=8;
 menu.style.zoom=z;menu.style.maxHeight='';menu.style.minWidth=r.width/z+'px';
 const w=menu.offsetWidth*z;let h=menu.offsetHeight*z;
 const below=innerHeight-r.bottom-gap-pad, above=r.top-gap-pad, up=h>below&&above>below;
 const room=up?above:below;if(h>room){h=room;menu.style.maxHeight=room/z+'px';}
 const x=Math.max(pad,Math.min(r.left,innerWidth-w-pad)), y=up?r.top-gap-h:r.bottom+gap;
 menu.style.left=x/z+'px';menu.style.top=y/z+'px';
 menu.classList.toggle('up',up);
}
function ddOpen(btn){
 if(dd.btn)ddClose(false);
 const menu=document.getElementById(btn.getAttribute('aria-controls'));if(!menu)return;
 clearTimeout(dd.timer);
 menu._home??=menu.parentNode;
 dd.btn=btn;dd.menu=menu;dd.home=menu._home;
 document.body.append(menu);menu.hidden=false;menu.classList.remove('open');
 btn.setAttribute('aria-expanded','true');btn.parentNode.classList.add('on');
 ddPlace();
 const opts=ddOptions();ddSetActive(Math.max(0,opts.findIndex(o=>o.getAttribute('aria-selected')==='true')));
 menu.getBoundingClientRect();menu.classList.add('open');
 menu.focus({preventScroll:true});
}
function ddClose(focus=true){
 const {btn,menu,home}=dd;if(!menu)return;
 dd.btn=dd.menu=dd.home=null;dd.active=-1;
 btn.setAttribute('aria-expanded','false');btn.parentNode?.classList.remove('on');
 menu.classList.remove('open');menu.removeAttribute('aria-activedescendant');
 const done=()=>{menu.hidden=true;if(home?.isConnected)home.append(menu);else menu.remove();};
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(reduce)done();else dd.timer=setTimeout(done,140);
 if(focus&&btn.isConnected)btn.focus({preventScroll:true});
}
function ddChoose(n){
 const opt=ddOptions()[n], btn=dd.btn;if(!opt||!btn)return;
 const id=btn.id, value=opt.dataset.value, changed=value!==btn.value;
 ddOptions().forEach(o=>o.setAttribute('aria-selected',String(o===opt)));
 btn.querySelector('.dd-val').textContent=opt.textContent;
 ddClose();
 if(!changed)return;
 btn.value=value;
 btn.dispatchEvent(new Event('change',{bubbles:true}));
 // The change handler usually re-renders the page; keep keyboard focus on the new trigger.
 if(!btn.isConnected)document.getElementById(id)?.focus({preventScroll:true});
}
document.addEventListener('click',e=>{
 const btn=e.target.closest?.('.dd-btn');
 if(btn){e.preventDefault();if(dd.btn===btn)ddClose();else ddOpen(btn);return;}
 const opt=dd.menu&&e.target.closest?.('[role=option]');
 if(opt&&dd.menu.contains(opt)){ddChoose(ddOptions().indexOf(opt));return;}
});
document.addEventListener('pointerdown',e=>{if(dd.menu&&!dd.menu.contains(e.target)&&!dd.btn.contains(e.target))ddClose(false);},true);
document.addEventListener('mousemove',e=>{
 const opt=dd.menu&&e.target.closest?.('[role=option]');
 if(opt&&dd.menu.contains(opt)){const n=ddOptions().indexOf(opt);if(n!==dd.active)ddSetActive(n);}
});
document.addEventListener('keydown',e=>{
 const btn=e.target.closest?.('.dd-btn');
 if(btn&&!dd.menu&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
  e.preventDefault();ddOpen(btn);
  if(e.key==='ArrowUp'||e.key==='End')ddSetActive(ddOptions().length-1);else if(e.key==='Home')ddSetActive(0);
  return;
 }
 if(!dd.menu||!dd.menu.contains(e.target))return;
 const last=ddOptions().length-1;
 if(e.key==='ArrowDown')ddSetActive(dd.active+1);
 else if(e.key==='ArrowUp')ddSetActive(dd.active-1);
 else if(e.key==='Home'||e.key==='PageUp')ddSetActive(0);
 else if(e.key==='End'||e.key==='PageDown')ddSetActive(last);
 else if(e.key==='Enter'||e.key===' ')ddChoose(dd.active);
 else if(e.key==='Escape')ddClose();
 else if(e.key==='Tab'){ddClose();return;}
 else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
  // Type-ahead: jump to the first option starting with the typed letters.
  const now=Date.now();dd.typed=(now-dd.typedAt<700?dd.typed:'')+e.key.toLowerCase();dd.typedAt=now;
  const n=ddOptions().findIndex(o=>o.textContent.trim().toLowerCase().startsWith(dd.typed));if(n>=0)ddSetActive(n);
 }
 else return;
 e.preventDefault();e.stopPropagation();
});
addEventListener('resize',()=>{if(dd.menu)ddClose(false);});
addEventListener('scroll',e=>{if(dd.menu&&!dd.menu.contains(e.target))ddClose(false);},true);
addEventListener('blur',()=>{if(dd.menu)ddClose(false);});
