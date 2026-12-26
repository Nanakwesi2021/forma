const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const paths={
 search:'<circle cx="10.5" cy="10.5" r="7.4"/><path d="m16 16 5.3 5.3"/>',
 heart:'<path d="M20.8 4.9a5.57 5.57 0 0 0-7.9 0L12 6l-1-1.1a5.57 5.57 0 0 0-7.9 7.9L12 21.2l8.8-8.4a5.57 5.57 0 0 0 0-7.9Z"/>',
 bag:'<path d="M4.3 7.4h15.4l1 14H3.3zM8.5 9V6a3.5 3.5 0 0 1 7 0v3"/>',
 left:'<path d="M21 12H3m7-7-7 7 7 7"/>',right:'<path d="M3 12h18m-7-7 7 7-7 7"/>',
 close:'<path d="m5 5 14 14M5 19 19 5"/>',plus:'<path d="M12 4v16M4 12h16"/>',minus:'<path d="M4 12h16"/>'
};
const icon=(name,n=21,fill=false)=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="'+n+'" height="'+n+'" stroke="currentColor" stroke-width="1.6" fill="'+(fill?'currentColor':'none')+'" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>';
all('[data-icon]').forEach(b=>b.innerHTML=icon(b.dataset.icon));
const apparel=['XS','S','M','L','XL','XXL'], pants=['26','28','30','32','34','36'], shoes=['38','39','40','41','42','43','44','45'];
const products=[
 ['Zip Overshirt','Burgundy',450,'A boxy cut with a pointed collar, short sleeves and a silver zip.'],
 ['Rib Tank','White',190,'A close fit with fine ribbing and a scoop neckline.'],
 ['Box Tee','Black',240,'Dropped shoulders, a wide body and a sturdy crew neck.'],
 ['Wide Leg Jeans','Light wash',550,'Relaxed blue denim with a long, wide leg and a soft fade.'],
 ['Parachute Cargo','Olive',490,'Roomy cargo pockets and adjustable drawcords at the waist and cuffs.'],
 ['Pleat Trouser','Stone',460,'A front pleat gives these wide cotton trousers a soft drape.'],
 ['Cropped Bomber','Espresso',890,'A cropped leather jacket with a full zip and gathered hem.'],
 ['Heavyweight Tee','White',250,'A relaxed tee in thick cotton jersey with a ribbed collar.'],
 ['Studio Crew','Moss',380,'An oversized sweatshirt with a brushed interior and ribbed cuffs.'],
 ['Loose Fit Denim','Indigo',580,'Dark denim with contrast stitching and a relaxed leg.'],
 ['Fade Jeans','Washed black',540,'A wide cut with a worn finish through the thighs.'],
 ['Drape Trouser','Coffee',480,'A roomy pleated trouser with a full break over the shoe.'],
 ['Court Low','Ivory',750,'Clean leather panels and a tonal cupsole on a low court silhouette.'],
 ['Terra Trail','Black',860,'A layered mesh upper with a lugged rubber sole.'],
 ['Arc Runner','Silver',820,'Silver overlays, open mesh and a sculpted sole.'],
 ['Lug Loafer','Black',890,'A polished penny loafer set on a deep tread.'],
 ['Pace Low','Burgundy',710,'A slim suede upper on a honey gum sole.'],
 ['Field Runner','Sand',780,'A retro running profile with soft suede and tan overlays.'],
 ['Halo Wrap','Gloss black',390,'Sculpted wraparound sunglasses with a continuous curved profile.']
].map(([name,color,price,desc],id)=>({id,name,color,price,desc,img:'images/'+(id===18?'halo':'p'+id)+'.jpg',sizes:id===18?['One size']:id>=12?shoes:id%6>=3?pants:apparel}));
const looks=['Studio Day','Off Duty','City Walk','After Hours','Gallery Opening','Sunday Club'].map((name,i)=>({name,ids:[i%3+6*Math.floor(i/3),i%3+6*Math.floor(i/3)+3,12+i]}));
const money=n=>'GH₵'+n.toLocaleString('en-US'), num=n=>String(n+1).padStart(2,'0');
function read(key){try{return JSON.parse(localStorage.getItem('forma1'+key))||[]}catch{return []}}
let bag=read('bag'),saved=read('saved'),look=0,shoe=0,solo=false,choice={},footChoice='',mode='',viewId=0;
function persist(){
 try{localStorage.setItem('forma1bag',JSON.stringify(bag));localStorage.setItem('forma1saved',JSON.stringify(saved))}catch{}
 $('#count').textContent='Bag ('+bag.reduce((a,b)=>a+b.qty,0)+')';
 $('[data-action=saved]').innerHTML=icon('heart',21,saved.length>0)
}
const panel=$('#panel'),body=$('#body');
function openPanel(title,html,section,wide=false){
 mode=section;$('#panelTitle').textContent=title;body.innerHTML=html;panel.classList.toggle('wide',wide);
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;
}
const tile=p=>'<span class="tile"><img src="'+p.img+'" alt=""></span>';
const info=p=>'<span class="info">'+p.name+'<small>'+p.color+'</small><b>'+money(p.price)+'</b></span>';
const row=id=>'<button class="row" data-action="product" data-id="'+id+'">'+tile(products[id])+info(products[id])+'<span class="plus">'+icon('plus',16)+'</span></button>';
const total=ids=>money(ids.reduce((a,id)=>a+products[id].price,0));
const circle=(action,label,dir)=>'<button class="circle" data-action="'+action+'" aria-label="'+label+'">'+icon(dir)+'</button>';
$('#models').innerHTML=looks.map((l,i)=>'<button class="model" data-action="model" data-id="'+i+'"><img draggable="false" alt="'+l.name+'" src="images/m'+i+'.jpg"></button>').join('');
function position(){
 const narrow=innerWidth<=600, ratio=$('#lineup').clientHeight/$('#lineup').clientWidth;
 const spread=Math.min(.46,Math.max(.256,ratio*.33));
 all('.model').forEach((el,i)=>{
  const d=(i-look+9)%6-3,k=Math.abs(d),hide=k===3||(solo&&k>0);
  const x=k===0?0:k===1?spread:k===2?spread*1.86:1.4;
  el.style.cssText='left:'+(50+Math.sign(d)*100*x)+'%;--scale:'+(k===0?1:k===1?.82:.68)+';--lift:'+(-k*3)+'%;--blur:'+([0,1.7,4.6,7][k])+'px;--alpha:'+(hide?0:[1,.92,.66][k])+';z-index:'+(4-k)+';pointer-events:'+(hide?'none':'auto');
  if(k===3 || el.wasHiddenEdge) el.style.transitionProperty='opacity,filter,transform';
  el.wasHiddenEdge=k===3;
  el.tabIndex=hide||narrow&&k>1?-1:0;
  el.setAttribute('aria-label',k===0?(solo?'Show all looks':'Focus on '+looks[i].name):'Select '+looks[i].name);
 });
}
function showLook(n){
 look=(n+6)%6;
 const {name,ids}=looks[look];
 position();
 $('.intro').innerHTML=solo?'<p class="micro">Look '+num(look)+'</p><h1>'+name+'</h1>':'<h1>Try the Look.</h1><p>Six styled looks. Tap a point to shop a piece.</p>';
 $('#exit').hidden=!solo;
 $('#track').innerHTML=looks.map((l,i)=>'<button data-action="look" data-id="'+i+'" class="marker '+(i===look?'on':'')+'" aria-label="Look '+num(i)+' '+l.name+'" aria-pressed="'+(i===look)+'">'+num(i)+(i===look?'<span>'+l.name+'</span>':'')+'</button>').join('');
 $('#spots').innerHTML=ids.map((id,i)=>'<button aria-label="Shop '+products[id].name+'" class="spot" data-action="product" data-id="'+id+'" style="left:'+ [68,30,72][i]+'%;top:'+ [29,63,94][i]+'%">'+icon('plus',16)+'</button>').join('');
 $('#selection').innerHTML='<div class="flex"><h2>In this look</h2><span class="micro">3 pieces</span></div><div id="items">'+ids.map(row).join('')+'</div><div class="summary"><div class="priceLine"><span>Complete the look</span><strong>'+total(ids)+'</strong></div><button class="cta" data-action="full">'+icon('bag',19)+'Add full look to bag</button></div>';
 all('#items .row,.spot').forEach(b=>{
  for(let evt of ['mouseenter','mouseleave'])b.addEventListener(evt,()=>all('#items [data-id="'+b.dataset.id+'"],.spot[data-id="'+b.dataset.id+'"]').forEach(s=>s.classList.toggle('hot',evt==='mouseenter')))
 })
}
function sizes(p,foot=false){
 return '<div class="micro">'+(p.id===18?'Fit':p.sizes===shoes?'Shoe size (EU)':p.sizes===pants?'Waist (inches)':'Select size')+'</div><div class="sizes">'+p.sizes.map(s=>'<button data-action="'+(foot?'footSize':'size')+'" data-id="'+p.id+'" data-size="'+s+'" class="size '+((foot?footChoice:choice[p.id])===s?'selected':'')+'" aria-pressed="'+((foot?footChoice:choice[p.id])===s)+'">'+s+'</button>').join('')+'</div>'
}
$('#orbit').innerHTML=products.slice(12,18).map(p=>'<button class="orb" data-action="orb" aria-label="'+p.name+'" data-id="'+(p.id-12)+'"><img draggable="false" src="'+p.img+'" alt=""></button>').join('');
function placeShoes(){
 let coords=innerWidth<=600?[[49,42,1.12],[86,32,.56],[108,26,.4],[130,22,.2],[-9,58,.35],[10,51,.54]]:[[52,47,1.08],[73,27,.68],[89,19,.46],[101,16,.28],[21,84,.38],[32,68,.63]];
 all('.orb').forEach((b,i)=>{
 let [x,y,s]=coords[(i-shoe+6)%6];
 b.style.cssText='left:'+x+'%;top:'+y+'%;--s:'+s+';z-index:'+Math.round(s*10);
 b.tabIndex=x>99||x<0?-1:0
 })
}
function showShoe(n){
 shoe=(n+6)%6;footChoice='';const p=products[12+shoe];
 $('#shoeIndex').textContent='Footwear  /  '+num(shoe)+' of 06';$('#shoeName').textContent=p.name;$('#shoeCost').textContent=money(p.price);
 $('#shoeSize').innerHTML=sizes(p,true)+'<button data-action="buyShoe" class="cta" disabled>Select a size</button>';placeShoes();
}
function favorite(id){
 const active=saved.includes(id);
 return '<button data-action="fav" data-id="'+id+'" aria-label="'+(active?'Unsave':'Save')+' '+products[id].name+'" class="circle favorite" aria-pressed="'+active+'">'+icon('heart',18,active)+'</button>'
}
function details(id){
 const p=products[id],wide=p.sizes===shoes;viewId=id;choice={};if(id===18)choice[id]='One size';if(wide&&shoe===id-12&&footChoice)choice[id]=footChoice;
 let thumbs=wide?'<div class="thumbs">'+products.slice(12,18).map(q=>'<button class="thumb '+(id===q.id?'current':'')+'" data-action="product" data-id="'+q.id+'"><img alt="'+q.name+'" src="'+q.img+'"></button>').join('')+'</div><div class="arrows">'+circle('shoeBack','Previous shoe','left')+'<span class="micro">'+num(id-12)+' / 06</span>'+circle('shoeForward','Next shoe','right')+'</div>':'';
 openPanel(wide?'Footwear':'Product details','<div class="product"><div><div class="picture '+(id===18?'hero':'')+'"><img src="'+p.img+'" alt="'+p.name+'"></div>'+thumbs+'</div><div class="detail"><div class="flex"><h3>'+p.name+'</h3>'+favorite(id)+'</div><p>'+money(p.price)+' · '+p.color+'</p><p class="sub">'+p.desc+'</p>'+sizes(p)+'<button class="cta" data-action="add" '+(choice[id]?'':'disabled')+'>'+(choice[id]?'Add to bag':'Select a size')+'</button></div></div>','detail',wide);
}
function full(){
 choice={};let {ids,name}=looks[look];
 openPanel(name,'<p>Choose a size for each piece.</p>'+ids.map(id=>'<div class="group"><div class="row">'+tile(products[id])+info(products[id])+'</div>'+sizes(products[id])+'</div>').join('')+'<div class="priceLine">Total <strong>'+total(ids)+'</strong></div><button class="cta" data-action="add" disabled>Choose all sizes</button>','full')
}
function add(ids){
 if(ids.some(id=>!products[id].sizes.includes(choice[id])))return;
 ids.forEach(id=>{
 let size=choice[id],entry=bag.find(p=>p.id===id&&p.size===size);
 if(entry)entry.qty++;else bag.push({id,size,qty:1})
 });
 persist();showBag()
}
const empty=msg=>'<div class="empty">'+msg+'</div><button class="cta" data-action="close">Continue shopping</button>';
function showBag(){
 openPanel('Shopping bag',bag.length?bag.map(({id,size,qty},i)=>{
 const p=products[id];
 return '<div class="row">'+tile(p)+'<div class="info">'+p.name+'<small>'+p.color+' · '+(p.sizes===shoes?'EU ':'')+size+'</small><b>'+money(p.price*qty)+'</b><div class="qty"><button aria-label="Decrease quantity" data-action="reduce" data-id="'+i+'">'+icon('minus',15)+'</button>'+qty+'<button aria-label="Increase quantity" data-action="increase" data-id="'+i+'">'+icon('plus',15)+'</button></div></div><button class="remove" data-action="remove" data-id="'+i+'" aria-label="Remove '+p.name+'">'+icon('close',18)+'</button></div>'
 }).join('')+'<div class="priceLine">Subtotal <strong>'+money(bag.reduce((n,e)=>n+products[e.id].price*e.qty,0))+'</strong></div><button class="cta" data-action="close">Continue shopping</button><p class="sub">Preview store. Your bag stays on this device. Checkout is unavailable.</p>':empty('Your bag is empty.'),'bag')
}
function search(){
 openPanel('Search','<input type="search" placeholder="Search by name or colour" aria-label="Search by name or colour"><div id="hits"></div>','search');
 let field=$('#body input');field.focus();
 field.oninput=()=>{$('#hits').innerHTML=products.filter(p=>(p.name+' '+p.color+' '+(p.id===18?'sunglasses eyewear':p.sizes===shoes?'shoes footwear sneakers':'')).toLowerCase().includes(field.value.toLowerCase().trim())).map(p=>row(p.id)).join('')||'<p class="empty">No matches. Try another name or colour.</p>'};
 field.oninput()
}
let blockedUntil=0;
document.addEventListener('click',e=>{
 if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left){panel.close();return}
 let b=e.target.closest('[data-action]');if(!b||performance.now()<blockedUntil)return;
 let {action,id:raw,size}=b.dataset,id=Number(raw);
 switch(action){
 case 'prev':showLook(look-1);break;
 case 'next':showLook(look+1);break;
 case 'exit':solo=false;showLook(look);break;
 case 'model':if(id===look)solo=!solo;showLook(id);break;
 case 'look':showLook(id);break;
 case 'shoePrev':showShoe(shoe-1);break;
 case 'shoeNext':showShoe(shoe+1);break;
 case 'shoeBack':details(12+(viewId-12+5)%6);break;
 case 'shoeForward':details(12+(viewId-12+1)%6);break;
 case 'shoeDetail':details(shoe+12);break;
 case 'orb':if(shoe===id)details(id+12);else showShoe(id);break;
 case 'glasses':details(18);break;
 case 'product':details(id);break;
 case 'full':full();break;
 case 'bag':showBag();break;
 case 'close':panel.close();break;
 case 'search':search();break;
 case 'saved':openPanel('Saved pieces',saved.length?saved.map(row).join(''):empty('Save a piece with the heart in product details.'),'saved');break;
 case 'fav':saved=saved.includes(id)?saved.filter(n=>n!==id):[...saved,id];persist();b.outerHTML=favorite(id);break;
 case 'footSize':case 'size':{
  const foot=action==='footSize';
  if(foot)footChoice=size;else choice[id]=size;
  for(const opt of b.parentNode.children){opt.classList.toggle('selected',opt===b);opt.setAttribute('aria-pressed',opt===b)}
  const addButton=$(foot?'#shoeSize .cta':'#body .cta');
  if(foot||mode!=='full'||looks[look].ids.every(n=>choice[n])){
    addButton.disabled=false; addButton.textContent=!foot&&mode==='full'?'Add full look to bag':'Add to bag'
  }
  break;
 }
 case 'add':add(mode==='full'?looks[look].ids:[viewId]);break;
 case 'buyShoe':choice={[12+shoe]:footChoice};add([12+shoe]);break;
 case 'reduce':case 'increase':case 'remove':{
  let scroll=panel.scrollTop;
  if(action==='remove'||(action==='reduce'&&bag[id].qty===1))bag.splice(id,1);
  else bag[id].qty+=action==='increase'?1:-1;
  persist();showBag();panel.scrollTop=scroll;break;
 }
 }
});
function swipe(node,change){
 let start=null;
 node.addEventListener('pointerdown',e=>{if(e.isPrimary)start=[e.clientX,e.clientY]});
 node.addEventListener('pointercancel',()=>start=null);
 window.addEventListener('pointerup',e=>{
  if(!start||!e.isPrimary)return;let x=e.clientX-start[0],y=e.clientY-start[1];start=null;
  if(Math.abs(x)>38&&Math.abs(x)>Math.abs(y)*1.15){blockedUntil=performance.now()+300;change(x<0?1:-1)}
 })
}
swipe($('#lineup'),d=>showLook(look+d));swipe($('#orbit'),d=>showShoe(shoe+d));
function currentSection(){
 return ['eyewear','footwear','looks'].find(id=>$('#'+id).getBoundingClientRect().top<=innerHeight*.45)||'looks'
}
addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!panel.open&&solo){solo=false;showLook(look)}
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
 const d=e.key==='ArrowLeft'?-1:1;
 if(panel.open){if(panel.classList.contains('wide'))details(12+(viewId-12+d+6)%6);return}
 if(currentSection()==='looks')showLook(look+d);
 if(currentSection()==='footwear')showShoe(shoe+d)
});
function onScroll(){
 const section=currentSection();all('nav a').forEach(a=>a.classList.toggle('current',a.hash==='#'+section))
}
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',()=>{position();placeShoes();onScroll()});
persist();showLook(0);showShoe(0);onScroll();
