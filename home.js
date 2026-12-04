// Cozy OS Home. Derived device-local data, with navigation delegated to the room's real tools.
(function(root) {
  const SECTIONS=['Tools and apps'];
  const MOTION_KEY='lr.reducedMotion';
  const PHASES={morning:'Morning',day:'Afternoon',evening:'Evening',night:'Night'};
  const day=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const reducedMotion=(store,system=false)=>store.get(MOTION_KEY,null) ?? system;
  function search(query,{CAT={},letters=[],scenes=[],ideas=[],rooms=[],apps=[]}) {
    const q=String(query).trim().toLocaleLowerCase();if(!q)return [];
    return [
      ['Tools',apps.map(a=>({id:a.id,title:a.label}))],
      ['Rooms',rooms.map(r=>({id:r.id,title:r.name}))],
      ['Furniture',Object.entries(CAT).map(([id,c])=>({id,title:c.name}))],
      ['Letters',letters.map(l=>({id:l.id,title:l.title || 'Untitled letter'}))],
      ['Scenes',scenes.map(s=>({id:s.id,title:s.title || 'Untitled scene'}))],
      ['Ideas',ideas.map(i=>({id:i.id,title:i.text}))],
    ].map(([type,items])=>({type,items:items.filter(i=>typeof i.title==='string'&&i.title.toLocaleLowerCase().includes(q))})).filter(g=>g.items.length);
  }
  function coziness({store,room={items:[]},roomId,plantsToday,now=new Date()}) {
    // Score = completed Daily Moments since local Monday + resident cats + plants
    // cared for today. lr.found has no timestamps: never claim dated discoveries.
    const monday=new Date(now);monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
    const start=day(monday),today=day(now),log=store.get('lr.dailyLog',[]);
    const moments=new Set(log.filter(l=>l.date>=start&&l.date<=today).map(l=>l.date)).size;
    const cats=room.items.filter(i=>i.t==='cat'&&!i.visitor).length;
    const entries=store.get('lr.care',{})?.[roomId]?.items || {};
    const plants=plantsToday ?? room.items.filter(i=>['plant','herb'].includes(entries[i.id]?.k)&&entries[i.id]?.wd===today).length;
    const score=moments+cats+plants,mood=score>=5?'The room is humming':score?'The room is settling in':'A quiet beginning';
    return {moments,cats,plants,score,line:`${mood} · ${moments} daily moment${moments===1?'':'s'} this week · ${cats} cat${cats===1?'':'s'} · ${plants} plant${plants===1?'':'s'} cared for today`};
  }
  function snapshot(ctx) {
    const {store,meta={},tools={},merchant=false,now=new Date()}=ctx;
    const daily=ctx.daily || {D:store.get('lr.daily',{done:false}),name:'Daily moment',hint:'Find a cozy moment in your room.'};
    const tea=tools.tea,brewing=tea?.status==='brewing'&&tea.endAt>now.getTime(),ready=tea?.status==='ready'||tea?.status==='brewing'&&!brewing;
    const seconds=brewing?Math.ceil((tea.endAt-now.getTime())/1000):0;
    const teaLine=brewing?`Tea brewing · ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')} left`:ready?'Tea is ready':'The kettle is quiet';
    const unread=(tools.mail || []).filter(l=>!l.read&&(l.status==='arrived'||l.status==='sealed'&&l.deliverOn<=day(now))).length;
    const notifications=[];
    if(ready)notifications.push({id:'tea',title:'Your tea is ready',sub:'A little pause is waiting.',target:'tea'});
    if(!daily.D.done)notifications.push({id:'daily',title:'A daily moment is waiting',sub:daily.name,target:'daily'});
    if(merchant)notifications.push({id:'merchant',title:'Mallow is visiting',sub:'Three little treasures in his satchel.',target:'merchant'});
    if(unread)notifications.push({id:'mail',title:unread===1?'A letter has arrived':`${unread} letters have arrived`,sub:'A note from your past self.',target:'mailbox'});
    return {sections:SECTIONS,today:{date:now.toLocaleDateString(undefined,{weekday:'long',year:'numeric',month:'long',day:'numeric'}),phase:PHASES[meta.phase] || 'Afternoon',clock:meta.realtime?'following the clock':'your chosen daypart',weather:({clear:'Clear',rain:'Rain',storm:'Storm',snow:'Snow'})[meta.weather] || 'Clear',daily,streak:store.get('lr.dailyStreak',{n:0}).n || 0,waiting:[teaLine,merchant?'Traveling merchant · visiting your room':'Traveling merchant · out wandering',unread?`${unread} future-self letter${unread===1?'':'s'} arrived`:'No letters waiting']},notifications,coziness:coziness({...ctx,now})};
  }
  // Control Centre tool order: Default keeps the curated order; A-Z / Z-A sort by label.
  const SORTS=[['default','Default'],['az','A–Z'],['za','Z–A']];
  const SORT_KEY='lr.homeSort';
  function sortApps(rows,mode){
    if(mode!=='az'&&mode!=='za')return rows.slice();
    const sorted=rows.slice().sort((a,b)=>String(a.label).localeCompare(String(b.label),undefined,{sensitivity:'base'}));
    return mode==='za'?sorted.reverse():sorted;
  }
  // Home's Tools tab: a handful of named shelves instead of one long list. Anything not
  // listed here (custom links, apps from furniture) lands on the last shelf, Apps.
  const GROUPS=[
    ['Write',['notebook','typewriter','mailbox','ideas','whiteboard','letters']],
    ['Track',['todo','habits','mood','calendar','tally','savings','groceries']],
    ['Unwind',['tea','breathing','sound','french','digest']],
    ['Make',['sketch','wardrobe','camera','photos','scenes']],
  ];
  // Everything else (the merchant, room hopping, your own links and games) shares one last
  // shelf, More, so no shelf is left holding a single tile.
  const MORE_FIRST=['rooms','merchant','moments'];
  function groupApps(rows){
    const by=new Map(rows.map(p=>[p.id,p])),used=new Set(),out=[];
    for(const [name,ids] of GROUPS){const list=ids.map(id=>by.get(id)).filter(Boolean);list.forEach(p=>used.add(p.id));if(list.length)out.push([name,list]);}
    const first=MORE_FIRST.map(id=>by.get(id)).filter(Boolean);first.forEach(p=>used.add(p.id));
    out.push(['More',[...first,...rows.filter(p=>!used.has(p.id))]]);
    return out;
  }
  // Every tool tile shows a colour emoji; these few used plain line glyphs.
  const ICON_FIX={todo:'✅',mood:'😊',sound:'📻',tally:'💪',sketch:'🎨',camera:'🎥',scenes:'🖼️'};
  // Short tile names where the full one won't fit on a phone (the full name stays for screen readers).
  const SHORT_NAME={french:'French',merchant:'Merchant'};
  const tileIcon=p=>ICON_FIX[p.id]||(p.custom&&p.icon==='☆'?'🔗':p.icon);
  let searchId=0;
  function createSearch({sources,navigate,toggleHost}) {
    const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
    const host=el('section','space-search');host.setAttribute('aria-label','Universal search');
    const input=el('input','home-search');input.type='search';input.placeholder='Search your space…';input.setAttribute('aria-label','Search tools, rooms, furniture and notes');
    const toggle=el('button','space-search-toggle');toggle.type='button';toggle.setAttribute('aria-label','Search your space');toggle.setAttribute('aria-expanded','false');input.id='space-search-'+(++searchId);toggle.setAttribute('aria-controls',input.id);
    toggle.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>';
    const results=el('div','home-results');results.setAttribute('aria-live','polite');if(toggleHost){host.classList.add('has-external-toggle');toggleHost.prepend(toggle);host.append(input,results);}else host.append(toggle,input,results);
    let expanded=false;input.hidden=true;results.hidden=true;
    function collapse(){expanded=false;host.classList.remove('is-expanded');toggle.setAttribute('aria-expanded','false');input.value='';input.hidden=true;results.hidden=true;results.replaceChildren();input.dispatchEvent(new Event('input',{bubbles:true}));toggle.focus({preventScroll:true});}
    toggle.onclick=()=>{if(expanded){if(!input.value.trim())collapse();else input.focus();return;}expanded=true;host.classList.add('is-expanded');toggle.setAttribute('aria-expanded','true');input.hidden=false;results.hidden=false;searchResults();input.focus();};
    host.addEventListener('search-collapse',collapse);
    host.addEventListener('keydown',e=>{if(e.key==='Escape'&&expanded){e.preventDefault();e.stopPropagation();collapse();}});
    function searchResults(){results.replaceChildren();if(!expanded)return;const source=sources();const groups=search(input.value,source);
      if(!input.value.trim()||!groups.length){results.appendChild(el('p','muted',input.value.trim()?'No matches yet. Try another word.':'Tools, rooms, furniture, letters and ideas.'));return;}
      for(const group of groups){const section=el('section','home-result-group');section.appendChild(el('h3','',group.type));for(const item of group.items.slice(0,30)){const b=el('button','home-row',item.title);b.type='button';b.onclick=()=>navigate(group.type,item);section.appendChild(b);}if(group.items.length>30)section.appendChild(el('p','muted small','Keep typing to narrow these results.'));results.appendChild(section);}
    }
    input.oninput=searchResults;
    searchResults();return host;
  }
  function createView({sheet,dismiss,apps=()=>[],preview=()=>null,previewKey=()=>'',actions,beforeOpen=()=>{},onClose=()=>{}}) {
    const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
    const view=el('section','home-view');view.id='homeView';view.setAttribute('aria-label','Control Centre apps');
    let sortMode='default';try{const saved=root.localStorage?.getItem(SORT_KEY);if(SORTS.some(([id])=>id===saved))sortMode=saved;}catch(e){}
    const sortWrap=el('div','home-sort-wrap'),sortButton=el('button','chipbtn sheet-icon home-sort'),sortMenu=el('div','home-sort-menu');
    sortButton.type='button';sortButton.title='Sort tools';sortButton.setAttribute('aria-label','Sort tools');sortButton.setAttribute('aria-haspopup','menu');sortButton.setAttribute('aria-expanded','false');
    sortButton.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>';
    sortMenu.setAttribute('role','menu');sortMenu.setAttribute('aria-label','Sort tools');sortMenu.hidden=true;sortMenu.id='home-sort-menu';sortButton.setAttribute('aria-controls',sortMenu.id);
    const sortItems=SORTS.map(([id,label])=>{const item=el('button','home-sort-item',label);item.type='button';item.dataset.sort=id;item.setAttribute('role','menuitemradio');item.onclick=()=>{setSort(id);closeSort(true);};sortMenu.appendChild(item);return item;});
    function paintSort(){sortItems.forEach(i=>i.setAttribute('aria-checked',String(i.dataset.sort===sortMode)));sortButton.classList.toggle('is-sorted',sortMode!=='default');}
    function setSort(id){sortMode=id;try{root.localStorage?.setItem(SORT_KEY,id);}catch(e){}paintSort();launchApps();}
    function openSort(){sortMenu.hidden=false;sortButton.setAttribute('aria-expanded','true');(sortItems.find(i=>i.dataset.sort===sortMode)||sortItems[0]).focus({preventScroll:true});document.addEventListener('pointerdown',outsideSort,true);}
    function closeSort(focus){if(sortMenu.hidden)return;sortMenu.hidden=true;sortButton.setAttribute('aria-expanded','false');document.removeEventListener('pointerdown',outsideSort,true);if(focus)sortButton.focus({preventScroll:true});}
    function outsideSort(e){if(!sortWrap.contains(e.target))closeSort(false);}
    sortButton.onclick=()=>sortMenu.hidden?openSort():closeSort(true);
    sortMenu.addEventListener('keydown',e=>{const i=sortItems.indexOf(document.activeElement);
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeSort(true);}
      else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sortItems[(i+(e.key==='ArrowDown'?1:sortItems.length-1))%sortItems.length].focus();}
      else if(e.key==='Tab')closeSort(false);});
    sortWrap.append(sortButton,sortMenu);paintSort();
    const main=el('div','home-content');view.appendChild(main);const sections={};
    SECTIONS.forEach(name=>{const section=el('section','home-section');section.setAttribute('aria-label',name);main.appendChild(section);sections[name]=section;});
    const appSearch=el('input','home-search');appSearch.type='search';appSearch.placeholder='Find a tool or app';appSearch.setAttribute('aria-label','Find a tool or app');
    const appGrid=el('div','home-apps'),appEmpty=el('p','muted'),controls=el('div','home-app-controls');sections['Tools and apps'].append(controls,appGrid,appEmpty);
    let lastPreviewKey='';
    function updatePreviews(){const key=previewKey();if(key===lastPreviewKey)return;lastPreviewKey=key;const entries=new Map(apps().map(p=>[p.id,p]));for(const b of appGrid.querySelectorAll('[data-app]')){const p=entries.get(b.dataset.app),asset=p&&preview(p);let img=b.querySelector('.home-furniture');if(!asset){img?.remove();b.querySelector('.home-asset-hint')?.remove();continue;}if(!img){img=el('img','home-furniture');img.alt='';img.setAttribute('aria-hidden','true');b.appendChild(img);}if(img.getAttribute('src')!==asset.src)img.src=asset.src;img.classList.toggle('absent',!asset.present);img.dataset.furniture=asset.id;const hint=b.querySelector('.home-asset-hint') || el('small','home-asset-hint muted');hint.textContent=asset.present?'In your room':'Not placed in this room';b.appendChild(hint);}}
    function launchApps(){appGrid.replaceChildren();const q=appSearch.value.trim().toLocaleLowerCase(),rows=sortApps(apps().filter(p=>(q||!p.inNotebook)&&(p.label+' '+(p.description || '')).toLocaleLowerCase().includes(q)),sortMode);appEmpty.textContent=rows.length?'':'No matching apps. Try another word.';
      // Browsing in the default order shows small grouped tiles; searching or sorting shows one flat grid.
      const grouped=!q&&sortMode==='default',groups=grouped?groupApps(rows):[['',rows]];appGrid.classList.toggle('is-grouped',grouped);
      let grid=appGrid;
      for(const [name,list] of groups){
        if(grouped){const sec=el('section','home-group');sec.setAttribute('aria-label',name);sec.appendChild(el('h3','home-group-title',name));grid=el('div','home-apps home-group-grid');sec.appendChild(grid);appGrid.appendChild(sec);}
        for(const p of list){const b=el('button','home-app'),icon=el('span','home-app-icon',tileIcon(p)),copy=el('span');b.type='button';b.dataset.app=p.id;icon.setAttribute('aria-hidden','true');if(p.iconSrc){const art=el('img','mail-access-icon');art.src=p.iconSrc;art.alt='';icon.replaceChildren(art);}copy.append(el('b','',SHORT_NAME[p.id]||p.label),el('small','muted',p.description));if(SHORT_NAME[p.id])b.setAttribute('aria-label',p.label);b.append(icon,copy);if(p.description)b.title=p.description;b.onclick=()=>{if(p.url&&!p.inApp){actions.launch(p);return;}depart(()=>actions.launch(p),p.id);};grid.appendChild(b);}
      }
      const add=el('button','home-app home-app-add');add.type='button';add.setAttribute('aria-label','Add your own');const addIcon=el('span','home-app-icon','＋'),addCopy=el('span');addIcon.setAttribute('aria-hidden','true');addCopy.appendChild(el('b','','Add'));add.append(addIcon,addCopy);add.onclick=()=>depart(()=>actions.addPortal(),'add');grid.appendChild(add);lastPreviewKey=null;updatePreviews();
    }
    appSearch.oninput=launchApps;
    let active=false,next=0;
    function refresh(){if(active)updatePreviews();}
    function depart(run,focus){const restore={query:appSearch.value,top:view.closest('#sheetBody')?.scrollTop || 0,focus};closeView(false);if(actions.depart)actions.depart(run,()=>open({restore}));else run();}
    function open({restore}={}){
      if(active)return;
      beforeOpen();appSearch.value=restore?.query || '';launchApps();
      // codeSheet calls home.close(false). Mark active only after it has built
      // this sheet, so opening ourselves cannot recursively dismiss ourselves.
      sheet('Control Centre','',h=>{h('div','home-sheet-content').appendChild(view);const body=view.closest('#sheetBody'),close=body?.querySelector(':scope > .sheet-close');if(close){const tools=el('div','home-sheet-actions'),titles=el('div','home-sheet-title'),title=body.querySelector(':scope > h2'),sub=body.querySelector(':scope > p.muted');if(title)titles.appendChild(title);if(sub)titles.appendChild(sub);tools.append(titles,close);body.insertBefore(tools,body.querySelector(':scope > .home-sheet-content'));controls.appendChild(sortWrap);}});
      active=true;
      const body=view.closest('#sheetBody');if(body)body.scrollTop=restore?.top || 0;
      const target=restore?(restore.focus==='add'?appGrid.lastElementChild:[...appGrid.querySelectorAll('[data-app]')].find(b=>b.dataset.app===restore.focus)):null;
      (target || body?.querySelector('.sheet-close'))?.focus({preventScroll:true});
    }
    function closeView(focus=true){
      if(!active)return;active=false;closeSort(false);
      if(view.contains(document.activeElement))document.activeElement.blur();
      // Slide the sheet away with its content still in it; take the view out once it's gone.
      dismiss();setTimeout(()=>{if(!active)view.remove();},400);if(focus)onClose();
    }
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
    return {open,close:closeView,refresh,view,get active(){return active;},tick(time){if(!active||time<next)return;next=time+1000;refresh();updatePreviews();}};
  }
  const api={SECTIONS,GROUPS,groupApps,SORTS,SORT_KEY,sortApps,MOTION_KEY,PHASES,day,reducedMotion,search,coziness,snapshot,createSearch,createView};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LRHome=api;
})(typeof window!=='undefined'?window:globalThis);
