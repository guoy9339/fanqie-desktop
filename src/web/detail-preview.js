  // Derive completion from rendered Markdown, including nested tasks, excluding code.
  let progressDelay;
  function detailCount(view){
    const items = view.querySelectorAll("input[type=checkbox][data-ln]");
    const total=items.length, done=Array.from(items).filter(box=>box.checked).length;
    $("#dxMeter").hidden=!total;
    $("#dxLabel").textContent=total ? "子任务  "+done+" / "+total : "";
    $("#dxProgress").max=total || 1;
    $("#dxProgress").value=done;
  }
  function refreshDetailCount(t){
    clearTimeout(progressDelay);
    progressDelay=setTimeout(()=>{
      if(editId!==t.id || dr.dataset.notesMode!=="edit")return;
      const preview=document.createElement("template");
      preview.innerHTML=renderMd(t.notes);
      detailCount(preview.content);
    },150);
  }
  function decoratePreview(){
    clearTimeout(progressDelay);
    const view=$("#dNotesView");
    detailCount(view);
    // Only style the generated plan blocks. Original text, links and line numbers stay intact.
    for(const p of view.querySelectorAll(":scope > p")){
      const title=p.firstElementChild;
      if(/^第\s*\d+\s*周\s*·\s*第\s*\d+\s*天\s*·\s*\d+\s*分钟\s*$/.test(p.firstChild?.nodeValue||"") && p.querySelector("a")){
        p.classList.add("dx-lesson");
        p.querySelector("a").insertAdjacentHTML("beforeend",'<svg class="dx-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"/></svg>');
      }else if(title?.tagName==="STRONG" && p.firstChild===title){
        if(title.textContent==="完成标准"){
          p.classList.add("dx-goal");
          title.insertAdjacentHTML("afterbegin",'<svg class="dx-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 12h.01"/></svg>');
        }else if(title.textContent==="讲义原题" || title.textContent==="讲义定位"){
          p.classList.add("dx-list-title");
          title.insertAdjacentHTML("afterbegin",'<svg class="dx-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6l2 2 3-4m3 3h10M3 16l2 2 3-4m3 3h10"/></svg>');
        }
      }
    }
    for(const ul of view.querySelectorAll("ul,ol")){
      if(!ul.children.length || !Array.from(ul.children).every(li=>li.classList.contains("task")))continue;
      ul.classList.add("dx-list");
      for(const row of ul.children){
        const box=row.firstElementChild;
        box.setAttribute("aria-label",row.textContent.trim().slice(0,160)||"子任务");
        const link=box.nextElementSibling;
        if(link?.tagName==="A" && row.childNodes.length===2){
          link.classList.add("dx-jump");
          link.insertAdjacentHTML("beforeend",'<svg class="dx-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"/></svg>');
        }
      }
    }
    for(const box of view.querySelectorAll("input[data-ln]:not([aria-label])")){
      box.setAttribute("aria-label",box.parentElement.textContent.trim().slice(0,160)||"子任务");
    }
  }
  new ResizeObserver(()=>{
    if(!editId)return;
    autosize($("#dTitle"));
    if(!$("#dNotes").hidden)autosize($("#dNotes"));
  }).observe(dr.querySelector(".dx-paper"));
