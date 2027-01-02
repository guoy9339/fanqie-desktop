'use strict';
const { chromium } = require('playwright');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname,'../build/Dev/应用/web');
process.chdir(path.resolve(__dirname,'..'));
fs.mkdirSync('test-results',{recursive:true});

// Each suite starts in a new temporary context. No real WebView profile.
async function run(browser,name,suite) {
  const ctx=await browser.newContext({viewport:{width:1360,height:820},locale:'zh-CN',
    serviceWorkers:'block',colorScheme:'light'});
  try {
    const errors=[];
    ctx.on('page',page=>page.on('pageerror',e=>errors.push([page.url(),e.message,e.stack])));
    await ctx.route('**/*',route=>{
      const url=new URL(route.request().url());
      const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
      if(url.origin==='https://fanqie.example' && file.startsWith(root+path.sep) && fs.existsSync(file))
        return route.fulfill({path:file});
      return route.abort();
    });
    const p=await ctx.newPage();
    p.setDefaultTimeout(6000);
    const go=selector=>p.locator(selector).first().click();
    const shot=async key=>{
      await p.waitForTimeout(320);
      await p.screenshot({path:'test-results/'+name+'-'+key+'.png'});
    };
    await ctx.addInitScript(({detail})=>{
      if(location.origin!=='https://fanqie.example')return;
      window.chrome.webview={postMessage:m=>window.lastSent=m,addEventListener:(k,l)=>window.receive=l};
      if(localStorage.getItem('init'))return;
      localStorage.setItem('init','1');
      const d=new Date(), day=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
      const tasks=['检查第一组示例','复习第二组示例','英语阅读','散步','整理周计划'].map((title,i)=>({
        title,id:'t'+i,date:day,completed:i===4,categories:[i===3?'运动':i===4?'生活':'学习'],
        project:i<2?'p1':'',order:i,poms:i===0?2:0,pomLog:i===0?{[day]:2}:{}
      }));
      if(detail){
        const page='https://ysyx.oscc.cc/docs/2607/f/4.html';
        const lines=['第 1 周 · 第 2 天 · 135 分钟','[F4 计算机系统的状态机模型]('+page+')','',
          '**完成标准**','用样例数据验证任务详情和原题定位。','','**讲义原题**'];
        ['继续执行上述指令','计算10以内的奇数之和','在线运行C程序','继续执行上述程序'].forEach((title,i)=>{
          const q=encodeURIComponent(title);
          lines.push('- [ ] ['+title+']('+page+'#fq'+(i+1)+'='+q+':~:text='+q+')');
        });
        Object.assign(tasks[0],{title:'F4 · 手推寄存器变化并用 C 验算',notes:lines.join('\n'),poms:0,pomLog:{},est:3,
          days:[],doneAt:null,doneDays:[],from:'',repeat:null,rolledFrom:null,rolls:0,spawned:''});
      }
      localStorage.setItem('pomodoro-todo:state',JSON.stringify({version:3,tasks,
        projects:[{id:'p1',name:'示例项目',cat:'学习'}],daily:{[day]:{p:2,m:50,c:{学习:2},h:{10:2}}},
        cycleDate:day,cycle:2,activeId:'t0',ui:{view:'today'}}));
      localStorage.setItem('pomodoro-todo:guest','1');
    },{detail:name==='detail'});
    await p.goto('https://fanqie.example/index.html');
    await p.waitForSelector('#main .qa-in',{state:'visible'});
    if(name==='detail') await go('#main .row[data-id=t0] textarea.title');
    await shot('start');
    await suite(p,go,shot,assert,ctx);
    assert.deepEqual(errors,[]);
  } finally {await ctx.close()}
}
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true,chromiumSandbox:true});
  try {
    for(const name of ['daily','detail','duration','flows','roundtrip']){
      console.log('Testing',name);
      await run(browser,name,require('./'+name+'.cjs'));
    }
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
