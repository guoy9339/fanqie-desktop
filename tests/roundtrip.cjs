module.exports=async (p,go,shot,assert,ctx)=>{
 await go('[data-id=t2] .play');assert.equal(await p.innerText('#toggle'),'暂停');await go('#toggle');await go('#reset');
 await go('.railHead button');await shot('compact');await go('.railHead button');
 await go('#acctBtn');await go('#acctExport');const data=await p.inputValue('#ioText');
 await go('#ioCancel');await go('#acctBtn');await go('#acctImport');await p.fill('#ioText',data);await go('#ioGo');
 const test=await p.evaluate(()=>JSON.parse(localStorage.getItem("pomodoro-todo:state")));
 for(const k of ['tasks','daily','projects','settings','events'])assert.deepEqual(test[k],JSON.parse(data)[k]);
 await p.evaluate(()=>{localStorage.removeItem('pomodoro-todo:guest')});await p.reload();await p.waitForSelector('#authGuest');await shot('auth');
 await go('#authGuest');await p.waitForSelector('.qa-in');assert.equal(await p.locator('li.row').count(),5);
 await go('.roomBtn.tune');await p.fill('#s-focus','32');await p.keyboard.press('Tab');await p.keyboard.press('Escape');
 assert.equal(await p.innerText('#time'),'32:00');
 await go('#toggle');await p.waitForTimeout(1150);await p.reload();await p.waitForSelector('.qa-in');assert.equal(await p.innerText('#toggle'),'暂停');await go('#toggle');
 await go('.roomBtn.scene');
 for(let i=1;i<=6;i++){
  await go('.choice:nth-child('+i+')');
  const ok=await p.evaluate(async()=>{let img=new Image;img.src=document.querySelector('.roomBg').style.backgroundImage.slice(5,-2);await img.decode();return img.naturalWidth===2560 && img.naturalHeight===1440;});assert(ok)
 }
 await p.keyboard.press('Escape');await go('.roomBtn.sound');
 for(let i=1;i<=6;i++){
  let b='.soundChoices button:nth-child('+i+')';await go(b);await p.waitForSelector(b+'[aria-pressed=true]');await go(b)
 }
 await p.keyboard.press('Escape');
 console.log("focus click, collapse, import roundtrip, login view, guest, custom duration, timer reload, 6 scenes, 6 ambiences OK");
}
