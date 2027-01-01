module.exports=async (p,go,shot,assert,ctx)=>{
 const txt=s=>p.locator(s).innerText(),press=k=>p.keyboard.press(k),state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('pomodoro-todo:state')));
 const send=(w,m)=>w.evaluate(data=>window.receive({data}),m),host=w=>w.evaluate(()=>window.lastSent);
 const show=v=>go('button[data-view='+v+']');
 const before=await state();
 await go('.roomBtn.room');await shot('zen');await press('Escape');
 await go('.roomBtn.scene');await shot('gallery');await go('[data-palette=dark]');await go('.choice:nth-child(2)');await press('Escape');await shot('dark');
 await go('.roomBtn.sound');await go('.soundChoices button');await p.waitForSelector('.playing');await go('.soundChoices button');await press('Escape');
 assert.deepEqual(before,await state());console.log('themes sound immersion OK');
 await go('.roomBtn.tune');await shot('settings');await go('#s-free');await press('Escape');
 assert.equal(await txt('#time'),'00:00');
 await go('.roomBtn.tune');await go('#s-free');await press('Escape');
 await go('button[data-mode=short]');assert.equal(await txt('#time'),'05:00');await go('button[data-mode=long]');await go('button[data-mode=focus]');
 await go('#deskPin');assert.equal((await host(p)).kind,'pin');await send(p,{kind:'shown',value:true});
 const w=await ctx.newPage();w.on('pageerror',e=>{console.log('NOTE',e);process.exitCode=1});
 await w.setViewportSize({width:340,height:430});await w.goto('https://fanqie.example/note.html');
 const note=await host(p);assert.equal(note.rows.length,5);
 await send(w,{kind:'prefs',fold:false,alpha:93});await send(w,note);await w.screenshot({path:'test-results/sticky.png'});
 await send(w,{kind:'prefs',fold:true,alpha:93});await w.setViewportSize({width:310,height:143});await w.screenshot({path:'test-results/fold.png'});
 await send(w,{kind:'prefs',fold:false,alpha:93});await w.setViewportSize({width:340,height:430});
 await w.locator('.play').first().click();await send(p,await host(w));assert.equal(await txt('#toggle'),'暂停');
 await go('.roomBtn.room');await p.waitForTimeout(1150);await send(p,{kind:'pulse'});assert.notEqual(await txt('#time'),'25:00');
 await press('Escape');await go('#toggle');await send(p,{kind:'pulse'});await send(w,await host(p));assert.equal(await w.locator('#time').innerText(),await txt('#time'));
 await w.locator('.box').first().click();await send(p,await host(w));assert.equal((await state()).tasks.find(t=>t.id==='t0').completed,true);
 await w.close();console.log('sticky note bridge, task focus/done, clock and modes OK');
 await go('[data-act=tlmode][data-m=tl]');await shot('timeline');await go('[data-act=tlmode][data-m=list]');
 await p.fill('.qa-in','复习线性代数 2个番茄');await press('Enter');assert.equal((await state()).tasks.length,6);
 await go('#main .row[data-id=t2] textarea.title');await p.fill('#dTitle','精读英文文章');await press('Tab');await press('Escape');
 assert((await state()).tasks.some(t=>t.title==='精读英文文章'));
 await go('#cmdkBtn');await p.fill('#cmdkIn','精读英文');assert((await txt('#cmdk')).includes('精读英文'));await press('Escape');
 await go('#acctBtn');await go('#acctExport');assert(await p.locator('#io').isVisible());console.log('edit, search, export OK');
 await p.reload();await p.waitForSelector('#main .qa-in');assert.equal((await state()).tasks.length,6);assert.equal(await txt('.scene span'),'雪山书房');
 for (const v of ['tomorrow','plan','week','month','inbox','projects','stats','today']){
   await show(v);assert.equal(await p.locator('[data-view='+v+']').getAttribute('aria-selected'),'true');
   if(v==='week'){await go('.roomBtn.room');assert(await p.locator('#time').isVisible());await press('Escape')}
   if(v==='projects'||v==='stats')await shot(v);
   for(const width of [1360,1024,820,488]){
    await p.setViewportSize({width,height:740});
    const dx=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert(dx<=1,"overflow "+v+" "+width+" "+dx);
   }
   await p.setViewportSize({width:1360,height:820})
 }
 console.log('8 views & reload OK')
}
