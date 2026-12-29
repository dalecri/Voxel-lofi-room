// One directory for Home and the phone. Tool entries navigate to existing UIs;
// external apps are derived from the real portal definitions and private links.
(function(root) {
  const TOOLS=[
    ['notebook','Notebook','📓','Notes, ideas, a whiteboard and letters to future you'],
    ['typewriter','Notes','📝','Lists and notes'],
    ['digest','Daily Brief','🗞','Your morning paper at the door'],
    ['mailbox','Future-self mailbox','✉','Send a note to later'],
    ['groceries','Grocery list','🥬','A little less to remember'],
    ['mood','Mood tracker','☺','A moment to check in'],
    ['ideas','Idea jar','💡','Keep a spark for later'],
    ['tea','Tea timer','🫖','Put the kettle on'],
    ['tally','Pushup tally','＋','One rep at a time'],
    ['habits','Habit Pots','🪴','Little habits that grow'],
    ['savings','Savings jar','🪙','Small steps toward a goal'],
    ['sketch','Pixel maker','▦','Make a little pixel picture'],
    ['french','French flashcard','🇫🇷','Your word for today'],
    ['whiteboard','Whiteboard','▤','Room for a thought'],
    ['breathing','Breathing room','☾','Ten minutes in your room'],
    ['wardrobe','Wardrobe','👕','Dress the little dude'],
    ['merchant','Traveling merchant','🐈','Visit Mallow’s shop'],
    ['letters','Saved letters','✉','Open your drafts'],
    ['scenes','Saved scenes','▧','Keep a room memory'],
    ['photos','Photo album','📷','Your room snapshots'],
    ['camera','Room camera','◎','Take a photo'],
    ['calendar','Calendar','📅','A little memory of your days'],
    ['todo','To-Do','✓','Your list for today'],
    ['moments','Cozy moments','✦','The checklist and the cats’ version'],
    ['rooms','The Lane','⌂','Your house, the shop, mail and notices'],
    ['sound','Lofi radio','♫','Choose what’s playing'],
    ['settings','Settings','⚙','Weather, motion and room settings'],
  ].map(([id,label,icon,description])=>({id,label,icon,description,...(['mailbox','letters'].includes(id)?{iconSrc:'assets/mailbox-access.png'}:{})}));
  // The first ID is the preview when absent. Any matching piece in the room
  // supplies its actual model and variant; an absent asset is grayed in CSS only.
  const FURNITURE={notebook:['typewriter','ideajar','whiteboard'],digest:['morningpaper'],mood:['moodjournal'],tally:['tallycounter'],habits:['habitpot'],calendar:['calendar'],typewriter:['typewriter'],mailbox:['letterbox','mailbox'],groceries:['minifridge'],ideas:['ideajar'],tea:['kettle'],savings:['savingsjar','tipjar'],sketch:['sketchbook'],french:['frenchdesk'],whiteboard:['whiteboard'],wardrobe:['dresser'],merchant:['marketstall'],letters:['filecab'],scenes:['filecab'],photos:['filecab'],sound:['record','jukebox']};
  // What stands on the shelf for each tool: a piece from the catalog, or one drawn just for this.
  const ART={notebook:'editablebook',typewriter:'typewriter',letters:'mailbox',mailbox:'letterbox',ideas:'ideajar',whiteboard:'whiteboard',todo:'streakboard',habits:'habitpot',mood:'moodjournal',calendar:'calendar',tally:'gym-dumbbells',savings:'savingsjar',groceries:'fruitbowl',tea:'kettle',sound:'record',french:'frenchdesk',digest:'morningpaper',sketch:'painting',wardrobe:'companionwardrobe',photos:'galleryframe',scenes:'snowglobe',merchant:'merchantcat'};
  const CAMERA={name:'Camera',kind:'small',group:'cozy',size:[1,1],vars:[[0]],build(m){
    m.box(0,0,2,8,1,6,0x3a2f35).box(0,1,2,8,4,6,0xe9dcc6).box(0,4,2,8,5,6,0x3a2f35).box(1,5,3,3,6,5,0xd9694a).box(5,5,3,7,6,5,0x3a2f35);
    m.box(2,1,6,6,4,7,0x3a2f35).box(3,1,7,5,4,8,0x6f8fa8).box(6,3,6,7,4,7,0xf5c25e);
  }};
  const DRAWN={camera:CAMERA};
  function art(entry,CAT) {
    if(DRAWN[entry.id])return {key:entry.id,def:DRAWN[entry.id]};
    const id=ART[entry.id]||(entry.furnitureId&&CAT[entry.furnitureId]?entry.furnitureId:'arcade');
    return {key:id,id:CAT[id]?id:'books',variant:0};
  }
  // The shelves a new visitor sees. Everything else waits behind "More tools".
  const FEW=['sound','camera','photos','scenes','wardrobe','tea','notebook','todo','sketch','merchant'];
  function furniture(entry,items,CAT) {
    const ids=entry.furnitureId?[entry.furnitureId]:FURNITURE[entry.id] || [];
    const it=items.find(i=>!i.visitor&&ids.includes(i.t));
    const id=it?.t || ids.find(id=>CAT[id]);
    return id?{id,variant:it?.c || 0,present:!!it}:null;
  }
  function destinations(CAT,widgets,custom,portals) {
    return [...TOOLS.map(t=>({...t})),...portals(CAT,widgets,custom).map(p=>({...p,id:'portal:'+p.url,description:p.custom?'Your private link':'Open app'}))];
  }
  const api={TOOLS,FURNITURE,ART,FEW,art,furniture,destinations};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LRLauncher=api;
})(typeof window!=='undefined'?window:globalThis);
