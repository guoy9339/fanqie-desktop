/* Presentation only. The host page remains the single owner of tasks, timer and sync. */
(()=>{
'use strict';
const $=q=>document.querySelector(q), body=document.body, root=document.documentElement;
const app=$('.app'), top=$('.top'), tabs=$('.tabs'), timer=$('.timer');
if(!app || !timer)return;
const paths={
 today:'M3 10h18M7 3v4m10-4v4M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2M8 15l3 3 5-5',
 tomorrow:'M2 17h20M6 17a6 6 0 0 1 12 0M12 3v5M3 9l2 2M21 9l-2 2M5 21h14',
 plan:'M9 5h11M9 12h11M9 19h11M3 5l1 1 2-2m-3 8 1 1 2-2m-3 8 1 1 2-2',
 week:'M3 10h18M7 3v4m10-4v4M4 5h16q1 0 1 2v13H3V7q0-2 1-2M9 10v10M15 10v10',
 month:'M3 10h18M7 3v4m10-4v4M4 5h16q1 0 1 2v13H3V7q0-2 1-2M8 14h.1m4 0h.1m4 0h.1M8 17h.1m4 0h.1',
 inbox:'M3 13l3-9h12l3 9v7H3zM3 13h5l2 3h4l2-3h5',
 projects:'M3 19V5h7l2 2h9v12zM3 10h18',
 stats:'M4 3v17h17M9 15v-4m5 4V5m5 10V8',
 search:'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0Zm-1.5 5L21 21',
 room:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5',
 exit:'M9 3v6H3m12-6v6h6M3 15h6v6m12-6h-6v6',
 scene:'M3 5h18v14H3zM3 17l6-6 5 5 3-3 4 4M16 9a1 1 0 1 0 .1 0',
 sound:'M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4',
 tune:'M3 7h4m5 0h9M3 17h9m5 0h4M7 5h5v4H7zM12 15h5v4h-5z',
 close:'M6 6l12 12M6 18 18 6',rail:'M3 5h18v14H3zM9 5v14',
 play:'M7 4l12 8-12 8z',pause:'M8 5v14m8-14v14'
};
const icon=name=>'<svg class="ric" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="'+paths[name]+'"/></svg>';
function el(tag,cls,html=''){const n=document.createElement(tag);n.className=cls;n.innerHTML=html;return n}
function button(name,label,fn){
 const b=el('button','roomBtn '+name,icon(name)+'<span>'+label+'</span>');
 b.type='button';b.title=label;b.setAttribute('aria-label',label);b.onclick=fn;return b
}
const key='fanqie.room.v1';
let pref={scene:0,dim:12,vol:25,theme:'auto',compact:false,particles:true};
try{Object.assign(pref,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
function keep(){try{localStorage.setItem(key,JSON.stringify(pref))}catch{}}
const scenes=[['anime-night','星夜阁楼'],['snow','雪山书房'],['sakura','京都樱庭'],['rain','雨山暖灯'],['forest','晨雾林屋'],['anime-summer','晴夏海窗']];
const sounds=[['rain','窗外细雨'],['forest','林间微风'],['stream','山涧清泉'],['ocean','海浪拍岸'],['campfire','篝火噼啪'],['night','夏夜虫鸣']];
const bg=el('div','roomBg'),dust=el('div','dust');
bg.setAttribute('aria-hidden','true');bg.append(dust);body.prepend(bg);
const rail=el('aside','rail'),logo=$('.brand');
logo.innerHTML='<svg viewBox="0 0 36 36" aria-hidden="true"><rect x="1" y="1" width="34" height="34" rx="11" fill="#f08c6c"/><path d="M18 11C5 7 4 27 18 28c14-1 13-21 0-17Z" fill="white"/><path d="M15 7l3 4 4-4m-4 9v4l3 2" stroke="#913e32" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg><span>番茄清单</span>';
$('.auth-brand').innerHTML=logo.innerHTML;
const fold=button('rail','收起侧栏',()=>{pref.compact=!pref.compact;applyRail();keep()});
function applyRail(){body.classList.toggle('compactRail',!!pref.compact);fold.title=pref.compact?'展开侧栏':'收起侧栏';fold.setAttribute('aria-label',fold.title);fold.setAttribute('aria-expanded',String(!pref.compact))}
applyRail();
const railHead=el('div','railHead');railHead.append(logo,fold);
tabs.setAttribute('aria-orientation','vertical');
for(const [i,b] of [...tabs.querySelectorAll('button')].entries()){
 b.title=b.firstChild.textContent+'  ·  '+(i+1);
 b.setAttribute('aria-label',b.firstChild.textContent);
 const name=el('span','navText');name.append(b.firstChild);b.prepend(name);b.insertAdjacentHTML('afterbegin',icon(b.dataset.view));
 if(i===0||i===2||i===5)b.before(el('div','groupName',i===0?'每日清单':i===2?'日程规划':'整理与回顾'));
}
const search=$('#cmdkBtn'),pin=$('#deskPin');
search.innerHTML=icon('search')+'<span>搜索</span><kbd>Ctrl K</kbd>';
pin.lastChild.replaceWith(el('span','pinText','便利贴'));
const foot=el('div','railFoot');foot.append(pin,search);
rail.append(railHead,tabs,foot);app.prepend(rail);
let oldScroll=0;
const zen=button('room','沉浸专注',()=>immersive(!body.classList.contains('zen')));
function immersive(on){
 if(on===body.classList.contains('zen'))return;
 if(on)oldScroll=scrollY;
 body.classList.toggle('zen',on);
 zen.innerHTML=icon(on?'exit':'room')+'<span>'+(on?'返回清单':'沉浸专注')+'</span>';
 zen.title=on?'返回清单（Esc）':'沉浸专注';zen.setAttribute('aria-label',zen.title);
 window.scrollTo(0,on?0:oldScroll);zen.blur();
}
const scene=button('scene','切换场景'),sound=button('sound','环境音'),settings=button('tune','计时设置');
const pane=el('section','roomPane');pane.popover='manual';body.append(pane);
const head=el('div','paneHead'),caption=el('strong',''),close=button('close','关闭',()=>pane.hidePopover());
head.append(caption,close);pane.append(head);
const gallery=el('div','gallery'),mixer=el('div','mixer'),grid=$('details.settings .grid');
pane.append(gallery,mixer,grid);
let opened;
function panel(b,box,title){
 b.setAttribute('aria-expanded','false');b.addEventListener('click',()=>{
  const same=opened===b && pane.matches(':popover-open');
  if(pane.matches(':popover-open'))pane.hidePopover();
  if(same)return;
  opened=b;caption.textContent=title;for(const c of [gallery,mixer,grid])c.hidden=c!==box;
  pane.showPopover();b.setAttribute('aria-expanded','true');
 });
}
pane.addEventListener('beforetoggle',e=>{if(e.newState==='closed')opened?.setAttribute('aria-expanded','false')});
panel(scene,gallery,'自习室场景');panel(sound,mixer,'自然环境音');panel(settings,grid,'计时设置');
$('details.settings').remove();
const bar=el('div','roomTools');bar.append(scene,sound,settings);top.prepend(bar);top.insertBefore(zen,$('#acct'));
document.addEventListener('pointerdown',e=>{
 if(pane.matches(':popover-open')&&!pane.contains(e.target)&&!bar.contains(e.target))pane.hidePopover()
},true);
new MutationObserver(()=>{if(!$('#alarm').hidden&&pane.matches(':popover-open'))pane.hidePopover()}).observe($('#alarm'),{attributes:true,attributeFilter:['hidden']});
const wall=el('div','wallChoices');gallery.append(wall);
function slider(parent,label,min,max,key,change){
 const wrap=el('label','roomSlide','<span>'+label+'</span><input type="range" min="'+min+'" max="'+max+'"><output></output>');
 const input=wrap.querySelector('input');input.value=pref[key];wrap.lastChild.textContent=input.value+'%';
 input.oninput=()=>{pref[key]=+input.value;wrap.lastChild.textContent=input.value+'%';change();keep()};parent.append(wrap)
}
function dim(){bg.style.setProperty('--shade',pref.dim/100)}
function setTheme(){if(pref.theme==='auto')root.removeAttribute('data-theme');else root.dataset.theme=pref.theme;
 for(const b of gallery.querySelectorAll('[data-palette]'))b.setAttribute('aria-pressed',String(b.dataset.palette===pref.theme))}
const wallUrl=s=>'url("room/study-'+s+'.jpg")';
function paint(){
 const [id,label]=scenes[pref.scene]||scenes[0];
 bg.style.backgroundImage=wallUrl(id);scene.querySelector('span').textContent=label;scene.title='切换场景 · '+label;
 [...wall.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===pref.scene)));
 dust.replaceChildren();dust.dataset.weather=id;
 if(!pref.particles)return;
 for(let i=0;i<(id==='rain'?52:24);i++){
   const a=el('i','');a.style.left=Math.random()*100+'%';a.style.top=Math.random()*100+'%';
   a.style.animationDelay=-Math.random()*15+'s';a.style.setProperty('--v',.72+Math.random()*.7);dust.append(a)
 }
}
scenes.forEach(([id,label],i)=>{
 const b=el('button','choice','<span>'+label+'</span>');b.style.backgroundImage=wallUrl(id);
 b.onclick=()=>{pref.scene=i;paint();keep()};wall.append(b)
});
slider(gallery,'背景遮光',0,70,'dim',dim);
const particles=el('label','fxOpt','<input type="checkbox"> 窗景微动');
particles.firstChild.checked=pref.particles;particles.firstChild.onchange=e=>{pref.particles=e.target.checked;paint();keep()};
gallery.append(particles);
const palette=el('div','palette','<span>清单外观</span>');
for(const [k,v] of [['auto','跟随系统'],['light','浅色'],['dark','深色']]){
 const b=el('button','',v);b.dataset.palette=k;b.onclick=()=>{pref.theme=k;setTheme();keep()};palette.append(b)
}
gallery.append(palette);paint();dim();setTheme();
const audio=new Audio();audio.loop=true;audio.volume=pref.vol/100;
const notify=el('span','roomMsg');notify.setAttribute('role','status');
const choices=el('div','soundChoices');mixer.append(choices);
let current=-1;
function reflect(){
 const active=!audio.paused && current>=0;
 sound.querySelector('span').textContent=active?sounds[current][1]:'环境音';
 sound.classList.toggle('playing',active);
 [...choices.children].forEach((b,i)=>{const on=active&&i===current;b.setAttribute('aria-pressed',String(on));b.firstChild.outerHTML=icon(on?'pause':'play')})
}
sounds.forEach(([file,label],i)=>{
 const b=button('play',label,async()=>{
   notify.textContent='';
   if(current===i&&!audio.paused){audio.pause();return}
   if(current!==i){audio.src='room/'+file+'.mp3';current=i}
   try{await audio.play()}catch(e){if(e.name!=='AbortError')notify.textContent='音频未能播放，请重试。'}
 });choices.append(b)
});
audio.onplay=audio.onpause=audio.onerror=reflect;
slider(mixer,'音量',0,100,'vol',()=>audio.volume=pref.vol/100);
mixer.append(notify);reflect();
const prog=$('#prog'),line=el('div','roomProgress','<i></i>'),time=$('#time');
const clockBox=el('div','clockBox');
timer.prepend(clockBox);clockBox.append($('#dial'),$('#stats'));
new ResizeObserver(()=>{
 if(timer.offsetHeight>0&&!body.classList.contains('zen'))timer.style.setProperty('--height',timer.offsetHeight+'px')
}).observe(timer);
$('.dial-center').insertBefore(line,$('#now'));
function readClock(){
 const total=parseFloat(prog.style.strokeDasharray)||2*Math.PI*108;
 const remaining=parseFloat(prog.style.strokeDashoffset)||0;
 line.firstChild.style.width=(100*Math.max(0,Math.min(1,1-remaining/total)))+'%';
 time.classList.toggle('longTime',time.textContent.length>5);
 timer.classList.toggle('isRunning',$('#toggle').textContent==='暂停');
}
const watch=new MutationObserver(readClock);
watch.observe(prog,{attributes:true,attributeFilter:['style']});watch.observe(time,{childList:true});watch.observe($('#toggle'),{childList:true});readClock();
const tip=$('#main');
function shortcuts(){
 const hint=tip.querySelector(':scope > .hint');
 if(hint){const box=el('details','roomHelp','<summary>快捷键与添加技巧</summary>');hint.before(box);box.append(hint)}
}
new MutationObserver(shortcutsOnce).observe(tip,{childList:true});
function shortcutsOnce(){if(tip.querySelector(':scope > .hint'))shortcuts()}
shortcuts();
document.addEventListener('keydown',e=>{
 if(!$('#alarm').hidden || !$('#cmdk').hidden)return;
 if(pane.matches(':popover-open')){
  if(e.key==='Escape'){pane.hidePopover();e.preventDefault()}
  e.stopPropagation();return;
 }
 if(body.classList.contains('zen')&&!e.isComposing){
   if(e.key==='Escape'){immersive(false);e.preventDefault();e.stopPropagation()}
   else if(/^[1-8nN/]$/.test(e.key)||(e.ctrlKey&&e.key.toLowerCase()==='k'))immersive(false);
 }
},true);
body.classList.add('roomReady');
})();
