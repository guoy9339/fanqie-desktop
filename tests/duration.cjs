'use strict';
module.exports=async (p,go,shot,assert)=>{
  const open=id=>go('#main .row[data-id='+id+'] textarea.title');
  const action=action=>p.evaluate(action=>window.receive({data:{kind:'action',action}}),action);
  const check=async(total,round=null)=>{
    assert.equal(await p.textContent('#dTotalTime'),total);
    assert.equal(await p.isVisible('#dRound'),round!==null);
    if(round!==null) assert.equal(await p.textContent('#dRoundTime'),round);
  };
  // Advance only the timer's time source. Keep browser rendering and click events real.
  const advance=seconds=>p.evaluate(seconds=>{
    const now=Date.now()+seconds*1000;
    Date.now=()=>now;
    window.receive({data:{kind:'pulse'}});
  },seconds);
  await advance(0);
  await open('t0'); await check('约 00:50:00'); await go('#dClose');
  await open('t1'); await check('00:00:00'); await go('#dFocus');
  await advance(716); await open('t1'); await check('00:11:56','00:11:56');
  await shot('active');
  await action('toggle'); await advance(60); await check('00:11:56','00:11:56');
  assert.equal(await p.textContent('#dRoundLabel'),'本轮已暂停');
  await p.reload(); await advance(0); await open('t1'); await check('00:11:56','00:11:56');
  await action('toggle'); await advance(1); await check('00:11:57','00:11:57');
  await go('#dClose'); await open('t0'); await check('约 00:50:00'); await go('#dClose');
  await open('t1'); await advance(783); await check('00:25:00');
  await action('dismiss'); await action('toggle'); await advance(60); await check('00:25:00');
  await action('reset'); await go('#dClose');
  await go('button[data-mode=focus]'); await go('.roomBtn.tune');
  await p.fill('#s-focus','30'); await p.keyboard.press('Tab'); await go('#s-free');
  await p.keyboard.press('Escape'); await open('t1'); await check('00:25:00');
  await go('#dFocus'); await advance(73); await open('t1'); await check('00:26:13','00:01:13');
  await action('reset'); await check('00:25:00');
  await action('toggle'); await advance(3608); await check('01:25:08','01:00:08');
  await action('toggle'); await advance(10); await action('finish'); await check('01:25:08');
  await go('#dPomPlus'); await check('约 01:55:08'); await go('#dPomMinus'); await check('01:25:08');
  await go('#dClose'); await go('#acctBtn'); await go('#acctExport');
  const data=await p.inputValue('#ioText');
  await go('#ioCancel'); await go('#acctBtn'); await go('#acctImport'); await p.fill('#ioText',data); await go('#ioGo');
  await p.reload(); await open('t1'); await check('01:25:08');
  await go('#dPomMinus'); await check('00:55:04'); await go('#dPomMinus'); await check('00:25:00');
  await go('#dChk'); await check('00:25:00');
  // A backup includes settings but no local timer. Do not count the default 25:00 as a pause.
  await p.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem('pomodoro-todo:state'));
    Object.assign(state.settings,{focus:45,free:false});
    state.activeId='t2';
    localStorage.setItem('pomodoro-todo:state',JSON.stringify(state));
    localStorage.removeItem('pomodoro-todo:timer');
  });
  await p.reload(); await advance(0); await open('t2'); await check('00:00:00');
  await go('#dFocus'); await advance(716); await open('t2'); await check('00:11:56','00:11:56');
  assert.equal(await p.textContent('#time'),'33:04');
  await p.setViewportSize({width:540,height:760});
  await p.locator('.dx-duration').scrollIntoViewIfNeeded(); await shot('narrow');
  await p.setViewportSize({width:1360,height:820});
  await go('#dClose'); await go('.roomBtn.tune'); await p.fill('#s-focus','20');
  await p.keyboard.press('Tab'); await p.keyboard.press('Escape');
  await open('t2'); await check('00:11:56','00:11:56');
  await advance(1984); await check('00:45:00');
  console.log('Task time: live, pause, reload, history, breaks, free timing, adjustments and backup OK');
};
