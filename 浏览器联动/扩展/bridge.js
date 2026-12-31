chrome.runtime.onMessage.addListener((m, sender, reply)=>{
  if(m!=="open"||sender.id!==chrome.runtime.id||sender.frameId!==0||!sender.url)return;
  const url=new URL(sender.url);
  if(url.origin!=="https://leo8796.github.io"||!/^\/fanqie\/(index\.html)?$/.test(url.pathname))return;
  chrome.runtime.sendNativeMessage("local.fanqie.desktop", {open:true},result=>{
    reply(!chrome.runtime.lastError && result?.ok===true);
  });
  return true;
});
