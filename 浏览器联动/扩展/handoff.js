if(/^\/fanqie\/(index\.html)?$/.test(location.pathname)){
  window.stop();
  const html=document.createElement("html");
  html.lang="zh-CN";
  const body=document.createElement("body");
  html.append(body);
  if(document.documentElement)document.documentElement.replaceWith(html);else document.append(html);
  document.title="番茄清单 · 桌面版";
  body.style.cssText="background:#fffcf2;color:#332d27;text-align:center;margin:18vh 20px;font:15px/1.8 'Microsoft YaHei UI',sans-serif";
  const title=document.createElement("h2"),summary=document.createElement("p"),button=document.createElement("button");
  title.textContent="番茄清单";button.textContent="显示桌面版";
  button.style.cssText="font:inherit;background:#b63b2d;color:white;padding:5px 20px;border:0;border-radius:18px;cursor:pointer";
  body.append(title,summary,button);
  async function launch(){
    button.disabled=true;summary.textContent="正在切换到桌面版…";
    let ok=false;
    try{ok=await chrome.runtime.sendMessage("open")}catch{}
    button.disabled=false;
    summary.textContent=ok?"已切换到桌面版。本页不会单独计时。":"请运行「浏览器联动」文件夹中的「设置联动」，再点下方按钮。停用此扩展可恢复原网页。";
    if(ok&&history.length<=1)window.close();
  }
  button.onclick=launch;launch();
}
