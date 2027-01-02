'use strict';
module.exports=async (p,go,shot,assert,ctx)=>{
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('pomodoro-todo:state')));
  const send=(page,data)=>page.evaluate(data=>window.receive({data}),data);
  const advance=ms=>p.evaluate(ms=>{
    const time=Date.now()+ms;
    Date.now=()=>time;
    window.receive({data:{kind:'pulse'}});
  },ms);
  // Fix the local calendar to the first Saturday of 2027, independently of the test machine.
  await p.clock.setFixedTime(new Date(2027,0,2,14));
  await p.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('pomodoro-todo:state')), td='2027-01-02';
    for(const t of s.tasks){
      t.date=td+(t.id==='t2'?'T09:30':'');
      t.pomLog=t.poms?{[td]:t.poms}:{};
      if(t.completed)t.doneAt=td;
    }
    s.daily={[td]:{p:2,m:50},'2027-01-01':{p:1,m:25},'2026-12-31':{p:4,m:100}};
    s.cycleDate=td;
    localStorage.setItem('pomodoro-todo:state',JSON.stringify(s));
  });
  await p.reload();
  await p.waitForSelector('#daySummary');
  assert.equal(await p.isVisible('.daydrop'),false);
  assert.equal(await p.isVisible('#finish'),false);
  await go('[data-id=t1] .play');
  await advance(716000);
  await go('#toggle');
  await advance(60000);
  await shot('paused');
  await go('#finish');
  const s=await state(), task=s.tasks.find(t=>t.id==='t1');
  assert.equal(task.poms,0);
  assert.deepEqual(task.focusLog,[{day:'2027-01-02',poms:0,seconds:716}]);
  assert.equal(s.cycle,2);
  assert.equal(s.daily['2027-01-02'].p,2);
  assert.equal(Math.round(s.daily['2027-01-02'].m*60),3716);
  assert.equal(await p.innerText('#time'),'25:00');
  assert.equal(await p.isVisible('#finish'),false);
  await send(p,{kind:'action',action:'finish'});
  assert.deepEqual(await state(),s);
  await go('#acctBtn'); await go('#acctExport');
  const data=await p.inputValue('#ioText');
  await go('#ioCancel'); await go('#acctBtn'); await go('#acctImport');
  await p.fill('#ioText',data); await go('#ioGo'); await p.reload();
  assert.match(await p.innerText('.day-total'),/1 小时 1 分钟 56 秒/);
  assert.match(await p.innerText('.day-tasks'),/11 分钟 56 秒/);
  await shot('summary');
  await go('.day-head button');
  await shot('year');
  assert.equal(await p.locator('.heat-day').count(),365);
  assert.equal(await p.getAttribute('.heat-day[aria-current]','data-day'),'2027-01-02');
  assert.equal(await p.locator('.heat-day:enabled').count(),2);
  assert.match(await p.innerText('.breakdown'),/11 分钟 56 秒/);
  const aligned=()=>p.evaluate(()=>{
    const grid=document.querySelector('.heat'), current=grid.querySelector('[aria-current]');
    const rect=d=>grid.querySelector('[data-day="'+d+'"]').getBoundingClientRect();
    const t=current.getBoundingClientRect();
    return {
      width:grid.scrollWidth-grid.clientWidth, height:grid.scrollHeight-grid.clientHeight,
      row:t.top-rect('2027-01-09').top, column:t.left-rect('2027-01-01').left,
      first:t.left<rect('2027-01-03').left, bottom:t.bottom-grid.getBoundingClientRect().bottom
    };
  });
  const checkGrid=async()=>{
    const m=await aligned();
    assert(m.width<=1 && m.height<=1 && Math.abs(m.row)<.1 && Math.abs(m.column)<.1
      && m.first && m.bottom<=1,JSON.stringify(m));
  };
  await checkGrid();
  await p.setViewportSize({width:488,height:740});
  await p.locator('.annual').scrollIntoViewIfNeeded(); await shot('narrow');
  await checkGrid();
  await p.setViewportSize({width:1360,height:820});
  await go('.heat-day[data-day="2027-01-01"]');
  assert.match(await p.innerText('.breakdown'),/未关联任务/);
  await go('.annual [aria-label=上一年]');
  assert.match(await p.innerText('.annual h3'),/2026/);
  assert.match(await p.innerText('.sbig'),/1 小时 40 分钟/);
  await go('.annual [aria-label=上一年]'); await go('.annual [aria-label=上一年]');
  assert.equal(await p.locator('.heat-day').count(),366);
  await go('[data-act=srange][data-r=month]');
  assert.match(await p.innerText('.sbig'),/1 小时 26 分钟 56 秒/);
  await go('[data-act=srange][data-r=today]');
  await go('.focus-row[data-id=t1]');
  assert.equal(await p.innerText('#dTotalTime'),'00:11:56');
  await go('#dPomPlus'); await go('#dPomMinus');
  assert.equal(await p.innerText('#dTotalTime'),'00:11:56');
  await go('#dClose');
  await go('[data-view=today]');
  const date=id=>'#main .row[data-id='+id+'] [data-act=date]';
  await go(date('t2')); await shot('reschedule');
  assert(await p.locator('#pop').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
  await go('#pop button:has-text("明天")');
  assert.equal((await state()).tasks.find(t=>t.id==='t2').date,'2027-01-03T09:30');
  await p.hover('[data-id=t3]'); await go(date('t3'));
  await go('#pop .md[aria-label="1/4 周一"]');
  assert.equal((await state()).tasks.find(t=>t.id==='t3').date,'2027-01-04');
  await p.hover('[data-id=t1]'); await go(date('t1')); await go('#pop button:has-text("多选日期")');
  await go('#pop .md[aria-label="1/4 周一"]'); await go('#pop button:has-text("完成")');
  assert.deepEqual((await state()).tasks.find(t=>t.id==='t1').days,['2027-01-02','2027-01-04']);
  await send(p,{kind:'shown',value:true});
  await go('[data-id=t0] .play'); await advance(22000);
  await go('.roomBtn.room'); assert(await p.isVisible('#finish')); await p.keyboard.press('Escape');
  const w=await ctx.newPage();
  await w.setViewportSize({width:310,height:430});
  await w.goto('https://fanqie.example/note.html');
  await send(w,await p.evaluate(()=>window.lastSent)); await w.click('#finish');
  await send(p,await w.evaluate(()=>window.lastSent));
  assert.equal((await state()).tasks.find(t=>t.id==='t0').focusLog[0].seconds,22);
  await w.close();
  const grip=await p.locator('[data-id=t0] .grip').first().boundingBox();
  await p.mouse.move(grip.x+3,grip.y+6); await p.mouse.down();
  await p.mouse.move(grip.x+12,grip.y+10,{steps:4});
  await p.waitForSelector('.daydrop.show');
  const pill=await p.locator('.daydrop .pill').first().boundingBox();
  await p.mouse.move(pill.x+15,pill.y+18,{steps:10});
  await p.waitForTimeout(240); await p.mouse.up();
  await p.waitForSelector('.daydrop',{state:'hidden'});
  assert.equal((await state()).tasks.find(t=>t.id==='t0').date,'2027-01-03');
  await p.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('pomodoro-todo:state'));
    for(let i=0;i<12;i++)s.tasks.push({...s.tasks[0],id:'more'+i,title:'长任务标题'.repeat(12),poms:1,
      pomLog:{'2027-01-02':1},focusLog:[{day:'2027-01-02',poms:1,seconds:1500}]});
    s.daily['2027-01-02'].m+=300;
    s.daily['2027-01-02'].p+=12;
    localStorage.setItem('pomodoro-todo:state',JSON.stringify(s));
  });
  await p.reload(); await go('#toggle');
  for(const [width,height] of [[1360,820],[1024,680],[1360,600],[1024,540]]){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(150);
    assert(await p.isVisible('#finish'));
    const card=await p.locator('#daySummary').boundingBox(), timer=await p.locator('.timer').boundingBox();
    if(card)assert(card.y+card.height<timer.y,'card intersects timer');
    assert(timer.y+timer.height<=height,'timer outside window');
    if(height===680)await shot('compact');
  }
  await p.setViewportSize({width:488,height:740});
  assert.equal(await p.isVisible('#daySummary'),false);
  await go('.today-focus'); assert(await p.isVisible('.breakdown'));
  console.log('Early stop, daily time, year layout, leap year, date moves, backup and note OK');
};
