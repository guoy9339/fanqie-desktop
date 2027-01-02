  // Bridge owned by the main window. No counter or storage lives in the note.
  const native = window.chrome?.webview;
  const pin = $("#deskPin");
  pin.hidden = !native;
  const send = obj => native?.postMessage(obj);
  function requestNoteRefresh(){
    if(noteQueued || !window.chrome?.webview) return;
    noteQueued=true;
    queueMicrotask(()=>{ noteQueued=false; if(noteReady) publishNote(); });
  }
  function todayRows(){
    const d=todayStr();
    return openThenDone(state.tasks.filter(t=>onDay(t,d) || (t.date && lastDay(t)<d && !t.completed)),
      (a,b)=>(dayOf(a)<dayOf(b)?-1:dayOf(a)>dayOf(b)?1:0)||byOrder(a,b),d)
      .map(t=>({id:t.id,title:t.title||"未命名任务",done:doneOn(t,d),can:canFocus(t),active:t.id===state.activeId}));
  }
  function publishNote(){
    const t=getTask(state.activeId), active=t&&!t.completed?t:null;
    const up=isUp(), running=T.running, wait=!!cloudPending;
    const ms=Math.max(0,up?(running?Date.now()-T.startAt:T.elapsed||0):(running?T.endAt-Date.now():T.remaining));
    const total=T.focusMs||dur(T.mode);
    const data={kind:"state",valid:!!mode,wait,running,up,canFinish:canFinish(),phase:MODE_NAME[T.mode],
      day:todayStr(),clock:up?fmtUp(ms):fmt(ms),progress:clamp((up?ms%total:total-ms)/total,0,1),
      label:running?"暂停":(up?ms>0:ms<total)?"继续":"开始",
      title:active?active.title||"未命名任务":T.mode!=="focus"?"休息一下":running?"自由专注":"未选择任务",
      project:active?getProj(active.project)?.name||"":"",
      rows:mode&&noteShown?todayRows():[],alarm:alarmEl.hidden?"":$("#alarmT").textContent};
    data.progress=Math.round(data.progress*1000)/1000;
    if(!noteShown){data.clock="";data.progress=0;}
    const s=JSON.stringify(data);
    if(s!==lastNote){lastNote=s;send(data);}
  }
  function toggleNote(){ if(mode)send({kind:"pin"}); }
  pin.onclick=toggleNote;
  window.addEventListener("keydown",e=>{
    if(e.ctrlKey&&e.shiftKey&&e.code==="KeyP"){e.preventDefault();toggleNote()}
  },true);
  native?.addEventListener("message",({data:m})=>{
    if(m.kind==="shown"){
      noteShown=m.value;
      pin.setAttribute("aria-pressed",String(noteShown));
      pin.title=noteShown?"收起置顶便利贴":"打开置顶便利贴（Ctrl+Shift+P）";
      lastNote="";requestNoteRefresh();return;
    }
    if(!mode)return;
    if(m.kind==="pulse"){ tick();requestNoteRefresh();return; }
    if(cloudPending||m.kind!=="action")return;
    if(T.running&&!T.up&&T.endAt<=Date.now()){tick();return;}
    switch(m.action){
      case "toggle":toggle();break;
      case "reset":alarmHide();reset();break;
      case "finish":finishFocus();break;
      case "done":case "focus":{
        const row=todayRows().find(t=>t.id===m.id);
        if(!row||m.day!==todayStr())break;
        if(m.action==="done"&&row.done===m.wasDone)toggleDay(getTask(row.id),m.day);
        if(m.action==="focus"&&row.can&&!row.done)focusTask(row.id);
        break;
      }
      case "dismiss":alarmHide();break;
    }
    requestNoteRefresh();
  });
  noteReady=true;
