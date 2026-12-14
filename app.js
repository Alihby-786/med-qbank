
(async function(){
document.getElementById('app').innerHTML='<div class="bar top"><div class="brand">Med QBank<small>Loading questions…</small></div></div>';
await Promise.all(QB.lects.map(L=>[L.file,L.v]).concat([['data/AKT.js',QB.aktV||4]]).concat((QB.aktMods||[]).map(m=>[m.file,m.v])).concat([['data/AKTV.js',QB.aktV||Date.now()]]).concat([['data/AKTS.js',QB.aktV||Date.now()]]).concat(location.protocol==='file:'&&!window.QB_SHARED?[['progress_import.js',Date.now()]]:[]).map(([f,v])=>new Promise(r=>{const s=document.createElement('script');s.src=(window.QB_BASE||'')+f+'?v='+v;s.charset='utf-8';s.onload=s.onerror=r;document.head.appendChild(s)})));
QB.lects.forEach(L=>{if(L.pics){const s=document.createElement('script');s.src=(window.QB_BASE||'')+L.pics+'?v='+L.v;document.head.appendChild(s)}});   // question images load in the background
const LECT={}, ORDER=QB.lects.map(L=>L.k); QB.lects.forEach(L=>LECT[L.k]=L);
// Modules (Dec 2026): lectures carry L.mod (FHD, then the next module...). With more than one module the lecture list is grouped, newest module first.
const modOf=l=>(LECT[l]&&LECT[l].mod)||'FHD';
// Ali, 12 Dec 2026: HLB is his only for now. Shared copies keep its data (so anyone's old tests still open) but never show it.
const PRIV=window.QB_SHARED?['HLB']:[], pubL=l=>!PRIV.includes(modOf(l));
const FULL_ORDER=ORDER.filter(pubL); ORDER.splice(0,ORDER.length,...FULL_ORDER);
const MODS=[...new Set(FULL_ORDER.map(modOf))];
const MODINFO={FHD:{name:'FHD',sub:'First module · AKT 1–11',year:'2026-27',st:'Finished'},HLB:{name:'Heart, Lungs and Blood',year:'2026-27',st:'Current module'}};
const mName=m=>(MODINFO[m]||{}).name||m;
function llistHTML(row){
  const MS=[...new Set(ORDER.map(modOf))];   // a module dashboard shows one module, so no group headings there
  if(MS.length<2)return ORDER.map(row);   // caller joins
  return MS.slice().reverse().map(m=>{const ls=ORDER.filter(l=>modOf(l)===m);
    return `<div class="mhead"><b>${esc(m)}</b><span class="lmeta">${ls.length} lectures</span><div class="spacer"></div><button class="linkb" data-act="mall" data-m="${esc(m)}">Select module</button><button class="linkb" data-act="monly" data-m="${esc(m)}">Only this module</button></div>`+ls.map(row).join('')});
}
const ALL=QB.list.filter(q=>LECT[q.l]&&!q.ret&&pubL(q.l)), ALL_FULL=ALL.slice(), BY={}; QB.list.forEach(q=>{if(LECT[q.l])BY[q.id]=q});   // retired questions: kept so old tests still open, never offered again
const AKT=QB.akt; AKT.meta=AKT.exams.map((x,i)=>({mod:'FHD',no:i+1}));   // FHD = AKT 1-11
(QB.aktM||[]).forEach(([c,d])=>{d.exams.forEach(x=>{AKT.exams[x.n-1]=x.ids;AKT.meta[x.n-1]={mod:c,no:x.no}});AKT.qs.push(...d.qs)});   // later modules: data/AKT_<CODE>.js, global exam numbers from modules.json
const aktName=n=>{const m=AKT.meta[n-1];return !m||m.mod==='FHD'?`AKT ${n}`:`${m.mod} AKT ${m.no}`};
AKT.qs.forEach(q=>{BY[q.id]=q;q.sec=(QB.as||{})[q.id]});   // mock AKT items: kept out of ALL so they stay unseen in normal tests
// Home page + one dashboard per module (Ali, 12 Dec 2026). MOD = the module whose dashboard is open (null = home page).
// ORDER and ALL are narrowed IN PLACE to that module, so every dashboard feature works unchanged; saved progress is shared and untouched.
let MOD=null;
function setMod(m){if(m!==MOD)try{Object.assign(SQ,{l:'',t:'',ft:''})}catch(e){}MOD=m;try{m?sessionStorage.setItem('qb-mod',m):sessionStorage.removeItem('qb-mod')}catch(e){}
  ORDER.splice(0,ORDER.length,...FULL_ORDER.filter(l=>!m||modOf(l)===m));ALL.splice(0,ALL.length,...ALL_FULL.filter(q=>!m||modOf(q.l)===m))}
{let m=null;try{m=sessionStorage.getItem('qb-mod')}catch(e){}setMod(MODS.length<2?MODS[0]:(MODS.includes(m)?m:null))}   // a reload in the same window keeps the open dashboard
const bMod=b=>{const x=b&&b.qs&&b.qs.find(x=>BY[x.id]);return x?modOf(BY[x.id].l):'FHD'};   // a test belongs to its questions' module

// ---- AKT teaching feedback helpers ----
const mdb=t=>String(t||'').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
function ebul(q){
  if(q.eb&&q.eb.length) return `<ul class="eb">${q.eb.map(b=>`<li>${mdb(b)}</li>`).join('')}</ul>`;
  const ss=String(q.e).match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g)||[q.e];
  return `<ul class="eb">${ss.map(x=>x.trim()).filter(Boolean).map(x=>`<li>${x}</li>`).join('')}</ul>`;
}
function dnode(n,hl,tr){n=typeof n==='string'?{t:n}:n;const c=(hl||[]).includes(n.t)?' hl':(tr||[]).includes(n.t)?' tr':'';
  return `<div class="nd${c}"><b>${mdb(n.t)}</b>${n.n?`<small>${mdb(n.n)}</small>`:''}</div>`}
function dia(d){
  if(!d||!d.type) return '';
  const hl=d.hl||[];let tr=d.trap||[],body='';
  if(d.type==='flow'||d.type==='layers'){const st=(d.steps||d.items||[]).map(s=>typeof s==='string'?{t:s}:s);let k=st.length;while(k>1&&tr.includes(st[k-1].t))k--;
    const ok=st.slice(0,k),bad=st.slice(k);tr=tr.filter(t=>bad.some(b=>b.t===t));
    body=(d.type==='flow'?`<div class="flow">${ok.map(s=>dnode(s,hl,tr)).join('<span class="ar">→</span>')}</div>`:`<div class="lay">${ok.map(s=>dnode(s,hl,tr)).join('')}</div>`)+(bad.length?`<div class="notthis"><span>Not this:</span>${bad.map(s=>dnode(s,hl,tr)).join('')}</div>`:'');}
  else if(d.type==='tree') body=`<div class="tree">${dnode(d.root,hl,tr)}<div class="kids">${(d.kids||[]).map(k=>`<div class="br"><span class="dn">↓</span>${dnode(k,hl,tr)}${k.kids&&k.kids.length?`<div class="sub">${k.kids.map(z=>dnode(z,hl,tr)).join('')}</div>`:''}</div>`).join('')}</div></div>`;
  else if(d.type==='compare') body=`<table class="cmp"><tr><th></th>${(d.cols||[]).map((c,i)=>`<th class="${i===d.hc?'hc':''}">${mdb(c)}</th>`).join('')}</tr>${(d.rows||[]).map(r=>`<tr>${r.map((c,i)=>`<td class="${i-1===d.hc?'hc':''}">${mdb(c)}</td>`).join('')}</tr>`).join('')}</table>`;
  return `<div class="dia"><h4>Diagram</h4>${d.title?`<div class="dt">${mdb(d.title)}</div>`:''}${body}${d.cap?`<div class="cap">${mdb(d.cap)}</div>`:''}</div>`;
}
const anl=q=>q.an?`<div class="anl"><h4>Think of it like this</h4>${mdb(q.an)}</div>`:'';

// ---- owner vs shared copy: Ali's copies show his RemNote links; anyone else gets copy-able flashcards ----
(function(){if(document.querySelector('.wm'))return;const w=document.createElement('a');w.className='wm';w.href='https://www.instagram.com/alihby_786/';w.target='_blank';w.rel='noopener';w.textContent='Ali · @alihby_786';document.body.appendChild(w)})();
(function(){   // bottom bar: show only when the mouse rests at the bottom edge (not when passing through), hide gently
  let showT=null,hideT=null;const B=document.body,on=()=>B.classList.contains('bshow');
  const show=()=>{clearTimeout(hideT);hideT=null;if(on()||showT)return;showT=setTimeout(()=>{showT=null;B.classList.add('bshow')},160)};
  const hide=d=>{clearTimeout(showT);showT=null;if(!on()||hideT)return;hideT=setTimeout(()=>{hideT=null;B.classList.remove('bshow')},d)};
  document.addEventListener('mousemove',e=>{const bar=document.querySelector('.bar.bottom');if(!bar||!B.classList.contains('bauto'))return;
    const gap=innerHeight-e.clientY,top=bar.getBoundingClientRect().top;
    if(on()){if(e.clientY>=innerHeight-bar.offsetHeight-24){clearTimeout(hideT);hideT=null}else hide(650)}
    else if(gap<=4){clearTimeout(showT);showT=null;B.classList.add('bshow')}      // pushed right to the edge: show now
    else if(gap<=28)show();                                                         // resting near the edge: show after a moment
    else{clearTimeout(showT);showT=null}});
  document.addEventListener('mouseleave',()=>hide(650));})();
/* ---- live updates (shared copies): while open, check every 5 minutes (and when the window comes back) whether a
   newer version is published. If so, apply it ONLY on the dashboard (never during a question, test or review),
   after saving. Progress lives on the device, so nothing is lost. Old Mac apps (from before 30 Nov 2026) would put
   back their launch-time progress on a reload, so there it only asks the person to quit and reopen. ---- */
(function(){
  if(!window.QB_SHARED||!window.QB_UPDATE)return;
  const RUN=(window.QB_BASE&&window.QB_BASE===window.QB_UPDATE)?(window.QB_REMOTE_VER||0):(window.QB_LOCAL_VER||0);
  const macApp=!!(window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.save);
  let oldMac=false;try{oldMac=macApp&&sessionStorage.getItem('qb-restored')!=='1'}catch(e){}
  let ready=0,last=0,told=false;
  const safe=()=>view==='home'&&!document.querySelector('.modal,.scrim,.auth')&&!(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName));
  function apply(){
    if(!ready||!safe())return;
    if(oldMac){if(!told){told=true;const d=document.createElement('div');d.className='updnote';d.textContent='A new version of Med QBank is ready. Quit the app (⌘Q) and open it again to get it. Your progress is kept.';document.body.appendChild(d);setTimeout(()=>d.remove(),15000)}return}
    try{if(sessionStorage.getItem('qb-upd')===String(ready))return;sessionStorage.setItem('qb-upd',String(ready))}catch(e){return}   // at most one try per version
    save();try{sessionStorage.removeItem('qb-local')}catch(e){}
    location.reload();
  }
  function check(){
    const now=Date.now();if(now-last<60000)return apply();last=now;
    fetch(window.QB_UPDATE+'version.js?t='+now,{cache:'no-store'}).then(r=>r.ok?r.text():'').then(t=>{
      const v=+((t.match(/QB_REMOTE_VER=(\d+)/)||[])[1]||0);if(v>RUN)ready=v;apply()}).catch(()=>{});
  }
  setInterval(check,5*60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
  window.addEventListener('focus',check);
  document.addEventListener('click',()=>{if(ready)setTimeout(apply,400)},true);   // e.g. coming back to the dashboard
})();
const AR=new Set([7027,16049,34067,40039,41052,47011]);
/* ---- sign-in (shared copies only): a username + password per person, kept by Google Firebase.
   PROGRESS IS NEVER TOUCHED: answers stay in this device's storage (neuro-qbank-v1); signing in only adds a
   separate 'qb-auth' marker, so everything carries on exactly where it was. Passwords go straight to Google
   (nobody, Ali included, can see them). Behind the scenes a username is turned into a private login name
   (<username>@users.medqbank.app, never shown, never emailed). users/<uid> in Firestore keeps the username and
   sign-up / last sign-in time so Ali's "Users" button can list who has signed up. ---- */
const FB={key:'AIzaSyA8QCm36lz6hM-T_uT8yYA835MhuNF06eM',project:'med-qbank'};   // web key: public by design
const FBON=true;
const fbApi=(m,b)=>fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${m}?key=${FB.key}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.json());
const fbLogin=u=>u.toLowerCase().replace(/\s+/g,'.')+'@users.medqbank.app';
/* AKT scores for Ali (6 Dec 2026): each copy sends ONLY its own AKT results (latest finished attempt per AKT:
   %, correct, total, date, attempts) to users/<uid>.akt, which Ali's Users dashboard reads. Students are told:
   on the sign-in screen and once in a notice before anything is sent. Nothing else from their progress is sent. */
function aktSum(){try{if(typeof S==='undefined'||!S||!S.blocks)return null;const o={};
  S.blocks.filter(b=>b.akt&&b.done).forEach(b=>{const n=b.qs.length,c=scoreOf(b),k=String(b.akt),e=o[k];
    if(!e||b.created>e.at)o[k]={p:Math.round(c/n*1000)/10,c,n,at:b.created,a:(e?e.a:0)+1};else e.a++});return o}catch(e){return null}}
function aktShare(tok,uid){
  if(localStorage.getItem('qb-akt-notice')!=='1'){
    if(document.querySelector('.aktnote'))return;
    const s=document.createElement('div');s.className='scrim aktnote';
    s.innerHTML='<div class="modal" role="dialog" aria-modal="true"><header>AKT scores</header><div class="mb"><p style="margin:0">Your app can see your AKT scores. That includes the Med QBank admin, who can see your mark for each AKT and when you took it, but not your other answers, notes or flags.</p></div><div class="mf"><button class="btn pri" data-x>OK</button></div></div>';
    document.body.appendChild(s);s.querySelector('[data-x]').onclick=()=>{localStorage.setItem('qb-akt-notice','1');s.remove()};return}
  const a=aktSum();if(!a)return;const j=JSON.stringify(a);if(localStorage.getItem('qb-akt-sent')===uid+'|'+j)return;
  fbSave(tok,uid,{akt:j}).then(r=>{if(r&&r.ok)localStorage.setItem('qb-akt-sent',uid+'|'+j)});
}
function fbSave(tok,uid,fields){   // write ONLY these fields of users/<uid> (so "signed up" is never overwritten)
  const v=x=>x instanceof Date?{timestampValue:x.toISOString()}:{stringValue:String(x)};
  const f={},q=Object.keys(fields).map(k=>{f[k]=v(fields[k]);return 'updateMask.fieldPaths='+k}).join('&');
  return fetch(`https://firestore.googleapis.com/v1/projects/${FB.project}/databases/(default)/documents/users/${uid}?${q}`,{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({fields:f})}).catch(()=>{});
}
const fbTok=rt=>fetch('https://securetoken.googleapis.com/v1/token?key='+FB.key,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(rt)}).then(r=>r.json());
const fbDoc=(tok,path,opt)=>fetch(`https://firestore.googleapis.com/v1/projects/${FB.project}/databases/(default)/documents/${path}`,Object.assign({headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok}},opt||{})).then(r=>r.json());
/* ---- Progress follows the ACCOUNT, not the laptop (Ali, 5 Dec 2026). Before, answers lived only in this device's
   storage, so signing in on a friend's laptop still showed the friend's progress. Now:
   - each account's progress is also kept online in Firestore progress/<uid> (only that account can read or write it),
     and is uploaded once a minute while the app is open;
   - qb-prog-owner says whose progress is on this device. Signing in as someone else first keeps the previous
     person's answers on this device (qb-prog-<their uid>) and then loads yours; signing back in brings theirs back;
   - device and online copies are MERGED (every answer, test, flag and note from both), never one written over
     the other. Nothing is ever deleted; if the online copy can't be reached, this device's answers are left alone. ---- */
const PS=(function(){
  const PK='neuro-qbank-v1',OWN='qb-prog-owner',UNK='qb-prog-unknown',LS=localStorage;
  const get=k=>{try{return JSON.parse(LS.getItem(k)||'null')}catch(e){return null}};
  const valid=s=>!!(s&&typeof s==='object'&&s.hist&&typeof s.hist==='object'&&Array.isArray(s.blocks));
  const size=s=>valid(s)?Object.values(s.hist).reduce((n,a)=>n+(Array.isArray(a)?a.length:0),0)+s.blocks.length+Object.keys(s.flags||{}).length+Object.keys(s.ex||{}).length+Object.keys(s.notes||{}).length:0;
  const sig=s=>valid(s)?size(s)+'|'+s.blocks.map(b=>b.no+(b.done?'d':'')+(b.qs||[]).filter(x=>x.sel!=null||x.sub).length).join(','):'-';
  function merge(a,b){
    if(!valid(a))return valid(b)?b:null; if(!valid(b))return a;
    const nw=(a.ts||0)>=(b.ts||0)?a:b,od=nw===a?b:a,o=JSON.parse(JSON.stringify(nw));
    for(const q in od.hist){const m=new Map();(o.hist[q]||[]).concat(od.hist[q]||[]).forEach(x=>{if(!x)return;const k=(x.ts||0)+'|'+(x.b||0)+'|'+(x.t||0);if(!m.has(k))m.set(k,x)});
      o.hist[q]=[...m.values()].sort((x,y)=>(x.ts||0)-(y.ts||0))}
    o.flags=Object.assign({},od.flags||{},o.flags||{});o.ex=Object.assign({},od.ex||{},o.ex||{});o.notes=Object.assign({},od.notes||{},o.notes||{});
    const key=b=>b.created+'|'+(b.akt||0),idx=new Map();o.blocks.forEach((b,i)=>idx.set(key(b),i));
    const done=b=>(b.done?1e6:0)+(b.qs||[]).filter(x=>x.sel!=null||x.sub).length;
    let seq=Math.max(o.seq||0,od.seq||0,...o.blocks.map(b=>+b.no||0),...od.blocks.map(b=>+b.no||0));
    const nos=new Set(o.blocks.map(b=>b.no));
    od.blocks.forEach(b=>{const i=idx.get(key(b));
      if(i==null){const c=JSON.parse(JSON.stringify(b));if(nos.has(c.no))c.no=++seq;nos.add(c.no);o.blocks.push(c)}
      else if(done(b)>done(o.blocks[i]))o.blocks[i]=Object.assign(JSON.parse(JSON.stringify(b)),{no:o.blocks[i].no})});
    o.blocks.sort((x,y)=>(x.created||0)-(y.created||0));o.seq=seq;o.ts=Math.max(a.ts||0,b.ts||0);return dropJunk(o)}
  const url=uid=>`https://firestore.googleapis.com/v1/projects/${FB.project}/databases/(default)/documents/progress/${uid}`;
  async function pack(s){const j=JSON.stringify(s);
    if(window.CompressionStream){try{const u=new Uint8Array(await new Response(new Blob([j]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
      let t='';for(let i=0;i<u.length;i+=32768)t+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return {enc:'gz',data:btoa(t)}}catch(e){}}
    return {enc:'json',data:j}}
  async function unpack(enc,data){if(enc==='gz'){const b=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
      return JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text())}
    return JSON.parse(data)}
  async function pull(tok,uid){   // undefined = no online copy yet; throws when it can't be read (offline etc.)
    const r=await fetch(url(uid),{headers:{Authorization:'Bearer '+tok}});
    if(r.status===404)return undefined; if(!r.ok)throw new Error('pull '+r.status);
    const f=(await r.json()).fields||{};if(!f.data)return undefined;
    const s=await unpack(f.enc&&f.enc.stringValue,f.data.stringValue);if(!valid(s))throw new Error('bad online copy');return s}
  let last='';
  async function push(tok,uid,s){s=s||get(PK);if(!valid(s))return false;const g=uid+sig(s)+(s.ts||0);if(g===last)return true;
    const p=await pack(s),body={fields:{enc:{stringValue:p.enc},data:{stringValue:p.data},ts:{integerValue:String(s.ts||0)},n:{integerValue:String(size(s))},at:{timestampValue:new Date().toISOString()}}};
    const r=await fetch(url(uid),{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify(body)});
    if(r.ok)last=g;return r.ok}
  function put(s){window.QB_HOLD=true;const j=JSON.stringify(s);LS.setItem(PK,j);try{sessionStorage.setItem(PK+'-live',j)}catch(e){}}
  const blank=()=>({hist:{},flags:{},ex:{},notes:{},blocks:[],seq:0,prefs:{mode:'tutor',pool:'unused',n:20},ts:Date.now()});
  /* uid has just signed in (prev = who was signed in on this device before). Returns true when the page must reload. */
  async function adopt(tok,uid,prev){
    const cur=get(PK);let owner=LS.getItem(OWN);
    let cloud;try{cloud=await pull(tok,uid)}catch(e){if(owner&&owner!==uid)return 'offline';cloud=null}
    if(!owner){   // first sign-in since this update: whose answers are these?
      if(cloud===undefined||!size(cur)||(prev&&prev===uid&&cloud===null))owner=uid;            // nobody else has claimed them: yours
      else if(cloud===null)return false;                                                        // can't check online: leave everything
      else{if(size(cur))LS.setItem(UNK,JSON.stringify(cur));owner='?'}                          // you already have online progress: keep these aside
    }
    if(owner===uid){LS.setItem(OWN,uid);if(cloud===null)return false;
      const m=merge(cur,cloud);if(!m){await push(tok,uid,blank());return false}
      await push(tok,uid,m).catch(()=>{});if(sig(m)!==sig(cur)){put(m);return true}return false}
    if(size(cur))LS.setItem(owner==='?'?UNK:'qb-prog-'+owner,JSON.stringify(cur));             // the previous person's answers stay on this device
    let m=merge(get('qb-prog-'+uid),cloud||undefined);
    if(!m&&get(UNK)){m=get(UNK);LS.removeItem(UNK)}                                            // answers from before the update, never claimed: yours
    m=m||blank();put(m);LS.setItem(OWN,uid);await push(tok,uid,m).catch(()=>{});return true}
  return {adopt,push,pull,merge,sig,size,get,PK};
})();
/* Ali's own copy (owner) never ran the "still here" ping, so his account looked stuck on the old version (4 Dec 2026).
   Once he has signed in to Users (qb-admin), his copy reports lastSeen for his account once a minute while on screen. */
(function(){
  if(window.QB_SHARED||!FBON)return;
  let tok=null,exp=0;
  async function tick(){let a=null;try{a=JSON.parse(localStorage.getItem('qb-admin')||'null')}catch(e){}
    if(!a||!a.rt||!a.uid||document.hidden)return;
    try{if(!tok||Date.now()>exp){const t=await fbTok(a.rt);if(!t.id_token)return;tok=t.id_token;exp=Date.now()+(+t.expires_in||3600)*1000-120000}
      fbSave(tok,a.uid,{lastSeen:new Date()})
      /* Ali's progress also goes online (progress/<his uid>) so he can sign in on any laptop and carry on. First pull and
         MERGE whatever he answered elsewhere (never overwrite), then upload once a minute. */
      if(!synced){const cur=PS.get(PS.PK),cloud=await PS.pull(tok,a.uid);const m=PS.merge(cur,cloud);
        if(m){await PS.push(tok,a.uid,m);localStorage.setItem('qb-prog-owner',a.uid);synced=true;
          if(PS.sig(m)!==PS.sig(cur)){localStorage.setItem('qb-owner-premerge',JSON.stringify(cur));window.QB_HOLD=true;localStorage.setItem(PS.PK,JSON.stringify(m));try{sessionStorage.setItem(PS.PK+'-live',JSON.stringify(m))}catch(e){}location.reload()}}}
      else await PS.push(tok,a.uid)}catch(e){}}
  let synced=false;
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&synced&&tok)PS.push(tok,JSON.parse(localStorage.getItem('qb-admin')||'{}').uid).catch(()=>{})});
  setTimeout(tick,3000);setInterval(tick,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
})();
/* ---------- Germ Dash: a little offline game on the "not available" screen (Ali, 5 Dec 2026) ----------
   A white blood cell runs along a blood vessel and jumps the viruses. Space / ↑ / tap to jump. Best score kept per device. */
function qbGame(box){
  if(!box)return;
  const cv=document.createElement('canvas'),hint=document.createElement('small');cv.tabIndex=0;
  hint.textContent='Germ Dash: press Space or ↑ (or tap) to jump';box.append(cv,hint);
  const W=Math.min(640,innerWidth-48),H=170,dpr=window.devicePixelRatio||1,G=H-26,R0=15;
  cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';
  const x=cv.getContext('2d');x.scale(dpr,dpr);
  let hi=0;try{hi=+localStorage.getItem('qb-game-hi')||0}catch(e){}
  let st,last=0,raf=0;
  const reset=()=>{st={y:G-R0,vy:0,on:true,obs:[],cells:[],spd:330,t:0,next:1.1,score:0,state:'ready',blink:0};
    for(let i=0;i<6;i++)st.cells.push({x:Math.random()*W,y:12+Math.random()*(G-60),r:6+Math.random()*6,s:.25+Math.random()*.35})};
  reset();
  const jump=()=>{if(st.state==='over'){if(st.t>0.5){reset();st.state='run'}return}
    if(st.state==='ready')st.state='run';if(st.on){st.vy=-720;st.on=false}};
  const key=e=>{if(!cv.isConnected){off();return}
    if(e.key===' '||e.key==='ArrowUp'||e.key==='w'||e.key==='W'){e.preventDefault();e.stopPropagation();if(!e.repeat)jump()}};
  const tap=e=>{e.preventDefault();jump()};
  const off=()=>{removeEventListener('keydown',key,true);cancelAnimationFrame(raf)};
  addEventListener('keydown',key,true);cv.addEventListener('pointerdown',tap);
  function virus(o){x.save();x.translate(o.x,o.y);x.rotate(o.a);x.strokeStyle='#7ee08a';x.fillStyle='#2f8f45';x.lineWidth=2;
    for(let i=0;i<8;i++){const a=i*Math.PI/4;x.beginPath();x.moveTo(Math.cos(a)*o.r,Math.sin(a)*o.r);x.lineTo(Math.cos(a)*(o.r+5),Math.sin(a)*(o.r+5));x.stroke();
      x.beginPath();x.arc(Math.cos(a)*(o.r+6),Math.sin(a)*(o.r+6),2,0,7);x.fillStyle='#7ee08a';x.fill()}
    x.beginPath();x.arc(0,0,o.r,0,7);x.fillStyle='#2f8f45';x.fill();x.stroke();x.restore()}
  function cell(){const y=st.y,sq=st.on?0:Math.max(-.12,Math.min(.12,st.vy/4000));
    x.save();x.translate(56,y);x.scale(1-sq,1+sq);
    x.beginPath();for(let i=0;i<=24;i++){const a=i/24*Math.PI*2,r=R0+Math.sin(a*5+st.t*8)*1.2;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}
    x.fillStyle='#eef1f7';x.fill();x.beginPath();x.arc(-3,3,6,0,7);x.fillStyle='#8f7bd6';x.fill();
    const shut=st.state==='over';x.fillStyle='#11151c';
    if(shut){x.font='bold 9px system-ui';x.fillText('x x',-1,-2)}else if(st.blink<0.12){x.fillRect(2,-6,3,2);x.fillRect(8,-6,3,2)}else{x.fillRect(2,-8,3,5);x.fillRect(8,-8,3,5)}
    x.restore()}
  function draw(){x.clearRect(0,0,W,H);
    st.cells.forEach(c=>{x.beginPath();x.ellipse(c.x,c.y,c.r,c.r*.7,0,0,7);x.fillStyle='rgba(200,60,70,.28)';x.fill();
      x.beginPath();x.ellipse(c.x,c.y,c.r*.45,c.r*.3,0,0,7);x.fillStyle='rgba(120,30,40,.3)';x.fill()});
    x.fillStyle='#5a2430';x.fillRect(0,G,W,2);x.fillStyle='rgba(90,36,48,.35)';
    for(let i=0;i<W/24+1;i++)x.fillRect(((i*24-st.t*st.spd)%W+W)%W,G+8,10,2);
    st.obs.forEach(virus);cell();
    x.fillStyle='#b9c0cf';x.font='600 13px ui-monospace,Menlo,monospace';x.textAlign='right';
    x.fillText((hi?'BEST '+String(hi).padStart(5,'0')+'   ':'')+String(Math.floor(st.score)).padStart(5,'0'),W-8,18);x.textAlign='center';
    if(st.state==='ready'){x.fillStyle='#fff';x.font='600 15px system-ui';x.fillText('Press Space or tap to start',W/2,H/2-6)}
    if(st.state==='over'){x.fillStyle='#fff';x.font='800 20px system-ui';x.fillText('INFECTED',W/2,H/2-14);x.font='500 13px system-ui';x.fillStyle='#b9c0cf';x.fillText('Space or tap to try again',W/2,H/2+6)}
    x.textAlign='left'}
  function step(now){if(!cv.isConnected){off();return}
    const dt=Math.min(.05,last?(now-last)/1000:0);last=now;raf=requestAnimationFrame(step);
    st.blink=(st.blink+dt)%3.2;st.t+=dt;
    st.cells.forEach(c=>{if(st.state==='run')c.x-=st.spd*c.s*dt;if(c.x<-20){c.x=W+20;c.y=12+Math.random()*(G-60)}});
    if(st.state==='run'){
      st.spd=Math.min(760,st.spd+9*dt);st.score+=dt*st.spd/30;
      st.vy+=2300*dt;st.y+=st.vy*dt;if(st.y>=G-R0){st.y=G-R0;st.vy=0;st.on=true}
      st.next-=dt;if(st.next<=0){const r=9+Math.random()*7;st.obs.push({x:W+30,y:G-r-5,r,a:0});
        if(Math.random()<.22&&st.spd>420){const r2=9+Math.random()*4;st.obs.push({x:W+30+r+r2+12,y:G-r2-5,r:r2,a:1})}
        st.next=(0.75+Math.random()*0.9)*Math.max(.55,380/st.spd)+0.25}
      st.obs.forEach(o=>{o.x-=st.spd*dt;o.a-=dt*3});st.obs=st.obs.filter(o=>o.x>-40);
      for(const o of st.obs){const dx=o.x-56,dy=o.y-st.y;if(dx*dx+dy*dy<(o.r+R0-3)*(o.r+R0-3)){st.state='over';st.t=0;
        const sc=Math.floor(st.score);if(sc>hi){hi=sc;try{localStorage.setItem('qb-game-hi',String(hi))}catch(e){}}break}}
    }
    draw()}
  raf=requestAnimationFrame(step);
}
window.qbGame=qbGame;   // (so it can be tried from the console)
/* Every time a shared copy opens it signs in again in the background (saved sign-in token, no typing), then once a
   minute while it is on screen it tells Firebase "still here" (users/<uid>.lastSeen) and reads control/<uid>, which
   only Ali can write: {kicked, maint}. Kicked or maintenance = a full-screen block until Ali turns it off; it lifts by
   itself. Answers (neuro-qbank-v1) are NEVER touched by any of this. */
(function(){
  if(!window.QB_SHARED||!FBON)return;
  let me=null;try{me=JSON.parse(localStorage.getItem('qb-auth')||'null')}catch(e){}
  /* password every time Med QBank is opened: the sign-in token lives in sessionStorage only (kept through a refresh or
     an update reload, gone when the app/tab is closed). qb-auth keeps just the username for the next sign-in. */
  let ss=null;try{ss=JSON.parse(sessionStorage.getItem('qb-sess')||'null')}catch(e){}
  if(me){delete me.rt;if(ss&&ss.uid===me.uid)me.rt=ss.rt}
  let tok=null,tokExp=0,timer=null,synced=false;
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&synced&&tok&&me)PS.push(tok,me.uid).catch(()=>{})});
  const stop=e=>{if(document.querySelector('.qblock')){e.stopPropagation();e.preventDefault()}};
  document.addEventListener('keydown',stop,true);
  function blockUI(c){
    let o=document.querySelector('.qblock');
    const kind=c&&c.kicked?'kick':c&&c.maint?'maint':'';
    if(!kind){if(o)o.remove();return}
    if(o&&o.dataset.k===kind)return;
    if(!o){o=document.createElement('div');o.className='qblock';o.setAttribute('role','alert');document.body.appendChild(o)}
    o.dataset.k=kind;
    o.innerHTML=kind==='maint'?'<h1>SITE DOWN FOR MAINTENANCE</h1>'
      :'<h1>MED QBANK IS NOT AVAILABLE RIGHT NOW</h1><p>Please try again later.</p><p>Your answers are still saved on this device.</p><div class="qgame"></div>';   // kicked: kept vague on purpose (Ali, 5 Dec 2026)
    if(kind==='kick')qbGame(o.querySelector('.qgame'));
    document.activeElement&&document.activeElement.blur&&document.activeElement.blur();
  }
  function cached(){let c={};try{c=JSON.parse(localStorage.getItem('qb-ctl')||'{}')}catch(e){}return c}
  if(me&&me.rt)blockUI(cached());                          // refresh in a signed-in window: last known state straight away
  async function tick(){
    if(!me||!me.rt||document.hidden)return;
    try{
      if(!tok||Date.now()>tokExp){const t=await fbTok(me.rt);
        if(!t.id_token){if(t.error){sessionStorage.removeItem('qb-sess');localStorage.removeItem('qb-ctl');delete me.rt;tok=null;clearInterval(timer);blockUI(null);signIn()}return}
        tok=t.id_token;tokExp=Date.now()+(+t.expires_in||3600)*1000-120000}
      const d=await fbDoc(tok,'control/'+me.uid),f=(d&&d.fields)||{};
      const c={kicked:!!(f.kicked&&f.kicked.booleanValue),maint:!!(f.maint&&f.maint.booleanValue)};
      localStorage.setItem('qb-ctl',JSON.stringify(c));blockUI(c);
      if(!c.kicked)fbSave(tok,me.uid,{lastSeen:new Date()});
      if(!c.kicked)aktShare(tok,me.uid);
      if(!synced){const rl=await PS.adopt(tok,me.uid,me.uid);if(rl===true){location.reload();return}if(rl!=='offline'&&localStorage.getItem('qb-prog-owner')===me.uid)synced=true}
      else await PS.push(tok,me.uid);
    }catch(e){}                                            // offline: keep the last known state
  }
  function start(){tick();clearInterval(timer);timer=setInterval(tick,60000)}
  window.qbAuth=async()=>{   // used by Report (reports/<id>): same sign-in, nothing else
    if(!me||!me.rt)return null;
    if(!tok||Date.now()>tokExp){const t=await fbTok(me.rt);if(!t.id_token)return null;tok=t.id_token;tokExp=Date.now()+(+t.expires_in||3600)*1000-120000}
    return {tok,uid:me.uid,name:me.name}};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
  if(me&&me.uid&&me.rt)return start();                   // same window (refresh / update): still signed in
  signIn();
  function signIn(){
  const note=!!(me&&me.name);                              // known on this device: Sign in tab, username filled in
  const aesc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  if(document.querySelector('.auth'))return;
  const ERR={EMAIL_EXISTS:'That username is taken. Pick another, or use Sign in if it is yours.',INVALID_LOGIN_CREDENTIALS:'Username or password is wrong.',EMAIL_NOT_FOUND:'No account with this username. Use Sign up.',INVALID_PASSWORD:'Username or password is wrong.',MISSING_PASSWORD:'Type a password.',USER_DISABLED:'This account has been turned off.',TOO_MANY_ATTEMPTS_TRY_LATER:'Too many tries. Wait a few minutes and try again.'};
  const err=m=>{m=String(m||'');return ERR[m.split(' ')[0]]||(/WEAK_PASSWORD/.test(m)?'Use a password of at least 6 characters.':'Something went wrong ('+m+'). Try again.')};
  const w=document.createElement('div');w.className='auth';
  w.innerHTML=`<div class="abox" role="dialog" aria-modal="true" aria-labelledby="ah"><h1 id="ah">Med QBank</h1><p class="asub">${note?'Welcome back. Type your password to open Med QBank.':'Make a username once. You type your password each time you open Med QBank.'} Your progress carries on exactly where you left off.</p>
   <div class="atabs"><button type="button" data-am="up"${note?'':' class="on"'}>Sign up</button><button type="button" data-am="in"${note?' class="on"':''}>Sign in</button></div>
   <form novalidate><label for="au">Username</label><input id="au" autocomplete="username" maxlength="30" autocapitalize="off" spellcheck="false" placeholder="e.g. your name" value="${me&&me.name?aesc(me.name):''}">
   <label for="ap">Password</label><input id="ap" type="password" autocomplete="${note?'current':'new'}-password" maxlength="100" placeholder="At least 6 characters">
   <button class="ago" type="submit">${note?'Sign in':'Create account'}</button><p class="amsg" aria-live="polite"></p></form>
   <p class="afoot">Your app can see your AKT scores: the Med QBank admin can see your username, when you are online and your AKT scores. Forgot your password? Message Ali on Instagram <b>@alihby_786</b>.</p></div>`;
  document.body.appendChild(w);
  const $a=s=>w.querySelector(s),msg=$a('.amsg'),go=$a('.ago'),un=$a('#au'),pw=$a('#ap');
  let mode=note?'in':'up';
  w.querySelectorAll('[data-am]').forEach(b=>b.onclick=()=>{mode=b.dataset.am;w.querySelectorAll('[data-am]').forEach(x=>x.classList.toggle('on',x===b));
    go.textContent=mode==='up'?'Create account':'Sign in';pw.autocomplete=mode==='up'?'new-password':'current-password';msg.textContent='';msg.className='amsg';un.focus()});
  const say=(t,ok)=>{msg.textContent=t;msg.className='amsg'+(ok?' ok':'')};
  $a('form').onsubmit=async e=>{e.preventDefault();
    const name=un.value.trim().replace(/\s+/g,' '),pass=pw.value;
    if(!/^[A-Za-z0-9 ._-]{3,30}$/.test(name))return say('Usernames are 3–30 letters or numbers (spaces, dots, - and _ are fine).'),un.focus();
    if(!pass)return say('Type a password.'),pw.focus();
    go.disabled=true;say('');
    try{
      const r=await fbApi(mode==='up'?'signUp':'signInWithPassword',{email:fbLogin(name),password:pass,returnSecureToken:true});
      if(r.error)throw r.error.message;
      const now=new Date(),shown=mode==='up'?name:(r.displayName||name);
      if(mode==='up'){await fbApi('update',{idToken:r.idToken,displayName:name,returnSecureToken:false});await fbSave(r.idToken,r.localId,{name,signedUp:now,lastSignIn:now})}
      else await fbSave(r.idToken,r.localId,{name:shown,lastSignIn:now});
      fbSave(r.idToken,r.localId,{lastSeen:now});
      /* your own progress: load it on this device (keeping the previous person's answers safe here) before opening */
      say('Loading your progress…',true);
      const rl=await PS.adopt(r.idToken,r.localId,me&&me.uid).catch(()=>false);
      if(rl==='offline'){go.disabled=false;return say('Could not load your progress. Check your internet and sign in again.')}
      if(localStorage.getItem('qb-prog-owner')===r.localId)synced=true;
      me={uid:r.localId,name:shown,rt:r.refreshToken,t:Date.now()};
      localStorage.setItem('qb-auth',JSON.stringify({uid:me.uid,name:shown,t:me.t}));   // separate key: progress untouched
      try{sessionStorage.setItem('qb-sess',JSON.stringify({uid:me.uid,rt:me.rt}))}catch(e){}
      tok=r.idToken;tokExp=Date.now()+(+r.expiresIn||3600)*1000-120000;
      if(rl===true){location.reload();return}
      w.style.transition='opacity .3s';w.style.opacity='0';setTimeout(()=>w.remove(),300);start();
    }catch(x){x instanceof TypeError?say('No internet connection. You need internet to sign in.'):say(err(x))}
    go.disabled=false};
  setTimeout(()=>(note&&me&&me.name?pw:un).focus(),60);
  }
})();
const OWNER=!window.QB_SHARED;   // shareable builds (tools/make_share.py) set QB_SHARED: no RemNote links, copy-able cards instead
const cardTxt=c=>({f:(c[2]||c[1]||'').replace(/^Image card: /,''),b:c[3]||'',img:/^Image card/.test(c[1]||'')});
// open the card's PAGE (document) and let the Mac app scroll to + highlight the card (#qbfind=front)
const rnUrl=c=>`https://www.remnote.com/w/${RNKB}/${c[4]||c[0]}`+(c[2]||c[1]?'#qbfind='+encodeURIComponent((c[2]||c[1]).replace(/^Image card: /,'').slice(0,80)):'');
function rnBox(q){
  if(!q.rn||!q.rn.length) return '';
  if(OWNER) return `<div class="rn"><h4>RemNote flashcards:</h4><ul>${q.rn.map(c=>`<li><a href="${rnUrl(c)}" target="_blank" rel="noopener">${esc(c[1])}</a><a class="app" href="remnote://w/${RNKB}/${c[4]||c[0]}">open in RemNote app</a></li>`).join('')}</ul></div>`;
  const cs=q.rn.map(cardTxt).filter(c=>c.f&&c.b&&!c.img);
  if(!cs.length) return '';
  return `<div class="rn fc"><h4>Make this flashcard</h4><p class="fch">Copy it into RemNote, Anki or any flashcard app.</p>${cs.map(c=>`<div class="fcard"><div><span>Front</span>${esc(c.f)}</div><div><span>Back</span>${esc(c.b)}</div><div class="fcb"><button type="button" class="pillbtn" data-copy="${esc(c.f)}">Copy front</button><button type="button" class="pillbtn" data-copy="${esc(c.b)}">Copy back</button><button type="button" class="pillbtn" data-copy="${esc(c.f+' >> '+c.b)}" title="RemNote: paste as a single line">Copy for RemNote</button></div></div>`).join('')}</div>`;
}
async function copyText(t){try{await navigator.clipboard.writeText(t);return true}catch(e){const a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(_){}a.remove();return ok}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-copy]');if(!b)return;e.preventDefault();e.stopPropagation();const ok=await copyText(b.dataset.copy);const o=b.dataset.lab||b.textContent;b.dataset.lab=o;b.textContent=ok?'Copied ✓':'Select and copy';setTimeout(()=>{b.textContent=o},1400)},true);
const LET='ABCDE', RNKB='';  // Ali's RemNote knowledge base
const KEY='neuro-qbank-v1';
/* Attempts that never happened (Ali, 13 Dec 2026): a 120-question HLB test started and ended unanswered at 13:18 made 120 HLB questions
   look used. Its attempts (block 1797167907458) are dropped at every load and after every cloud merge, so the union merge cannot bring them back. */
const DROP_B={1797167907458:1};
function dropJunk(s){if(!s||!s.hist)return s;for(const q in s.hist){const h=s.hist[q];if(!Array.isArray(h)||!h.some(x=>x&&DROP_B[x.b]))continue;const k=h.filter(x=>!(x&&DROP_B[x.b]));if(k.length)s.hist[q]=k;else delete s.hist[q]}return s}
let S=dropJunk(load());
function load(){let s=null,m=null;try{s=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
  /* safety net: every save is also kept in this window's sessionStorage (survives a reload). If a reload ever finds
     OLDER progress in localStorage (e.g. an old Mac app putting back its launch-time copy), the newer one wins. */
  try{m=JSON.parse(sessionStorage.getItem(KEY+'-live')||'null')}catch(e){}
  if(m&&m.hist&&Array.isArray(m.blocks)&&(m.ts||0)>((s&&s.ts)||0))s=m;
  if(!s||!s.hist)s={hist:{},flags:{},ex:{},notes:{},blocks:[],seq:0,prefs:{mode:'tutor',pool:'unused',n:20}};
  s.ex=s.ex||{};const P=s.prefs;P.lectOff=P.lectOff||{};P.topicOff=P.topicOff||{};delete P.lects;delete P.topics;
  /* topics were renamed to the RemNote sections: a new topic stays switched off if at least half its questions came from topics that were off */
  const stale={};for(const k in P.topicOff){const i=k.indexOf('|'),l=+k.slice(0,i),t=k.slice(i+1);if(LECT[l]&&!topicsOf(l).includes(t)){(stale[l]=stale[l]||new Set).add(t);delete P.topicOff[k]}}
  for(const l in stale){const m=LECT[l].mig||{};topicsOf(+l).forEach(t=>{const o=m[t]||{};let off=0,n=0;for(const x in o){n+=o[x];if(stale[l].has(x)||(x!==t&&P.topicOff[l+'|'+x]))off+=o[x]}if(n&&off*2>=n)P.topicOff[l+'|'+t]=true})}
  s.blocks=s.blocks.filter(b=>b.qs.every(x=>BY[x.id]));return s}
function save(){if(window.QB_HOLD)return;S.ts=Date.now();const j=JSON.stringify(S);try{localStorage.setItem(KEY,j)}catch(e){}try{sessionStorage.setItem(KEY+'-live',j)}catch(e){}}
/* several windows at once (Mac app: File > New Window, or browser tabs): when another window saves, take its
   progress so this window never writes an old copy back over it; the test open HERE stays as this window has it */
window.addEventListener('storage',e=>{if(e.key!==KEY||!e.newValue)return;
  const n=load();if(B&&B.no!=null){const i=n.blocks.findIndex(x=>x.no===B.no);if(i>-1)n.blocks[i]=B;else n.blocks.push(B)}
  const sig=o=>Object.keys(o.hist).length+'|'+Object.keys(o.flags).length+'|'+Object.values(o.ex||{}).filter(Boolean).length+'|'+o.blocks.map(b=>b.no+(b.done?'d':'')+b.qs.filter(x=>x.sel!=null).length).join(',');
  const changed=sig(n)!==sig(S);S=n;const a=document.activeElement;
  /* redraw the dashboard only when something you'd see changed (an answer, a flag, a test started or finished):
     a test running in another window saves every few seconds (its timer) and must not keep redrawing this one */
  if(changed&&view==='home'&&!(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))&&!document.querySelector('.modal')){const h=document.querySelector('.home'),y=h?h.scrollTop:0;renderHome();const h2=document.querySelector('.home');if(h2)h2.scrollTop=y}});
const $=s=>document.querySelector(s);
const app=$('#app');
/* view watcher: animate a page only when you actually move to a different page (not on every re-render) */
let qbViewKey='';
new MutationObserver(()=>{
  const r=app.querySelector(':scope > .home, :scope > .akt');
  const key=(typeof view!=='undefined'?view:'')+'|'+(r?r.className.split(' ')[0]:'')+'|'+(typeof VP!=='undefined'&&VP.f||'');
  if(key===qbViewKey)return;qbViewKey=key;
  if(!r||view==='test')return;
  r.classList.add(r.classList.contains('lg')?'qb-enter':'qb-fade');
  setTimeout(()=>r.classList.remove('qb-enter','qb-fade'),900);
}).observe(app,{childList:true});
let view='home', B=null, tick=null, qStart=Date.now();
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=s=>{s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return [h,m,x].map(v=>String(v).padStart(2,'0')).join(':')};
const fmtMS=s=>{s=Math.round(s);return String(Math.floor(s/60)).padStart(2,'0')+' mins, '+String(s%60).padStart(2,'0')+' secs'};
/* very short answer (VSA): q.a = accepted answers; x.ans = typed text; x.ov = self-marked override */
const norm=t=>String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/<[^>]+>/g,'').replace(/[^a-z0-9+\-⁺⁻²³ ]+/g,' ').replace(/\b(the|a|an)\b/g,' ').replace(/\s+/g,' ').trim();
function lev(a,b){const m=a.length,n=b.length;if(Math.abs(m-n)>2)return 9;let p=Array.from({length:n+1},(_,j)=>j);for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n]}
const stemS=w=>w.replace(/(ies)$/,'y').replace(/(es|s)$/,'');
function vsaMatch(q,txt){const u=norm(txt);if(!u)return false;const cp=t=>t.replace(/[^a-z0-9⁺⁻²³+]/g,'');return q.a.some(a=>{const v=norm(a);if(u===v||stemS(u)===stemS(v)||(cp(u)&&cp(u)===cp(v)))return true;const tol=v.length>=9?2:v.length>=5?1:0;return lev(u,v)<=tol||lev(stemS(u),stemS(v))<=tol})}
const isVSA=q=>Array.isArray(q.a)&&q.a.length>0;
function isOk(x){if(x.sel==null)return false;const q=BY[x.id];if(isVSA(q))return x.ov!=null?x.ov:vsaMatch(q,x.ans||'');return x.order[x.sel]===0}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

/* ---------- icons ---------- */
const I={
 menu:'<svg width="30" height="26" viewBox="0 0 30 26"><rect y="2" width="30" height="4" rx="1" fill="#fff"/><rect y="11" width="30" height="4" rx="1" fill="#fff"/><rect y="20" width="30" height="4" rx="1" fill="#fff"/></svg>',
 flag:on=>`<svg width="24" height="30" viewBox="0 0 24 30"><path d="M5 3v25" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M6 4c5-2 8 3 15 0l-3 7 3 6c-7 3-10-2-15 0z" fill="${on?'#e0332b':'none'}" stroke="${on?'#e0332b':'#fff'}" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
 prev:'<svg width="40" height="30" viewBox="0 0 40 30"><path d="M36 4 L5 15 L36 26 Z" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/></svg>',
 next:'<svg width="40" height="30" viewBox="0 0 40 30"><path d="M4 4 L35 15 L4 26 Z" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/></svg>',
 report:'<svg width="32" height="30" viewBox="0 0 32 30"><path d="M16 3 L30 27 H2 Z" fill="none" stroke="#fff" stroke-width="2.3" stroke-linejoin="round"/><path d="M16 11v8" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="16" cy="23" r="1.6" fill="#fff"/></svg>',
 help:'<svg width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="none" stroke="#fff" stroke-width="2.2"/><path d="M12 12.5a4 4 0 1 1 5.6 3.7c-1.1.5-1.6 1.2-1.6 2.3v1" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><circle cx="16" cy="23.5" r="1.5" fill="#fff"/></svg>',
 lab:'<svg width="28" height="32" viewBox="0 0 28 32"><rect x="7" y="2" width="14" height="5" rx="1" fill="#fff"/><path d="M8 7h12v20a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3z" fill="#e9eefb" stroke="#fff" stroke-width="1.5"/><path d="M8 17h12v10a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3z" fill="#f6c85f"/><path d="M11 10v5" stroke="#3755a8" stroke-width="1.5"/></svg>',
 notes:'<svg width="40" height="30" viewBox="0 0 40 30"><rect x="2" y="3" width="24" height="14" rx="2" fill="#fff"/><text x="14" y="13.5" font-size="8" font-family="Arial" font-weight="700" text-anchor="middle" fill="#3755a8">ABC</text><path d="M20 26 L34 10 l4 3 -14 16 -5 1z" fill="#f2a63b" stroke="#fff" stroke-width="1.2"/></svg>',
 calc:'<svg width="34" height="30" viewBox="0 0 34 30"><rect x="1.5" y="1.5" width="31" height="27" rx="2" fill="none" stroke="#fff" stroke-width="2"/><rect x="5" y="5" width="24" height="8" fill="#fff"/><text x="27" y="11.5" font-size="6.5" font-family="Arial" text-anchor="end" fill="#3755a8">0.25</text><g fill="#fff"><rect x="5" y="16" width="5" height="3"/><rect x="12" y="16" width="5" height="3"/><rect x="19" y="16" width="5" height="3"/><rect x="5" y="21.5" width="5" height="3"/><rect x="12" y="21.5" width="5" height="3"/><rect x="19" y="21.5" width="5" height="3"/><rect x="26" y="16" width="3" height="8.5"/></g></svg>',
 book:'<svg width="30" height="30" viewBox="0 0 30 30"><rect x="4" y="2" width="22" height="26" rx="2" fill="none" stroke="#fff" stroke-width="2"/><path d="M4 7h-2M4 12h-2M4 17h-2M4 22h-2" stroke="#fff" stroke-width="2"/><path d="M9 9h12M9 14h12M9 19h8" stroke="#fff" stroke-width="2"/></svg>',
 pause:'<svg width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="13.5" fill="none" stroke="#f1c40f" stroke-width="3"/><rect x="11" y="10" width="3.4" height="12" fill="#f1c40f"/><rect x="17.6" y="10" width="3.4" height="12" fill="#f1c40f"/></svg>',
 stop:'<svg width="32" height="32" viewBox="0 0 32 32"><path d="M10 2h12l8 8v12l-8 8H10l-8-8V10z" fill="#e8402f" stroke="#fff" stroke-width="2"/></svg>',
 bars:'<svg width="26" height="22" viewBox="0 0 26 22"><path d="M1 21h24" stroke="currentColor" stroke-width="1.6"/><path d="M5 18V6M10 18V11M15 18V3M20 18V9" stroke="currentColor" stroke-width="2.4"/></svg>',
 clock:'<svg width="26" height="26" viewBox="0 0 26 26"><circle cx="13" cy="13" r="11" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M13 6v7l4 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
 theme:()=>document.documentElement.dataset.theme==='dark'?'<svg width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="5.5" fill="#fff"/><g stroke="#fff" stroke-width="2.2" stroke-linecap="round"><path d="M15 2.5v3M15 24.5v3M2.5 15h3M24.5 15h3M6.2 6.2l2.1 2.1M21.7 21.7l2.1 2.1M6.2 23.8l2.1-2.1M21.7 8.3l2.1-2.1"/></g></svg>':'<svg width="30" height="30" viewBox="0 0 30 30"><path d="M22.5 19.5A10 10 0 0 1 10.5 5a10 10 0 1 0 12 14.5z" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg>',
 cal:'<svg width="24" height="26" viewBox="0 0 24 26"><rect x="1.5" y="4" width="21" height="20" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M1.5 10h21M7 1.5v5M17 1.5v5" stroke="currentColor" stroke-width="1.8"/><g fill="currentColor"><rect x="5" y="13" width="3" height="3"/><rect x="10.5" y="13" width="3" height="3"/><rect x="16" y="13" width="3" height="3"/><rect x="5" y="18" width="3" height="3"/><rect x="10.5" y="18" width="3" height="3"/></g></svg>'
};

/* ---------- stats ---------- */
function lastAttempt(id){const h=S.hist[id];return h&&h.length?h[h.length-1]:null}
function poolOf(id){const a=lastAttempt(id);if(!a)return'unused';return a.c?'correct':'incorrect'}
function topicsOf(l){const t=(LECT[l].topics||[]).slice();ALL_FULL.forEach(q=>{if(q.l===l&&!t.includes(q.t))t.push(q.t)});return t}   // RemNote section order
/* Excluded from score (Andrea's suggestion, 7 Dec 2026): S.ex[id]=true leaves that question out of your practice-test
   scores and overall stats. It is kept (false, not deleted) when switched back on so synced copies agree. AKT mocks always
   count every question, like the real exam. */
function EXQ(id){return !!(S.ex&&S.ex[id])}
function scQs(b){return b.akt?b.qs:b.qs.filter(x=>!EXQ(x.id))}
function overall(){let used=0,cor=0,att=0,ok=0;ALL.forEach(q=>{const h=S.hist[q.id];if(h&&h.length){used++;if(EXQ(q.id))return;const a=h[h.length-1];if(a.c)cor++;h.forEach(x=>{att++;if(x.c)ok++})}});return{used,cor,att,ok}}

/* ================= HOME ================= */
/* ================= SEARCH (lecture, fundamental track, question id, topic, words) ================= */
const FTL={};   // each lecture's fundamental track(s), taken from how its AKT items are tagged
(()=>{const C={},N={};AKT.qs.forEach(q=>{N[q.l]=(N[q.l]||0)+1;(q.ft||[]).forEach(t=>{(C[q.l]=C[q.l]||{})[t]=(C[q.l][t]||0)+1})});
  Object.keys(C).forEach(l=>FTL[l]=Object.keys(C[l]).filter(t=>C[l][t]>=N[l]*.3).sort((a,b)=>C[l][b]-C[l][a]));
  const same={28:27};Object.keys(same).forEach(l=>{if(!FTL[l]&&FTL[same[l]])FTL[l]=FTL[same[l]]});
  FULL_ORDER.forEach(l=>{if(!FTL[l]&&/cancer|neoplas/i.test(LECT[l].title))FTL[l]=['Pathology']});})();
const ftOf=q=>q.ft||FTL[q.l]||[];
const SQ={q:'',l:'',ft:'',t:'',akt:false};
const plain=h=>String(h||'').replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&');
function searchHits(){
  const txt=SQ.q.trim().toLowerCase(),idq=/^#?\d+$/.test(txt)?txt.replace('#',''):'';
  const words=idq?[]:txt.split(/\s+/).filter(Boolean);
  const pool=SQ.akt||idq?ALL.concat(AKT.qs.filter(q=>!MOD||(LECT[q.l]&&modOf(q.l)===MOD))):ALL;   // module dashboards search only their own AKT items
  return pool.filter(q=>{
    if(SQ.l&&q.l!=SQ.l)return false;
    if(SQ.ft&&!ftOf(q).includes(SQ.ft))return false;
    if(SQ.t&&q.t!==SQ.t)return false;
    if(idq)return String(q.id).startsWith(idq);
    if(!words.length)return SQ.l||SQ.ft||SQ.t;
    const hay=(q.id+' '+q.t+' '+(LECT[q.l]?LECT[q.l].title+' '+LECT[q.l].short:'')+' '+ftOf(q).join(' ')+' '+plain(q.s)+' '+(q.o||[]).join(' ')+' '+plain(q.e)).toLowerCase();
    return words.every(w=>hay.includes(w));
  }).map(q=>{let sc=0;if(words.length){const ph=words.join(' '),t=(q.t||'').toLowerCase(),st=plain(q.s).toLowerCase();
      if(t.includes(ph))sc+=8;if(st.includes(ph))sc+=5;if((q.o||[]).join(' ').toLowerCase().includes(ph))sc+=2;if(plain(q.e).toLowerCase().includes(ph))sc+=1;
      sc+=words.filter(w=>st.includes(w)||t.includes(w)).length/words.length}
    return [q,sc]}).sort((a,b)=>idq?(String(a[0].id)===idq?-1:String(b[0].id)===idq?1:a[0].id-b[0].id):b[1]-a[1]).map(x=>x[0]);
}
const hiW=(t,ws)=>ws.length?esc(t).replace(new RegExp('('+ws.map(w=>esc(w).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','gi'),'<mark>$1</mark>'):esc(t);
function searchResults(){
  const any=SQ.q.trim()||SQ.l||SQ.ft||SQ.t;
  if(!any)return `<p class="hint" style="margin:12px 0 0">Type a question ID (e.g. 16049), a topic or any words from the question, and/or pick a lecture, fundamental track or topic.</p>`;
  const hits=searchHits(),ws=/^#?\d+$/.test(SQ.q.trim())?[]:SQ.q.trim().split(/\s+/).filter(Boolean),show=hits.slice(0,100);
  const nTest=hits.filter(q=>!q.ft).length;
  return `<div class="sinfo"><b>${hits.length.toLocaleString()} question${hits.length===1?'':'s'}</b>${hits.length>100?'<span class="hint">showing the first 100</span>':''}<div class="spacer" style="flex:1"></div>
    ${nTest?`<button class="btn pri" data-stest="1">Make a tutor test from these${nTest>40?' (first 40)':''}</button>`:''}</div>
   <ul class="sres">${show.map(q=>{const L=LECT[q.l],st=plain(q.s);
    return `<li><div class="sm"><b>ID ${q.id}</b>· ${esc(L?L.short:'')} · ${esc(q.t||'')}${q.ft?' · <b>AKT</b>':''} ${ftOf(q).map(t=>`<span class="ftchip" style="--c:${FTC[t]||'#888'}">${t}</span>`).join('')}${S.hist&&S.hist[q.id]?' · <span>answered</span>':''}</div>
     <div class="st">${hiW(st.length>220?st.slice(0,220)+'…':st,ws)}</div>
     <div class="sb"><button class="btn" data-sview="${q.id}">View</button>${q.ft?'':`<button class="btn" data-spract="${q.id}">Practise</button>`}</div></li>`}).join('')}</ul>`;
}
function searchCard(){
  const tps=SQ.l?(LECT[SQ.l].topics||[]):[...new Set(ALL.filter(q=>!SQ.ft||ftOf(q).includes(SQ.ft)).map(q=>q.t))].sort();
  return `<div class="card srch"><h2>Find a question</h2><p class="sub">Search by question ID, topic or words, and filter by lecture, fundamental track or topic.</p>
   <div class="srow"><input id="sq" type="search" placeholder="Question ID, topic or words…" value="${esc(SQ.q)}" autocomplete="off" aria-label="Search questions"></div>
   <div class="srow">
    <select id="sl" aria-label="Lecture"><option value="">All lectures</option>${ORDER.map(l=>`<option value="${l}" ${SQ.l==l?'selected':''}>${esc(LECT[l].code+' · '+LECT[l].short)}</option>`).join('')}</select>
    <select id="sft" aria-label="Fundamental track"><option value="">All fundamental tracks</option>${FTR.map(([t])=>`<option ${SQ.ft===t?'selected':''}>${t}</option>`).join('')}</select>
    <select id="st" aria-label="Topic"><option value="">All topics</option>${tps.map(t=>`<option ${SQ.t===t?'selected':''}>${esc(t)}</option>`).join('')}</select>
   </div>
   <div class="srow"><label class="ck"><input type="checkbox" id="sakt" ${SQ.akt?'checked':''}> Include AKT mock questions</label>${SQ.q||SQ.l||SQ.ft||SQ.t?'<button class="btn" data-sclear="1" style="margin-left:auto">Clear</button>':''}</div>
   <div id="sres">${searchResults()}</div></div>`;
}
function redrawSearch(full){const c=document.querySelector('.card.srch');if(!c)return;
  if(full){const pos=document.getElementById('sq')===document.activeElement;c.outerHTML=searchCard();if(pos){const i=document.getElementById('sq');i.focus();i.setSelectionRange(i.value.length,i.value.length)}}
  else document.getElementById('sres').innerHTML=searchResults()}
document.addEventListener('input',e=>{if(e.target.id==='sq'){SQ.q=e.target.value;redrawSearch(false)}});
document.addEventListener('change',e=>{const id=e.target.id;
  if(id==='sl'){SQ.l=e.target.value;if(SQ.t&&SQ.l&&!(LECT[SQ.l].topics||[]).includes(SQ.t))SQ.t='';redrawSearch(true)}
  else if(id==='sft'){SQ.ft=e.target.value;redrawSearch(true)}
  else if(id==='st'){SQ.t=e.target.value;redrawSearch(true)}
  else if(id==='sakt'){SQ.akt=e.target.checked;redrawSearch(true)}});
function practise(ids){
  S.seq=(S.seq||0)+1;
  const b={no:S.seq,created:Date.now(),mode:'tutor',limit:null,elapsed:0,idx:0,done:false,
     qs:ids.map(id=>({id,order:shuffle([0,1,2,3,4]),sel:null,sub:false,t:0,strike:[],hl:null}))};
  S.blocks.push(b);save();openTest(b);
}
function viewQ(q){
  const L=LECT[q.l],vsa=!q.o||q.o.length<2,ord=vsa?[]:shuffle(q.o.map((_,i)=>i));
  const img=q.img?`<figure class="qimg"><img data-pic="${q.img.src}" src="${QB.pics[q.img.src]||''}" alt="Question image" style="max-width:100%"><figcaption>${q.img.cap||''}</figcaption></figure>`:'';
  modal(`Question ${q.id}`,`<div class="qview"><p class="hint" style="margin:0 0 8px">${esc(L?L.title:'')} · ${esc(q.t||'')} ${ftOf(q).map(t=>`<span class="ftchip" style="--c:${FTC[t]||'#888'}">${t}</span>`).join('')}</p>
    <div class="qs">${q.s}</div>${img}${q.qf&&!q.img?`<figure class="qimg"><img src="${(window.QB_BASE||'')+LECT[q.l].fig}/${q.qf}.jpg" alt="Question figure" style="max-width:100%"></figure>`:''}
    ${vsa?'':`<ol type="A">${ord.map(i=>`<li>${q.o[i]}</li>`).join('')}</ol>`}
    <details><summary>Show answer and explanation</summary>
     <p><span class="ok">Correct: ${vsa?esc((q.a||[''])[0]):LET[ord.indexOf(0)]+'. '+q.o[0]}</span></p><p>${q.e||''}</p>
     ${!vsa&&q.w?`<ul>${q.o.slice(1).map((o,i)=>`<li><b>${o}</b>: ${q.w[i]||''}</li>`).join('')}</ul>`:''}
     ${q.k?`<p><b>Educational objective:</b> ${q.k}</p>`:''}</details></div>`,
   q.ft?[{label:'Close',cls:'pri'}]:[{label:'Close'},{label:'Practise it',cls:'pri',fn:()=>practise([q.id])}]);
}
document.addEventListener('click',e=>{const t=e.target.closest('[data-sview],[data-spract],[data-stest],[data-sclear]');if(!t)return;
  e.preventDefault();e.stopPropagation();const d=t.dataset;
  if(d.sview)return viewQ(BY[d.sview]);
  if(d.spract)return practise([+d.spract]);
  if(d.stest)return practise(searchHits().filter(q=>!q.ft).slice(0,40).map(q=>q.id));
  if(d.sclear){SQ.q='';SQ.l='';SQ.ft='';SQ.t='';redrawSearch(true)}},true);

function renderHome(){
  lxLeave();if(!MOD)return renderHub();
  const keep=view==='home'&&!document.querySelector('.home.hubp')?(document.querySelector('.home')||{}).scrollTop||0:0;   // re-rendering must not jump back to the top
  if(VP.v){VP.v.pause();VP.v=null}if(VC.v)VC.v.pause();mediaNone();clearInterval(tick);view='home';B=null;
  if(OWNER&&FBON)setTimeout(rptBadge,0);   // keep the Feedback badge after a re-render
  const P=S.prefs;
  const o=overall();
  const lectSel=l=>!P.lectOff[l];
  const topicOn=(l,t)=>!P.topicOff[l+'|'+t];
  const nSel=ORDER.filter(lectSel).length;
  const avail=filtered().length;
  const susp=S.blocks.filter(b=>!b.done&&!b.akt&&bMod(b)===MOD), prev=S.blocks.filter(b=>b.done&&!b.akt&&bMod(b)===MOD);
  const counts=pool=>ALL.filter(q=>pool==='all'||(pool==='marked'?S.flags[q.id]:poolOf(q.id)===pool)).length;
  app.innerHTML=`
  <div class="bar top lgbar mt-${MOD.toLowerCase()}">${MODS.length>1?'<button class="btn hubbtn" data-act="hub" title="Back to the home page">‹ Home</button>':''}<div class="brand">Med QBank<small>${esc(MOD===mName(MOD)?MOD:MOD+' · '+mName(MOD))} · ${ORDER.length} lecture${ORDER.length===1?'':'s'} · ${ALL.length.toLocaleString()} questions</small></div><div class="spacer"></div>
   <button class="ibtn" data-act="theme" aria-label="Dark mode" title="Dark mode">${I.theme()}</button>
   ${OWNER&&FBON?'<button class="btn fbbtn" style="margin-right:6px" data-act="feedback" title="Error reports people have sent">Feedback<span class="fbbadge" hidden></span></button>':''}
   ${OWNER&&FBON?'<button class="btn" style="margin-right:6px" data-act="users" title="Everyone who has signed up to Med QBank">Users</button>':''}
   ${FBON?'<button class="btn" style="margin-right:6px" data-act="reportapp" title="Tell Ali about a problem with Med QBank">Report a problem</button>':''}
   <button class="btn" style="margin-right:6px" data-act="backup" title="Move your progress between copies of this site">Backup</button>
   <button class="ibtn" data-act="help" aria-label="Help">${I.help}</button></div>
  <div class="home lg mt-${MOD.toLowerCase()}"><div class="homein">
   <div class="kpis">
    <div class="kpi"><b>${o.used}<span style="font-size:15px;color:var(--muted)"> / ${ALL.length}</span></b><span>Questions used</span></div>
    <div class="kpi"><b>${o.att?Math.round(o.ok/o.att*100):0}%</b><span>Correct across all attempts</span></div>
    <div class="kpi"><b>${ALL.length-o.used}</b><span>Unused questions left</span></div>
    <div class="kpi"><b>${Object.keys(S.flags).filter(id=>S.flags[id]&&BY[id]&&modOf(BY[id].l)===MOD).length}</b><span>Marked for review</span></div>
   </div>
   ${learnCard()}
   ${spCard()}
   ${trkCard()}
   ${searchCard()}
   ${aktCard()}
   ${vidCard()}
   ${guidesCard()}
   ${slidesCard()}
   ${susp.length?`<div class="card"><h2>Suspended test</h2><p class="sub">Pick up where you left off.</p>${testsTable(susp)}</div>`:''}
   <div class="card">
    <h2>Create test</h2><p class="sub">Single best answer, five options. Questions are drawn only from your lecture slides, speaker notes and recordings.</p>
    <h3>Test mode</h3>
    <div class="seg" role="group" aria-label="Test mode"><button data-mode="tutor" class="${P.mode==='tutor'?'on':''}">Tutor</button><button data-mode="timed" class="${P.mode==='timed'?'on':''}">Timed</button></div>
    <p class="hint" style="margin:8px 0 0">${P.mode==='tutor'?'Submit each answer to see the explanation straight away. The clock counts up.':'90 seconds per question, counting down. Explanations appear when you end the block.'}</p>
    <h3>Question pool</h3>
    <div class="optrow">${['unused','incorrect','marked','all'].map(p=>`<label class="ck"><input type="radio" name="pool" value="${p}" ${P.pool===p?'checked':''}> ${p[0].toUpperCase()+p.slice(1)} <span class="n">${counts(p)}</span></label>`).join('')}</div>
    <h3>Lectures and topics <span style="text-transform:none;letter-spacing:0;font-weight:400">· ${nSel} of ${ORDER.length} selected</span></h3>
    <div class="lsel-tools"><input id="lsearch" type="search" placeholder="Search lectures or topics…" value="${esc(lq)}" autocomplete="off" aria-label="Search lectures or topics">
     <button class="linkb" data-act="allon">Select all</button><button class="linkb" data-act="alloff">Clear all</button><button class="linkb" data-act="expandall">Expand all</button><button class="linkb" data-act="collapseall">Collapse all</button></div>
    <p class="hint" style="margin:0 0 8px">Tip: tick a topic in an unticked lecture to study just that topic. "Only this" picks one lecture.</p>
    <div class="llist">${llistHTML(l=>{const L=LECT[l],qs=ALL.filter(q=>q.l===l),tp=topicsOf(l);let u=0,c=0;qs.forEach(q=>{const a=lastAttempt(q.id);if(a){u++;if(a.c)c++}});
      const on=lectSel(l),tOn=tp.filter(t=>topicOn(l,t)).length,nOn=on?qs.filter(q=>topicOn(l,q.t)).length:0;
      return `<details class="lrow ${on?'':'off'}" data-l="${l}" data-s="${esc((L.code+' '+L.short+' '+L.title).toLowerCase())}" ${openL.has(l)?'open':''}><summary><label class="ck" onclick="event.stopPropagation()"><input type="checkbox" data-lect="${l}" ${on&&tOn?'checked':''} ${on&&tOn&&tOn<tp.length?'data-part="1"':''}></label>
       <span class="lcode">${L.code}</span><span class="lname">${esc(L.short)}${on&&tOn<tp.length?` <span class="pill">${tOn}/${tp.length} topics</span>`:''}</span><span class="lmeta">${on?`${nOn} selected · `:''}${u?`${Math.round(c/u*100)}% · `:''}${u}/${qs.length} used</span><span class="chev" aria-hidden="true">›</span></summary>
       <div class="ltools"><button class="linkb" data-act="lall" data-l="${l}">All topics</button><button class="linkb" data-act="lnone" data-l="${l}">No topics</button><button class="linkb" data-act="lonly" data-l="${l}">Only this lecture</button>${VLK[l]?`<button class="linkb" data-vplay="${l}">▶ Watch the lecture video</button>`:''}</div>
       <div class="topics">${tp.map(t=>`<label class="ck" data-t="${esc(t.toLowerCase())}"><input type="checkbox" data-topic="${l}|${esc(t)}" ${on&&topicOn(l,t)?'checked':''}> ${esc(t)} <span class="n">${qs.filter(q=>q.t===t).length}</span></label>`).join('')}</div></details>`}).join('')}</div>
    <div class="gen"><label class="ck" for="nq">Number of questions</label><input id="nq" type="number" min="1" max="${Math.max(1,avail)}" value="${Math.min(P.n,Math.max(1,avail))}">
     <span class="hint">${avail} available with these settings</span><div class="spacer"></div>
     <button class="btn pri" data-act="generate" ${avail?'':'disabled'}>Generate test</button></div>
   </div>
   <div class="card"><h2>Previous tests</h2>${prev.length?testsTable(prev.slice().reverse()):'<p class="sub">Your finished tests will appear here with their scores.</p>'}
    <h3>Performance by topic</h3>${topicPerf()}
    <p style="margin:16px 0 0"><button class="linkb danger-link" data-act="reset">Reset all progress</button></p></div>
  </div></div>`;
  document.querySelectorAll('input[data-part]').forEach(i=>i.indeterminate=true);
  applySearch();
  const h=document.querySelector('.home');if(h&&keep)h.scrollTop=keep;
}
/* ---------- Home page: one widget per module (Ali, 12 Dec 2026) ---------- */
function modStats(m){
  const ls=FULL_ORDER.filter(l=>modOf(l)===m),qs=ALL_FULL.filter(q=>modOf(q.l)===m);let used=0,att=0,ok=0;
  qs.forEach(q=>{const h=S.hist[q.id];if(h&&h.length){used++;if(EXQ(q.id))return;h.forEach(x=>{att++;if(x.c)ok++})}});
  const bl=S.blocks.filter(b=>!b.akt&&bMod(b)===m),last=Math.max(0,...bl.map(b=>b.created||0));
  const akts=[];AKT.exams.forEach((x,i)=>{if(x&&AKT.meta[i].mod===m)akts.push(i+1)});
  const aktDone=akts.filter(n=>aktBlocks(n).some(b=>b.done)).length;
  return{ls,qs:qs.length,used,pc:att?Math.round(ok/att*100):null,tests:bl.filter(b=>b.done).length,susp:bl.filter(b=>!b.done).length,last,akts:akts.length,aktDone,vids:VL.filter(x=>modOf(x.k[0])===m).length}
}
function hubWidget(m){
  const s=modStats(m),I_=MODINFO[m]||{},up=s.qs?Math.round(s.used/s.qs*100):0;
  const ago=s.last?new Date(s.last).toLocaleDateString(undefined,{day:'numeric',month:'short'}):null;
  return `<div class="modw mw-${m.toLowerCase()}" data-mod="${esc(m)}" role="button" tabindex="0" aria-label="Open the ${esc(m)} dashboard">
   <div class="mwtop"><span class="mwcode">${esc(m)}</span><span class="mwst">${esc(I_.st||'')}${I_.year?' · '+esc(I_.year):''}</span></div>
   <div class="mwname">${esc(I_.name&&I_.name!==m?I_.name:(I_.sub||'Module '+m))}</div>
   <div class="mwstats">
    <div><b>${s.ls.length}</b><span>lecture${s.ls.length===1?'':'s'}</span></div>
    <div><b>${s.qs.toLocaleString()}</b><span>questions</span></div>
    <div><b>${s.pc==null?'–':s.pc+'%'}</b><span>correct</span></div>
    <div><b>${s.akts?s.aktDone+'/'+s.akts:'–'}</b><span>mock AKTs</span></div>
   </div>
   <div class="mwbar" aria-label="${up}% of questions used"><i style="width:${up}%"></i></div>
   <div class="mwfoot"><span>${s.used.toLocaleString()} of ${s.qs.toLocaleString()} used${s.susp?` · <b>${s.susp} suspended</b>`:''}${ago?` · last test ${ago}`:''}</span><span class="mwgo">Open dashboard ›</span></div>
  </div>`}
function renderHub(){
  if(VP.v){VP.v.pause();VP.v=null}if(VC.v)VC.v.pause();mediaNone();clearInterval(tick);view='home';B=null;
  if(OWNER&&FBON)setTimeout(rptBadge,0);
  app.innerHTML=`
  <div class="bar top lgbar"><div class="brand">Med QBank<small>${MODS.length} modules · ${FULL_ORDER.length} lectures · ${ALL_FULL.length.toLocaleString()} questions</small></div><div class="spacer"></div>
   <button class="ibtn" data-act="theme" aria-label="Dark mode" title="Dark mode">${I.theme()}</button>
   ${OWNER&&FBON?'<button class="btn fbbtn" style="margin-right:6px" data-act="feedback" title="Error reports people have sent">Feedback<span class="fbbadge" hidden></span></button>':''}
   ${OWNER&&FBON?'<button class="btn" style="margin-right:6px" data-act="users" title="Everyone who has signed up to Med QBank">Users</button>':''}
   ${FBON?'<button class="btn" style="margin-right:6px" data-act="reportapp" title="Tell Ali about a problem with Med QBank">Report a problem</button>':''}
   <button class="btn" style="margin-right:6px" data-act="backup" title="Move your progress between copies of this site">Backup</button>
   <button class="ibtn" data-act="help" aria-label="Help">${I.help}</button></div>
  <div class="home lg hubp"><div class="homein">
   <div class="hubhead"><h1>Your modules</h1><p>Pick a module to open its dashboard. Your answers, tests and scores are kept for every module.</p></div>
   <div class="modgrid">${MODS.slice().reverse().map(hubWidget).join('')}</div>
  </div></div>`;
}
/* lecture/topic search: hides rows in place (no re-render), so typing never loses focus or scroll */
let lq='';
function applySearch(){
  const q=lq.trim().toLowerCase();
  document.querySelectorAll('details.lrow').forEach(d=>{
    const tops=[...d.querySelectorAll('.topics label')];
    if(!q){d.hidden=false;tops.forEach(t=>t.hidden=false);return}
    const lm=d.dataset.s.includes(q),tm=tops.filter(t=>t.dataset.t.includes(q));
    d.hidden=!lm&&!tm.length;
    tops.forEach(t=>t.hidden=!lm&&!tm.includes(t));
    if(tm.length&&!lm)d.open=true;
  });
}
function filtered(){
  const P=S.prefs;
  return ALL.filter(q=>!P.lectOff[q.l]&&!P.topicOff[q.l+'|'+q.t]&&(P.pool==='all'||(P.pool==='marked'?S.flags[q.id]:poolOf(q.id)===P.pool)));
}
function scoreOf(b){let c=0;scQs(b).forEach(x=>{if(isOk(x))c++});return c}
function testsTable(list){
  return `<div class="tblwrap"><table class="tests"><thead><tr><th>Test</th><th>Date</th><th>Mode</th><th>Questions</th><th>Score</th><th></th></tr></thead><tbody>${list.map(b=>{
    const sc=scoreOf(b),n=b.qs.length,ns=scQs(b).length,pc=ns?Math.round(sc/ns*100):0;
    return `<tr><td class="num">#${b.no}</td><td>${new Date(b.created).toLocaleDateString(undefined,{day:'numeric',month:'short'})} ${new Date(b.created).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'})}</td><td><span class="pill ${b.done?'':'sus'}">${b.done?(b.mode==='tutor'?'Tutor':'Timed'):'Suspended'}</span></td><td class="num">${n}</td>
    <td>${b.done?`<div style="display:flex;align-items:center;gap:8px"><div class="bar-meter"><i style="width:${pc}%"></i></div><span class="num">${pc}%</span></div>`:`<span class="hint">${b.qs.filter(x=>x.sel!=null).length} answered</span>`}</td>
    <td>${b.done?`<button class="linkb" data-review="${b.no}">Review</button><button class="linkb" data-results="${b.no}">Results</button>`:`<button class="linkb" data-resume="${b.no}">Resume</button>`}<button class="linkb rm" data-remove="${b.no}" title="Remove this test">Remove</button></td></tr>`}).join('')}</tbody></table></div>`;
}
function topicPerf(){
  const rows=[];ORDER.forEach(l=>topicsOf(l).forEach(t=>{const qs=ALL.filter(q=>q.l===l&&q.t===t);let used=0,cor=0;qs.forEach(q=>{const a=lastAttempt(q.id);if(a&&!EXQ(q.id)){used++;if(a.c)cor++}});rows.push({l,t,n:qs.length,used,cor})}));
  const any=rows.some(r=>r.used);
  if(!any)return '<p class="sub">Answer some questions to see which topics need work.</p>';
  return `<div class="tblwrap"><table class="tests"><thead><tr><th>Lecture</th><th>Topic</th><th>Used</th><th>Correct (latest attempt)</th></tr></thead><tbody>${rows.filter(r=>r.used).sort((a,b)=>a.cor/a.used-b.cor/b.used).map(r=>{const pc=Math.round(r.cor/r.used*100);return `<tr><td>${LECT[r.l].short}</td><td>${esc(r.t)}</td><td class="num">${r.used}/${r.n}</td><td><div style="display:flex;align-items:center;gap:8px"><div class="bar-meter"><i style="width:${pc}%;background:${pc<60?'var(--bad)':pc<80?'#e0a100':'var(--ok)'}"></i></div><span class="num">${pc}%</span></div></td></tr>`}).join('')}</tbody></table></div>`;
}

/* ================= TEST ================= */
function generate(){
  const n=Math.max(1,Math.min(parseInt($('#nq').value)||20,filtered().length));
  S.prefs.n=n;
  const picks=shuffle(filtered()).slice(0,n);
  S.seq=(S.seq||0)+1;
  B={no:S.seq,created:Date.now(),mode:S.prefs.mode,limit:S.prefs.mode==='timed'?n*90:null,elapsed:0,idx:0,done:false,
     qs:picks.map(q=>({id:q.id,order:shuffle([0,1,2,3,4]),sel:null,sub:false,t:0,strike:[],hl:null}))};
  S.blocks.push(B);save();openTest(B);
}
function openTest(b){savePage();B=b;view='test';qStart=Date.now();render();clearInterval(tick);tick=setInterval(onTick,1000)}
function onTick(){
  if(!B||B.done||view!=='test'||paused)return;
  B.elapsed+=1;const cur=B.qs[B.idx];if(!(B.mode==='tutor'&&cur.sub))cur.t+=1;
  const el=$('#tval');if(el)el.textContent=fmt(B.limit?B.limit-B.elapsed:B.elapsed);
  if(B.elapsed%5===0)save();
  if(B.limit&&B.elapsed>=B.limit){endBlock(true)}
}
let navOpen=false, paused=false;
const openL=new Set();
app.addEventListener('toggle',e=>{const d=e.target.closest&&e.target.closest('details.lrow');if(!d)return;const l=+d.dataset.l;d.open?openL.add(l):openL.delete(l)},true);
function revealed(x){return B.done||(B.mode==='tutor'&&x.sub)}
const SHOWN=new Set(),TRY={};   // review 'Hide answers': questions revealed this session, retry picks
function hidAns(x){return !!(B&&B.done&&S.prefs.hideAns&&!SHOWN.has(B.no+':'+x.id))}
let lastIdx=null;
/* lecture-video clip in the explanation pane (q.vd = [file, start, end, chapter], tools/vidlinks.py).
   The <video> element is kept across re-renders so the clip doesn't restart. */
const VC={id:null,el:null,v:null,z:0,free:false,playing:false};
const mmss=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const vdOf=q=>q.vd||(QB.av||{})[q.id];
// shared copies stream the same 720p videos from 4 GitHub Pages sites (served as real video, so Safari/iPad play them)
const vsrc=f=>{if(OWNER)return f;const n=f.split('/').pop();let h=0;for(const c of n)h+=c.charCodeAt(0);return`https://alihby-786.github.io/med-qbank-vid${h%4+1}/${n}`};
function vidSlot(q){return vdOf(q)?`<div id="vclip" data-q="${q.id}"></div>`:''}
function mountVid(){
  const slot=document.getElementById('vclip');
  if(!slot){if(VC.v)VC.v.pause();if(MEDIA_V===VC.v)mediaNone();return}
  const q=BY[+slot.dataset.q];
  if(VC.id!==q.id){
    if(VC.v)VC.v.pause();
    const [f,a,z,ch]=vdOf(q);
    const w=document.createElement('div');w.className='vclip';
    w.innerHTML=`<div class="vh">▶ <b>Lecture video</b> ${esc(ch)}<span>${mmss(a)}–${mmss(z)}</span></div><video playsinline preload="auto"></video><div class="vb"><button data-v="replay">↺ Replay clip</button><button data-v="free">Keep watching from here</button></div>`;
    const v=w.querySelector('video');vctl(v,(LECT[q.l]?LECT[q.l].short+': ':'')+ch);
    let mp=null;try{mp=localStorage.getItem('qb-vmute')}catch(e){}if(mp==='1')v.muted=true;   // remembered mute choice (per device)
    v.addEventListener('volumechange',()=>{const auto=VC.autoMute&&v.muted;VC.autoMute=false;if(auto)return;try{localStorage.setItem('qb-vmute',v.muted?'1':'0')}catch(e){}});
    v.src=vsrc(f)+'#t='+a;
    v.addEventListener('loadedmetadata',()=>{if(Math.abs(v.currentTime-a)>1)v.currentTime=a});
    v.addEventListener('timeupdate',()=>{if(!VC.free&&v.currentTime>=VC.z)v.pause()});
    v.addEventListener('play',()=>VC.playing=true);v.addEventListener('pause',()=>VC.playing=false);
    v.addEventListener('error',()=>{if(OWNER){w.remove();VC.id=null;return}v.replaceWith(Object.assign(document.createElement('div'),{className:'verr',textContent:'This clip needs an internet connection. It will play next time you are online.'}))});
    w.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;
      if(b.dataset.v==='fs'){const f=v.requestFullscreen||v.webkitRequestFullscreen;if(f)f.call(v).catch?.(()=>{v.webkitEnterFullscreen&&v.webkitEnterFullscreen()});else if(v.webkitEnterFullscreen)v.webkitEnterFullscreen();return}
      if(b.dataset.v==='replay'){VC.free=false;v.currentTime=a;v.play().catch(()=>{})}
      else{VC.free=true;v.play().catch(()=>{});b.remove()}});
    Object.assign(VC,{id:q.id,el:w,v,z,free:false,playing:true});
  }
  const wasPlaying=VC.playing;
  slot.appendChild(VC.el);
  if(wasPlaying&&VC.v.paused&&(VC.free||VC.v.currentTime<VC.z))VC.v.play().catch(()=>{if(!VC.v.muted){VC.autoMute=true;VC.v.muted=true}VC.v.play().catch(()=>{})});
}

function render(){
  document.body.classList.toggle('bauto',view==='test'&&!!B&&B.done&&B.mode==='timed');   // see the .bar.bottom CSS
  if(view!=='test'){if(VC.v)VC.v.pause();return}
  const keep={},same=lastIdx===B.idx;['.navcol','.qpane','.xpane .xinner','.xpane'].forEach(k=>{const el=document.querySelector(k);if(el&&(k==='.navcol'||same))keep[k]=el.scrollTop});
  _render();lastIdx=B.idx;mountVid();
  for(const k in keep){const el=document.querySelector(k);if(el)el.scrollTop=keep[k]}
  if(!('.navcol' in keep)){const c=document.querySelector('.navcol .cur');if(c)c.scrollIntoView({block:'nearest'})}
}
function _render(){
  const x=B.qs[B.idx],q=BY[x.id],hid=hidAns(x),rev=revealed(x)&&!hid,n=B.qs.length,tk=B.no+':'+x.id,tr=TRY[tk];
  const corrPos=x.order.indexOf(0);
  const vsa=isVSA(q), gd=isOk(x);
  const choices=vsa?'':x.order.map((oi,pos)=>{
    const sel=hid?tr===pos:x.sel===pos, st=!hid&&x.strike.includes(pos);
    let mk='';if(rev){if(oi===0)mk='<span class="mk ok">✓</span>';else if(sel)mk='<span class="mk bad">✗</span>';else if(tr===pos)mk='<span class="mk bad" title="Your retry">✗</span>'}
    return `<div class="choice ${sel?'sel':''} ${st?'strike':''} ${rev||(B.done&&!hid)?'locked':''}" data-pos="${pos}" role="radio" aria-checked="${sel}" tabindex="0">
      <span>${mk}</span><span class="radio"></span><span class="txt">${LET[pos]}. ${q.o[oi]}</span></div>`}).join('');
  let strip='';
  if(rev){
    const h=S.hist[q.id]||[];const att=h.length,ok=h.filter(a=>a.c).length;
    const om=x.sel==null, good=isOk(x);
    strip=`<div class="statstrip ${om?'om':good?'':'bad'}"><div class="res">${om?'Omitted':good?'Correct':'Incorrect'}</div>
     <div class="stat">${I.bars}<div>${att?Math.round(ok/att*100):0}%<small>Your accuracy (${att} attempt${att===1?'':'s'})</small></div></div>
     <div class="stat">${I.clock}<div>${fmtMS(x.t)}<small>Time spent</small></div></div>
     <div class="stat">${I.cal}<div>${LECT[q.l].code}<small>${esc(q.t)}</small></div></div></div>`;
  }
  const expl=rev?`<div class="xpane"><div class="tabs"><span class="tab">Explanation</span></div><div class="xinner">
     ${vidSlot(q)}
     ${q.f?`<figure><img src="${(window.QB_BASE||'')+LECT[q.l].fig}/${q.f}.jpg" loading="lazy" alt="Slide figure from ${LECT[q.l].code}"><figcaption>Slide figure · ${LECT[q.l].code}, ${LECT[q.l].title}</figcaption></figure>`:''}
     ${q.ft?`<div class="tf"><p><b>Correct answer: ${vsa?q.a[0]:LET[corrPos]+'. '+q.o[0]}</b></p>${ebul(q)}${anl(q)}${dia(q.d)}
     ${vsa?'':`<h4 style="margin:14px 0 4px">Why not the others?</h4><ul class="chs">${x.order.map((oi,pos)=>oi===0?'':`<li><div class="ch"><span class="lt">${LET[pos]} ✗</span><b>${q.o[oi]}</b></div><div class="rs">${q.w[oi-1]}</div></li>`).join('')}</ul>`}</div>`:`<p><b>Correct answer: ${vsa?q.a[0]:LET[corrPos]+'.'}</b> ${q.e}</p>
     ${vsa?'':`<ul class="why">${x.order.map((oi,pos)=>oi===0?'':`<li><b>(Choice ${LET[pos]})</b> ${q.o[oi]}: ${q.w[oi-1]}</li>`).join('')}</ul>`}`}
     ${q.ft?`<div class="aktmeta">Overview: <b>${esc(q.ov)}</b> ${q.ft.map(t=>`<span class="ftchip" style="--c:${FTC[t]||'#888'}">${t}</span>`).join('')}</div>`:''}
     <div class="obj"><h4>Educational objective:</h4>${q.k}</div>
     ${q.x?`<div class="rn"><h4>Read more:</h4><ul><li><a href="${q.x[1]}" target="_blank" rel="noopener">${esc(q.x[0])}: ${esc(q.x[2])}</a></li></ul></div>`:''}
     ${rnBox(q)}
     <div class="src">${LECT[q.l].code} · ${LECT[q.l].title} (${LECT[q.l].by}) · ${esc(q.t)}</div></div></div>`:'';
  let navRev=false;
  const nav=navOpen?`<div class="navcol" role="navigation" aria-label="Questions"><div class="navcard"><h3>Question navigator</h3><div class="navgrid">${B.qs.map((y,i)=>{
     let cls='',st='not answered';const r=revealed(y)&&!hidAns(y);
     if(r&&y.sel!=null){navRev=true;cls=isOk(y)?'r-ok':'r-bad';st=isOk(y)?'correct':'incorrect'}else if(y.sel!=null){cls='ans';st='answered'}
     const fl=S.flags[y.id];
     return `<button data-go="${i}" class="${i===B.idx?'cur':''} ${cls} ${fl?'fl':''}" aria-label="Question ${i+1}, ${st}${fl?', flagged':''}"${i===B.idx?' aria-current="true"':''}>${i+1}</button>`}).join('')}</div>
     <p class="navkey">Teal = answered · Orange underline = flagged${navRev?' · Green = correct · Red = incorrect':''}</p>
     <button class="navsubmit" data-act="${B.done?'results':'end'}">${B.done?'View results':'Review and submit'}</button></div></div>`:'';
  const tl=B.limit?'Block Time Remaining':'Block Time Elapsed';
  const tv=B.done?fmt(B.elapsed):fmt(B.limit?B.limit-B.elapsed:B.elapsed);
  app.innerHTML=`
  <div class="bar top">
   <button class="ibtn" data-act="nav" aria-label="Question list">${I.menu}</button>
   <div class="item-meta">${B.akt?`${aktName(B.akt)} · `:''}Item ${B.idx+1} of ${n}<br>Question Id: ${q.id}</div>
   <div class="markbox ${S.flags[q.id]?'on':''}" data-act="flag" role="checkbox" aria-checked="${!!S.flags[q.id]}" tabindex="0" title="Mark (M)"><span class="chk"></span>${I.flag(!!S.flags[q.id])}<small class="hide-sm" style="font-size:11px">Mark</small></div>
   <div class="navarrows"><button class="ibtn" data-act="prev" aria-label="Previous" ${B.idx===0?'disabled style="opacity:.4"':''}>${I.prev}<small>Previous</small></button><button class="ibtn" data-act="next" aria-label="Next" ${B.idx===n-1?'disabled style="opacity:.4"':''}>${I.next}<small>Next</small></button></div>
   ${B.done?`<button class="ibtn ${S.prefs.hideAns?'on':''}" data-act="hideans" aria-pressed="${!!S.prefs.hideAns}" title="Hide the correct answers while reviewing">${S.prefs.hideAns?'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><small>Show answers</small>':'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l18 18M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7c1.9 0 3.6-.6 5-1.5"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg><small>Hide answers</small>'}</button>`:''}
   ${B.akt?'':`<button class="ibtn ${EXQ(q.id)?'on':''}" data-act="exq" aria-pressed="${EXQ(q.id)}" title="${EXQ(q.id)?'This question is left out of your scores. Press to count it again':'Leave this question out of your scores (it stays in your tests and review)'}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/>${EXQ(q.id)?'<path d="M8 12h8"/>':'<path d="M5.6 5.6l12.8 12.8"/>'}</svg><small class="hide-sm">${EXQ(q.id)?'Count in score':'Exclude from score'}</small></button>`}
   <button class="ibtn" data-act="report" aria-label="Report a problem with this question" title="Report a problem with this question">${I.report}<small class="hide-sm">Report</small></button>
   <button class="ibtn hide-sm" data-act="help" aria-label="Help">${I.help}<small>Tutorial</small></button>
   <button class="ibtn" data-act="ref" aria-label="Reference values">${I.lab}<small class="hide-sm">Lab Values</small></button>
   <button class="ibtn" data-act="notes" aria-label="Notes">${I.notes}<small class="hide-sm">Notes</small></button>
   <button class="ibtn hide-sm" data-act="calc" aria-label="Calculator">${I.calc}<small>Calculator</small></button>
   <button class="ibtn" data-act="theme" aria-label="Dark mode" title="Dark mode">${I.theme()}<small class="hide-sm">Theme</small></button>
  </div>
  <div class="body ${rev?'split':''}">${nav}
   <div class="qpane"><div class="qinner">${AR.has(q.id)?'<div class="ar">FUCK ARUSH</div>':''}
     <div class="stem" id="stem">${x.hl||q.s}</div>
     ${q.img?`<figure class="qimg"><img data-pic="${q.img.src}" src="${QB.pics[q.img.src]||''}" alt="Question image"><figcaption>${q.img.cap||''}</figcaption></figure>`:''}
     ${q.qf&&!q.img?`<figure class="qimg"><img src="${(window.QB_BASE||'')+LECT[q.l].fig}/${q.qf}.jpg" alt="Question figure"><figcaption>Figure for this question</figcaption></figure>`:''}
     ${vsa?`<div class="vsabox"><label for="vsa">Very short answer: type a word or short phrase</label>
       <div class="vsarow"><input id="vsa" class="vsa ${rev?(gd?'okb':'badb'):''}" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" value="${hid?'':esc(x.ans||'')}" ${rev?'readonly':''} placeholder="${hid?'Try again: type your answer':'Your answer'}">${rev?`<span class="mk ${gd?'ok':'bad'}">${gd?'✓':'✗'}</span>`:''}</div>
       ${rev?`<p class="vsaans">Accepted answer: <b>${q.a[0]}</b>${q.a.length>1?` <span class="hint">(also: ${q.a.slice(1).join(', ')})</span>`:''}</p>${x.sel!=null&&!gd?'<button class="linkb" data-act="iwasright">I was right, count it as correct</button>':''}${x.ov===true?'<button class="linkb" data-act="undoright">Undo: mark as incorrect</button>':''}`:''}</div>`:`<div class="choices" role="radiogroup">${choices}</div>`}
     ${B.mode==='tutor'&&!x.sub&&!B.done?`<button class="submit" data-act="submit" ${x.sel==null?'disabled':''}>Submit</button>`:''}
     ${hid?`<button class="submit" data-act="reveal">${tr!=null||vsa?'Check answer':'Show answer'}</button><p class="hint" style="margin-top:8px">Answers are hidden. Pick an answer, then check it. Turn this off with <b>Show answers</b> at the top.</p>`:''}
     ${!hid&&B.done&&tr!=null&&vsa?`<p class="hint" style="margin:6px 0 0">Your retry: <b>${esc(String(tr))}</b></p>`:''}
     ${!hid&&B.done&&tr!=null&&!vsa?`<p class="hint" style="margin:6px 0 0">Your retry: <b>${LET[tr]}</b> ${x.order[tr]===0?'✓ correct':'✗ incorrect'}</p>`:''}
     ${strip}
   </div></div>${expl}
  </div>
  <div class="bar bottom">
   <div class="timer">${B.done?'Review Mode · Time Used':tl}: <span id="tval">${tv}</span><br>${B.done?'':(B.mode==='tutor'?'TUTOR':'TIMED')+' MODE'}</div>
   <div class="spacer"></div>
   <button class="ibtn" data-act="ref2" aria-label="Lecture reference">${I.book}<small>Reference</small></button>
   ${B.done?'':`<button class="ibtn" data-act="suspend" aria-label="Suspend">${I.pause}<small>Suspend</small></button>`}
   <button class="ibtn" data-act="${B.done?'results':'end'}" aria-label="${B.done?'Results':'End block'}">${I.stop}<small>${B.done?'Results':'End Block'}</small></button>
  </div>`;
}
function go(i){if(i<0||i>=B.qs.length)return;B.idx=i;save();render();const p=document.querySelector('.qpane');if(p)p.scrollTop=0;
  /* an open Notes panel follows the question on screen (it used to keep the old question's id, so a note could land on the wrong question) */
  const np=document.getElementById('notes');if(np){const l=np.style.left,t=np.style.top;np.remove();const n=openNotes(1);if(n){n.style.left=l;n.style.top=t}}}
function choose(pos){const x=B.qs[B.idx];if(revealed(x))return;x.sel=x.sel===pos&&B.mode==='timed'?null:pos;x.strike=x.strike.filter(p=>p!==pos);save();render()}
function record(x){(S.hist[x.id]=S.hist[x.id]||[]).push({c:isOk(x),om:x.sel==null,t:x.t,ts:Date.now(),b:B&&B.created})}
/* remove a test and every answer it added to progress (answers are matched by test tag, or for older answers by time + time spent) */
function removeBlock(no,keep){const b=S.blocks.find(x=>x.no==no);if(!b)return;if(keep){S.blocks=S.blocks.filter(x=>x!==b);save();return renderHome()}const end=b.done?(b.created+(b.elapsed||0)*1000+864e5*30):Infinity;
  b.qs.forEach(x=>{const h=S.hist[x.id];if(!h)return;let i=h.findIndex(a=>a.b===b.created);
    if(i<0){let best=1e9;h.forEach((a,j)=>{if(a.b==null&&a.ts>=b.created&&a.ts<=end){const d=Math.abs((a.t||0)-(x.t||0));if(d<best){best=d;i=j}}})}
    if(i>=0){h.splice(i,1);if(!h.length)delete S.hist[x.id]}});
  S.blocks=S.blocks.filter(x=>x!==b);save();renderHome()}
function submit(){const x=B.qs[B.idx];if(x.sel==null||x.sub)return;x.sub=true;record(x);save();render()}
function endBlock(auto){
  B.qs.forEach(x=>{if(!(B.mode==='tutor'&&x.sub))record(x);x.sub=true});
  B.done=true;B.idx=0;save();clearInterval(tick);closePops();B.akt?renderAKT(B,auto):renderResults(B,auto);
}

/* ================= AKT (mock Applied Knowledge Tests) ================= */
const STD=52, SEM=3.6, PASS=STD+SEM, DIST=STD+25, MERIT=DIST-5;   // overall: pass = standard set + 1 SEM; distinction = standard set + 25; merit = within 5% of distinction
const FTR=[['Biomedicine',47,51,9],['Anatomy',27,52,12],['Pathology',23,52,14],['Physiology',13,53,14],['Pharma & Therapeutics',12,52,18],['Person & Pop Health',10,51,22],['Human Behaviour',9,51,25]];   // cohort rubric: items, standard set %, 1.64×SEM %
const FTC={'Biomedicine':'#0a84ff','Anatomy':'#ff9f0a','Pathology':'#ff453a','Physiology':'#30d158','Pharma & Therapeutics':'#bf5af2','Person & Pop Health':'#64d2ff','Human Behaviour':'#ffd60a'};
const aktBlocks=n=>S.blocks.filter(b=>b.akt===n);
function aktGrade(pc){return pc>=DIST?['Distinction','#30d158']:pc>=MERIT?['Merit','#64d2ff']:pc>=PASS?['Pass','#30d158']:['Fail','#ff453a']}
const aktGroups=()=>{const g={};AKT.exams.forEach((x,i)=>{if(x){const m=AKT.meta[i].mod;if(PRIV.includes(m)||(MOD&&m!==MOD))return;(g[m]=g[m]||[]).push(i+1)}});return Object.entries(g).reverse()};   // [[module, [exam numbers]]], newest module first
function aktCard(){
  if(MOD&&MOD!=='FHD'&&!aktGroups().length)return `<div class="card"><h2>AKT</h2><p class="sub">${esc(MOD)} mock Applied Knowledge Tests will appear here once every ${esc(MOD)} lecture is in the bank. Until then, every ${esc(MOD)} question is in the normal bank below.</p></div>`;
  if(!aktGroups().length)return '';
  return `<div class="card"><h2>AKT</h2><p class="sub">${aktGroups().length>1?'Full mock Applied Knowledge Tests for each module (newest first)':'Eleven full mock Applied Knowledge Tests'}: 120 new, harder questions each (single best answer and very short answer), about 3 hours (90 seconds per question), exam conditions. These questions never appear in normal tests. Feedback by fundamental track, pass mark and every question when you finish.</p>
   ${aktGroups().map(([m,ns])=>`${aktGroups().length>1?`<div class="mhead"><b>${esc(m)}</b><span class="lmeta">${ns.length} mock AKTs</span></div>`:''}<div class="aktgrid">${ns.map(n=>{const bl=aktBlocks(n),cur=bl.find(b=>!b.done),last=bl.filter(b=>b.done).pop();
     let st='Not started',gr='';if(cur)st=`In progress · ${cur.qs.filter(x=>x.sel!=null).length}/${cur.qs.length} answered · ${fmt(cur.limit-cur.elapsed).slice(0,5)} left`;else if(last){const pc=scoreOf(last)/last.qs.length*100,g=aktGrade(pc);st=`${Math.round(pc)}% · ${new Date(last.created).toLocaleDateString(undefined,{day:'numeric',month:'short'})}`;gr=`<span class="gr" style="color:${g[1]}">${g[0]}</span>`}
     return `<div class="akttile"><b>${aktName(n)}</b><span class="st">${st}</span>${gr}<div class="acts">${cur?`<button class="btn pri" data-aktgo="${n}">Resume</button>`:last?`<button class="btn pri" data-aktres="${last.no}">Feedback</button><button class="btn" data-aktgo="${n}">Retake</button>`:`<button class="btn pri" data-aktgo="${n}">Start</button>`}</div></div>`}).join('')}</div>`).join('')}</div>`;
}
/* ---------- video controls, keyboard and media keys (Ali, 4 Dec 2026) ----------
   * our own bar sits below the picture, so nothing covers the slide text
   * keys: Space/K play-pause, ←/J back 10 s, →/L forward 10 s, M mute, F full screen (library page); J/K/L in a question's clip
   * Mac media keys (play/pause, ⏪ ⏩): in the Mac app the native side (app/main.swift) becomes "Now Playing" only while a video is
     open, and passes the keys here (window.qbMedia), so they stop toggling Spotify; leaving the video hands the keys back.
     Videos never pause or duck other apps' audio. */
const IC={play:'<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg>',pause:'<svg viewBox="0 0 24 24"><path d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z"/></svg>',
  vol:'<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z"/></svg>',
  mute:'<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zm16.6.4-1.4-1.4L17 10.2 14.8 8l-1.4 1.4 2.2 2.2-2.2 2.2 1.4 1.4 2.2-2.2 2.2 2.2 1.4-1.4-2.2-2.2z"/></svg>',
  fs:'<svg viewBox="0 0 24 24"><path d="M4 9V4h5v2H6v3zm11-5h5v5h-2V6h-3zM6 15v3h3v2H4v-5zm12 3v-3h2v5h-5v-2z"/></svg>'};
const natMedia=()=>window.webkit&&webkit.messageHandlers&&webkit.messageHandlers.media;
// Spotify paused itself whenever a video started (logs 4 Dec 2026): the page's sound took over the Mac's audio. "ambient" =
// the web Audio Session API's mix-with-others mode, so lecture videos play on top of your music instead of stopping it.
try{if(navigator.audioSession)navigator.audioSession.type='ambient'}catch(e){}
let MEDIA_V=null,MEDIA_T='',mediaLast=0;
function mediaReport(v,title){
  if(v){MEDIA_V=v;MEDIA_T=title||MEDIA_T}
  const cur=MEDIA_V&&MEDIA_V.isConnected?MEDIA_V:null;if(!cur)MEDIA_V=null;
  const st=!cur?'none':cur.paused?'paused':'playing';
  try{const n=natMedia();if(n)n.postMessage(JSON.stringify({s:st,t:MEDIA_T,d:cur&&isFinite(cur.duration)?cur.duration:0,p:cur?cur.currentTime:0,r:cur?cur.playbackRate:1,as:navigator.audioSession?navigator.audioSession.type:'none'}))}catch(e){}
  if(!natMedia()&&'mediaSession' in navigator){const ms=navigator.mediaSession;
    try{ms.playbackState=st;if(cur)ms.metadata=new MediaMetadata({title:MEDIA_T,artist:'Med QBank'})}catch(e){}}
}
function mediaNone(){if(MEDIA_V){MEDIA_V=null;mediaReport()}try{const n=natAudio();if(n)n.postMessage(JSON.stringify({op:'stop'}))}catch(e){}}
/* Mac app: Spotify pauses itself whenever another app becomes the Mac's "Now Playing", and WebKit makes any video with sound
   Now Playing. So in the app the <video> itself stays muted (never Now Playing) and app/main.swift plays its sound with a native
   player kept in step with the picture (play, pause, seek, speed, mute, buffering). v.muted still reads/writes the wanted state. */
const natAudio=()=>window.webkit&&webkit.messageHandlers&&webkit.messageHandlers.naudio;
let naSeq=0;
function nativeAudio(v){
  const n=natAudio();if(!n||v._na)return;v._na='v'+(++naSeq);
  const D=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'muted');let want=D.get.call(v);D.set.call(v,true);
  Object.defineProperty(v,'muted',{configurable:true,get(){return want},set(x){x=!!x;if(x===want)return;want=x;v.dispatchEvent(new Event('volumechange'));send()}});
  const src=()=>{try{const u=new URL(v.currentSrc||v.src,location.href);u.hash='';return u.href}catch(e){return ''}};
  const send=()=>{try{n.postMessage(JSON.stringify({op:'sync',id:v._na,src:src(),t:v.currentTime,playing:!v.paused&&!v.ended&&v.readyState>=3,rate:v.playbackRate,muted:want,vol:v.volume}))}catch(e){}};
  ['play','playing','pause','seeked','seeking','ratechange','ended','waiting','canplay','volumechange'].forEach(e=>v.addEventListener(e,send));
  let last=0;v.addEventListener('timeupdate',()=>{const t=Date.now();if(t-last>1000){last=t;send()}});
}
function vSeek(v,d){if(!v)return;v.currentTime=Math.max(0,Math.min((v.duration||1e9)-0.2,v.currentTime+d))}
function vToggle(v){if(!v)return;if(v.paused)v.play().catch(()=>{});else v.pause()}
function vFull(w){const d=document;if(d.fullscreenElement||d.webkitFullscreenElement){(d.exitFullscreen||d.webkitExitFullscreen).call(d);return}
  const f=w.requestFullscreen||w.webkitRequestFullscreen;if(f){const r=f.call(w);if(r&&r.catch)r.catch(()=>{const v=w.querySelector('video');v&&v.webkitEnterFullscreen&&v.webkitEnterFullscreen()})}
  else{const v=w.querySelector('video');v&&v.webkitEnterFullscreen&&v.webkitEnterFullscreen()}}
window.qbMedia=c=>{const v=MEDIA_V&&MEDIA_V.isConnected?MEDIA_V:null;if(!v)return;const now=Date.now();if(now-mediaLast<250)return;mediaLast=now;   // (one key press can arrive twice)
  if(c==='toggle')vToggle(v);else if(c==='play')v.play().catch(()=>{});else if(c==='pause')v.pause();else if(c==='fwd')vSeek(v,10);else if(c==='back')vSeek(v,-10)};
if('mediaSession' in navigator&&!natMedia()){const ms=navigator.mediaSession,h=(a,f)=>{try{ms.setActionHandler(a,f)}catch(e){}};
  h('play',()=>qbMedia('play'));h('pause',()=>qbMedia('pause'));h('seekforward',()=>qbMedia('fwd'));h('seekbackward',()=>qbMedia('back'));
  h('nexttrack',()=>qbMedia('fwd'));h('previoustrack',()=>qbMedia('back'));h('seekto',d=>{if(MEDIA_V&&d.seekTime!=null)MEDIA_V.currentTime=d.seekTime})}
// wrap a <video> in .vwrap with our control bar underneath; returns the wrapper
function vctl(v,title,o={}){
  v.removeAttribute('controls');nativeAudio(v);
  const w=document.createElement('div');w.className='vwrap';v.replaceWith(w);w.appendChild(v);
  const bar=document.createElement('div');bar.className='vctl';
  bar.innerHTML=`<button data-c="play" title="Play / pause (Space or K)">${IC.play}</button><button data-c="back" title="Back 10 seconds (← or J)">−10</button><button data-c="fwd" title="Forward 10 seconds (→ or L)">+10</button>
   <span class="tm">0:00 / 0:00</span><input type="range" class="sk" min="0" max="1000" step="1" value="0" aria-label="Position in the video">
   <span class="vvol"><button data-c="mute" title="Mute (M)">${v.muted?IC.mute:IC.vol}</button><input type="range" class="vl" min="0" max="100" step="1" value="100" title="Volume" aria-label="Volume"></span>${o.speed?`<select data-c="rate" title="Speed" aria-label="Speed">${[0.75,1,1.25,1.5,1.75,2].map(r=>`<option value="${r}">${r}×</option>`).join('')}</select>`:''}
   <button data-c="fs" title="Full screen (F)">${IC.fs}</button>`;
  w.appendChild(bar);
  const sk=bar.querySelector('.sk'),tm=bar.querySelector('.tm'),pb=bar.querySelector('[data-c=play]'),mb=bar.querySelector('[data-c=mute]');let drag=false;
  const upd=()=>{const d=isFinite(v.duration)?v.duration:0;tm.textContent=mmss(v.currentTime)+' / '+mmss(d);if(!drag&&d)sk.value=Math.round(v.currentTime/d*1000)};
  v.addEventListener('timeupdate',upd);v.addEventListener('loadedmetadata',upd);v.addEventListener('durationchange',upd);
  const st=()=>{pb.innerHTML=v.paused?IC.play:IC.pause;mediaReport(v,title)};
  ['play','pause','ended','ratechange','seeked'].forEach(e=>v.addEventListener(e,st));
  // volume slider (Ali, 5 Dec 2026): drag to set the loudness; the level is remembered on this device for every video
  const vl=bar.querySelector('.vl');
  {let sv=null;try{sv=localStorage.getItem('qb-vvol')}catch(e){}if(sv!=null&&isFinite(+sv))v.volume=Math.max(0,Math.min(1,+sv))}
  const vupd=()=>{const off=v.muted||v.volume===0;mb.innerHTML=off?IC.mute:IC.vol;vl.value=off?0:Math.round(v.volume*100);vl.style.setProperty('--p',vl.value+'%')};
  v.addEventListener('volumechange',vupd);vupd();
  vl.addEventListener('input',()=>{const x=+vl.value/100;if(x>0){v.volume=x;if(v.muted)v.muted=false;try{localStorage.setItem('qb-vvol',String(x))}catch(e){}}else v.muted=true;vupd()});
  vl.addEventListener('change',()=>vl.blur());
  sk.addEventListener('input',()=>{drag=true;const d=v.duration;if(d){v.currentTime=sk.value/1000*d;tm.textContent=mmss(v.currentTime)+' / '+mmss(d)}});
  sk.addEventListener('change',()=>{drag=false});
  v.addEventListener('click',()=>vToggle(v));v.addEventListener('dblclick',()=>vFull(w));
  bar.addEventListener('click',e=>{const b=e.target.closest('button[data-c]');if(!b)return;e.stopPropagation();const c=b.dataset.c;
    if(c==='play')vToggle(v);else if(c==='back')vSeek(v,-10);else if(c==='fwd')vSeek(v,10);else if(c==='mute'){if(v.muted||v.volume===0){if(v.volume<0.05)v.volume=0.5;v.muted=false}else v.muted=true}else if(c==='fs')vFull(w);b.blur()});
  const rs=bar.querySelector('[data-c=rate]');if(rs){rs.value=String(v.playbackRate||1);rs.addEventListener('change',()=>{v.playbackRate=+rs.value;o.onRate&&o.onRate(+rs.value);rs.blur()})}
  let idle=null;const wake=()=>{w.classList.remove('idle');clearTimeout(idle);idle=setTimeout(()=>{if(!v.paused)w.classList.add('idle')},2000)};
  w.addEventListener('mousemove',wake);v.addEventListener('pause',()=>w.classList.remove('idle'));v.addEventListener('play',wake);
  return w;
}
// keyboard: library player (Space/K, ←/J, →/L, M, F); a question's clip (J/K/L only: arrows and M already move/mark questions there)
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||document.querySelector('.scrim,.modal'))return;
  if(e.target.closest&&e.target.closest('textarea,input:not([type=range]),select,[contenteditable]'))return;
  const k=e.key.toLowerCase();let v=null,lib=false;
  if(view==='videos'&&VP.v&&VP.v.isConnected){v=VP.v;lib=true}else if(view==='test'&&VC.v&&VC.v.isConnected&&document.getElementById('vclip'))v=VC.v;
  if(!v)return;
  const act=lib?{' ':'t','k':'t','arrowleft':'b','j':'b','arrowright':'f','l':'f','m':'m','f':'s','arrowup':'u','arrowdown':'d'}[k]:{'k':'t','j':'b','l':'f'}[k];
  if(!act)return;e.preventDefault();e.stopPropagation();
  if(act==='t')vToggle(v);else if(act==='b')vSeek(v,-10);else if(act==='f')vSeek(v,10);else if(act==='m')v.muted=!v.muted;else if(act==='s')vFull(v.closest('.vwrap')||v);
  else if(act==='u'||act==='d'){const x=Math.max(0,Math.min(1,Math.round((v.muted?0:v.volume)*10+(act==='u'?1:-1))/10));if(x>0){v.volume=x;v.muted=false;try{localStorage.setItem('qb-vvol',String(x))}catch(_){}}else v.muted=true}
},true);
/* ---------- Video library (Ali, Dec 2026) ---------- */
const VL=((QB.vids&&QB.vids.list)||[]).filter(x=>x.k.some(k=>LECT[k]&&pubL(k))).sort((a,b)=>FULL_ORDER.indexOf(a.k[0])-FULL_ORDER.indexOf(b.k[0])), VLK={};VL.forEach(x=>x.k.forEach(k=>{if(LECT[k]&&pubL(k))VLK[k]=x}));
const VP={v:null,f:null,data:null,q:''};
const vposAll=()=>{try{return JSON.parse(localStorage.getItem('qb-vpos')||'{}')}catch(e){return{}}};
const vposSet=(f,o)=>{try{const a=vposAll();a[f]=Object.assign(a[f]||{},o);localStorage.setItem('qb-vpos',JSON.stringify(a));localStorage.setItem('qb-vlast',f)}catch(e){}};
const vlast=()=>{try{return localStorage.getItem('qb-vlast')}catch(e){return null}};
const vTitle=x=>x.k.filter(k=>LECT[k]).map(k=>LECT[k].short).filter((t,i,a)=>a.indexOf(t)===i).join(' + ');
const vCode=x=>x.k.filter(k=>LECT[k]).map(k=>LECT[k].code).join(' + ');
const vBy=x=>[...new Set(x.k.filter(k=>LECT[k]).map(k=>LECT[k].by).filter(Boolean))].join(', ');
const vPct=x=>{const p=vposAll()[x.f];return p?Math.min(100,Math.round((p.m||p.t||0)/x.d*100)):0};
function loadVidData(cb){if(VP.data)return cb();const s=document.createElement('script');s.src='data/VIDS.js?v='+QB.vids.v;s.charset='utf-8';
  s.onload=()=>{VP.data={};(QB.vidData||[]).forEach(x=>VP.data[x.f]=x);cb()};s.onerror=()=>{VP.data={};cb()};document.head.appendChild(s)}
function vidCard(){
  const ML=VL.filter(x=>!MOD||modOf(x.k[0])===MOD);
  if(!ML.length)return '';
  const lf=vlast(),lx=ML.find(x=>x.f===lf),p=lx&&vposAll()[lf];
  return `<div class="card"><h2>Lecture videos</h2><p class="sub">${ML.length} explainer video${ML.length===1?'':'s'} covering every lecture, with chapters you can jump between. Each video remembers where you stopped.</p>
   ${ML.length<=12?`<div class="gdgrid">${ML.map(x=>{const pc=vPct(x);return `<button class="gdtile vdtile" data-vopen="${esc(x.f)}"><span class="gdth" style="background-image:url(${x.p||''})"><em>${mmss(x.d)}</em>${pc?`<i style="width:${pc}%"></i>`:''}</span><span class="tx"><b>${esc(vTitle(x))}</b><span>${esc(vCode(x))} · ${mmss(x.d)}${pc?' · '+(pc>=95?'watched':pc+'% watched'):''}</span></span></button>`}).join('')}</div>`:''}
   <div class="vcont"><button class="btn pri" data-vlib="1">Open video library</button>${lx&&p&&p.t>5?`<button class="btn" data-vopen="${esc(lx.f)}">▶ Continue: ${esc(vTitle(lx))} (${mmss(p.t)} of ${mmss(lx.d)})</button>`:''}</div></div>`}
const MVL=()=>VL.filter(x=>!MOD||modOf(x.k[0])===MOD);   // each module's dashboard and video library shows only its own videos
function vTiles(){
  const q=VP.q.toLowerCase(),show=x=>!q||(vCode(x)+' '+vTitle(x)+' '+vBy(x)).toLowerCase().includes(q);
  const groups=[...new Set(MVL().map(x=>modOf(x.k[0])))].reverse();
  return groups.map(m=>{const xs=MVL().filter(x=>modOf(x.k[0])===m&&show(x));if(!xs.length)return '';
    return `${groups.length>1?`<div class="mhead"><b>${esc(m)}</b><span class="lmeta">${xs.length} videos</span></div>`:''}<div class="vgrid">${xs.map(x=>{const d=VP.data&&VP.data[x.f],pc=vPct(x);
      return `<button class="vtile ${VP.f===x.f?'cur':''}" data-vopen="${esc(x.f)}"><div class="th" style="${d&&d.p?`background-image:url(${d.p})`:''}"><span class="du">${mmss(x.d)}</span>${pc?`<span class="pg" style="width:${pc}%"></span>`:''}</div>
       <div class="tx"><b>${esc(vTitle(x))}</b><span>${esc(vCode(x))}${vBy(x)?' · '+esc(vBy(x)):''}</span>${pc?`<span>${pc>=95?'Watched':pc+'% watched'}</span>`:''}</div></button>`}).join('')}</div>`}).join('')||'<p class="sub" style="margin-top:14px">No videos match.</p>'}
function renderVideos(f,at){
  if(VC.v)VC.v.pause();if(VP.v)VP.v.pause();mediaNone();
  clearInterval(tick);view='videos';B=null;VP.f=f||null;VP.v=null;
  loadVidData(()=>{
    const x=MVL().find(y=>y.f===VP.f),d=x&&VP.data[x.f];
    app.innerHTML=`<div class="bar top lgbar${MOD?" mt-"+MOD.toLowerCase():""}"><div class="brand">Med QBank<small>${MOD?esc(MOD)+" · ":""}Lecture videos · ${MVL().length} video${MVL().length===1?"":"s"}</small></div><div class="spacer"></div>
     <button class="ibtn" data-act="theme" aria-label="Dark mode" title="Dark mode">${I.theme()}</button><button class="btn" data-act="home">‹ Dashboard</button></div>
     <div class="home lg${MOD?" mt-"+MOD.toLowerCase():""}"><div class="homein">
     ${x?`<div class="card"><h2>${esc(vTitle(x))}</h2><p class="sub">${esc(vCode(x))}${vBy(x)?' · '+esc(vBy(x)):''} · ${mmss(x.d)}</p>
       <div class="vplay"><div><video id="vplayer" playsinline preload="metadata"></video>
        <div class="vkeys">Keys: <kbd>Space</kbd> or <kbd>K</kbd> play/pause · <kbd>←</kbd> <kbd>→</kbd> or <kbd>J</kbd> <kbd>L</kbd> 10 seconds · <kbd>↑</kbd> <kbd>↓</kbd> volume · <kbd>M</kbd> mute · <kbd>F</kbd> full screen · your Mac's ⏯ key works too</div>
        <div class="vbar"><div class="spacer"></div>${(()=>{const i=MVL().indexOf(x);return (i>0?`<button class="btn" data-vopen="${esc(MVL()[i-1].f)}">‹ Previous video</button>`:'')+(i<MVL().length-1?`<button class="btn" data-vopen="${esc(MVL()[i+1].f)}">Next video ›</button>`:'')})()}</div></div>
        <div class="vchs" id="vchs">${d&&d.ch.length?d.ch.map(([t,c])=>`<button data-vch="${t}"><i>${mmss(t)}</i><span>${esc(c)}</span></button>`).join(''):'<p class="sub" style="padding:10px">No chapters.</p>'}</div></div></div>`:''}
     <div class="card"><h2>${x?'All videos':'Lecture videos'}</h2><p class="sub">Pick a lecture to watch its explainer video. The red bar shows how much you have watched.</p>
      <div class="vbar"><input class="vsearch" id="vsearch" type="search" placeholder="Search videos…" value="${esc(VP.q)}" autocomplete="off" aria-label="Search videos"></div>
      <div id="vtiles">${vTiles()}</div></div></div></div>`;
    const h=document.querySelector('.home');if(h)h.scrollTop=0;
    if(!x)return;
    const v=$('#vplayer');VP.v=v;
    let r=1;try{r=+localStorage.getItem('qb-vrate')||1}catch(e){}v.playbackRate=r;
    vctl(v,vTitle(x),{speed:true,onRate:x=>{try{localStorage.setItem('qb-vrate',String(x))}catch(_){}}});
    const p=vposAll()[x.f]||{},start=at!=null?at:(p.t&&p.t<x.d-15?p.t:0);
    v.src=vsrc(x.f)+(start?'#t='+start:'');
    v.addEventListener('loadedmetadata',()=>{v.playbackRate=r;if(start&&Math.abs(v.currentTime-start)>1)v.currentTime=start});
    v.addEventListener('error',()=>{v.replaceWith(Object.assign(document.createElement('div'),{className:'verr',textContent:OWNER?'This video file is missing.':'This video needs an internet connection. It will play when you are online.'}))});
    let last=0,curCh=-1;const chs=[...document.querySelectorAll('#vchs [data-vch]')];
    v.addEventListener('timeupdate',()=>{const t=v.currentTime;
      let i=-1;chs.forEach((b,j)=>{if(+b.dataset.vch<=t+0.5)i=j});
      if(i!==curCh){curCh=i;chs.forEach((b,j)=>b.classList.toggle('on',j===i));if(i>=0){const c=$('#vchs'),b=chs[i];if(b.offsetTop<c.scrollTop||b.offsetTop>c.scrollTop+c.clientHeight-b.offsetHeight)c.scrollTo({top:b.offsetTop-c.clientHeight/3,behavior:'smooth'})}}
      if(Math.abs(t-last)>4){last=t;const o=vposAll()[x.f]||{};vposSet(x.f,{t:Math.round(t),m:Math.max(o.m||0,Math.round(t))})}});
    v.addEventListener('pause',()=>vposSet(x.f,{t:Math.round(v.currentTime)}));
    v.addEventListener('ended',()=>vposSet(x.f,{t:0,m:x.d}));
    if(at!=null||p.t)v.play().catch(()=>{});
  })}
app.addEventListener('click',e=>{
  const t=e.target.closest('[data-vlib],[data-vopen],[data-vplay],[data-vch],[data-vstep]');if(!t)return;const d=t.dataset;
  if(d.vlib)return renderVideos(null);
  if(d.vopen)return renderVideos(d.vopen);
  if(d.vplay){e.preventDefault();const x=VLK[+d.vplay];return x&&renderVideos(x.f)}
  if(d.vch!=null&&VP.v){VP.v.currentTime=+d.vch;VP.v.play().catch(()=>{});return}
  if(d.vstep&&VP.v){VP.v.currentTime=Math.max(0,VP.v.currentTime+ +d.vstep)}
});
app.addEventListener('input',e=>{if(e.target.id!=='vsearch')return;VP.q=e.target.value;$('#vtiles').innerHTML=vTiles()});
function startAKT(n){
  const cur=aktBlocks(n).find(b=>!b.done);if(cur)return openTest(cur);
  modal(aktName(n),`${AKT.exams[n-1].length} questions · ${(t=>Math.floor(t/60)+' h'+(t%60?' '+t%60+' min':''))(Math.round(AKT.exams[n-1].length*1.5))} (90 seconds per question) · timed.<br><br>Single best answer and very short answer items across all your lectures. Explanations are hidden until you end the exam. You can suspend and resume it from the dashboard.`,[{label:'Cancel'},{label:'Start exam',cls:'pri',fn:()=>{
    S.seq=(S.seq||0)+1;const ids=AKT.exams[n-1];
    const b={no:S.seq,akt:n,created:Date.now(),mode:'timed',limit:ids.length*90,elapsed:0,idx:0,done:false,qs:ids.map(id=>({id,order:shuffle([0,1,2,3,4]),sel:null,sub:false,t:0,strike:[],hl:null}))};
    S.blocks.push(b);save();openTest(b)}}]);
}
let aktF={res:'all',ft:null};
function aktTracks(b){
  return FTR.map(([t,pn,std,s164])=>{const xs=b.qs.filter(x=>(BY[x.id].ft||[]).includes(t)),k=xs.length;if(!k)return null;
    const ok=xs.filter(isOk).length,p=ok/k*100,sem=s164*Math.sqrt(pn/k),mas=std-sem,summ=k>=25;
    return {t,k,ok,p,std,sem,mas,summ,st:p>=std?'Pass':p>=mas?'Borderline':summ?'Fail':'Concerning'}}).filter(Boolean);
}
const stCol={Pass:'#30d158',Borderline:'#ff9f0a',Fail:'#ff453a',Concerning:'#ff453a'};
function aktList(b){
  const rows=b.qs.map((x,i)=>({x,i,q:BY[x.id],r:x.sel==null?'om':isOk(x)?'ok':'bad'})).filter(o=>(aktF.res==='all'||o.r===aktF.res)&&(!aktF.ft||(o.q.ft||[]).includes(aktF.ft)));
  if(!rows.length)return '<div class="empty">No questions match this filter.</div>';
  return rows.map(({x,i,q,r})=>{const vsa=isVSA(q),lab={ok:'Correct',bad:'Incorrect',om:'Omitted'}[r];
    const yours=vsa?(x.ans?esc(x.ans):'—'):(x.sel==null?'—':q.o[x.order[x.sel]]);
    return `<details class="qrow"><summary><span class="qn r-${r}">${i+1}</span><span class="qt"><b>${esc(q.ov||q.t)}</b><small>${esc(LECT[q.l].short)} · ${(q.ft||[]).map(t=>`<span class="ftchip" style="--c:${FTC[t]}">${t}</span>`).join(' ')}</small></span><span class="qr r-${r}">${lab}</span><span class="chev">›</span></summary>
     <div class="qbody"><p class="stem">${q.s}</p>${q.img?`<figure class="aimg"><img data-pic="${q.img.src}" src="${QB.pics[q.img.src+'_ans']||QB.pics[q.img.src]||''}" alt="Question image" loading="lazy"><figcaption>${q.img.cap||''}</figcaption></figure>`:''}
      <div class="ans"><div><span>Your answer</span><b class="r-${r}">${yours}</b></div><div><span>Correct answer</span><b>${vsa?esc(q.a[0]):q.o[0]}</b></div></div>
      <div class="tf">${ebul(q)}${anl(q)}${dia(q.d)}
      ${vsa?'':`<h4 style="margin:14px 0 4px">Why not the others?</h4><ul class="chs">${q.o.slice(1).map((o,j)=>`<li><div class="ch"><span class="lt">✗</span><b>${o}</b></div><div class="rs">${q.w[j]}</div></li>`).join('')}</ul>`}</div>
      <div class="obj"><span>Educational objective</span>${q.k}</div>
      <div class="links"><button class="pillbtn" data-aktopen="${i}">Open in exam view</button>${q.x?`<a class="pillbtn" href="${q.x[1]}" target="_blank" rel="noopener">${esc(q.x[0])}: ${esc(q.x[2])} ↗</a>`:''}${OWNER?(q.rn||[]).map(c=>`<a class="pillbtn" href="${rnUrl(c)}" target="_blank" rel="noopener" title="${esc(c[1])}">RemNote: ${esc(c[1].length>48?c[1].slice(0,46)+'…':c[1])}</a>`).join(''):''}</div>${OWNER?'':rnBox(q)}
      <div class="tag">Session: ${esc(LECT[q.l].code)} · ${esc(LECT[q.l].title)} (${esc(LECT[q.l].by)})</div></div></details>`}).join('');
}
function renderAKT(b,auto){
  clearInterval(tick);view='akt';B=b;
  const n=b.qs.length,c=scoreOf(b),om=b.qs.filter(x=>x.sel==null).length,pc=c/n*100,g=aktGrade(pc),T=aktTracks(b);
  const R=74,C=2*Math.PI*R,pt=(p,r)=>{const a=(p*3.6-90)*Math.PI/180;return [90+r*Math.cos(a),90+r*Math.sin(a)]};
  const tick_=(p,col)=>{const [a1,b1]=pt(p,R-13),[a2,b2]=pt(p,R+13);return `<line x1="${a1}" y1="${b1}" x2="${a2}" y2="${b2}" stroke="${col}" stroke-width="2.5" stroke-linecap="round"/>`};
  const ring=`<svg class="ring" viewBox="0 0 180 180" role="img" aria-label="${Math.round(pc)}% correct"><circle cx="90" cy="90" r="${R}" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="16"/><circle class="arc" style="--C:${C};--gc:${g[1]}" cx="90" cy="90" r="${R}" fill="none" stroke="${g[1]}" stroke-width="16" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-pc/100)}" transform="rotate(-90 90 90)"/>${tick_(PASS,'#fff')}${tick_(DIST,'rgba(235,235,245,.4)')}<text x="90" y="96" text-anchor="middle" font-size="40" font-weight="700" fill="#fff" id="aktpc">${Math.round(pc)}%</text><text x="90" y="120" text-anchor="middle" font-size="13" fill="rgba(235,235,245,.6)">${c} of ${n}</text></svg>`;
  const mk=(p,l,up)=>`<i style="left:${p}%"></i><em style="left:${p}%${up?';top:-22px':''}">${l}</em>`;
  const fails=T.filter(t=>t.st!=='Pass');
  const L={};b.qs.forEach(x=>{const q=BY[x.id];(L[q.l]=L[q.l]||{n:0,ok:0}).n++;if(isOk(x))L[q.l].ok++});
  const lects=Object.entries(L).map(([l,v])=>({l:+l,...v,p:v.ok/v.n*100})).sort((a,b)=>a.p-b.p||b.n-a.n);
  const cnt=r=>b.qs.filter(x=>(x.sel==null?'om':isOk(x)?'ok':'bad')===r).length;
  app.innerHTML=`<div class="akt" style="--g1:${g[1]}"><div class="aurora"><span></span><span></span><span></span></div><div class="anav"><button class="back" data-act="home">‹ Dashboard</button><div class="ttl">${aktName(b.akt)}</div><button class="back" data-aktopen="0">Exam view</button></div>
  <div class="wrap">
   <h1>Results</h1><p class="subt">${aktName(b.akt)} · ${new Date(b.created).toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'})} · ${fmt(b.elapsed)} used of ${fmt(b.limit)}</p>
   ${auto?'<div class="grp note">Time ran out. Unanswered questions were marked as omitted.</div>':''}
   <div class="grp hero">${ring}<div><span class="grade" style="background:${g[1]}22;color:${g[1]}">${g[0]}</span>
     <h3>${pc>=PASS?`You passed with ${Math.round(pc)}%`:`${Math.round(PASS-pc)}% below the pass mark`}</h3>
     <p>Pass mark <b>${PASS.toFixed(1)}%</b> (standard set ${STD}% + 1 SEM ${SEM}%). Merit from <b>${MERIT}%</b>, distinction from <b>${DIST}%</b>.</p>
     <div class="scale"><div class="fill" style="width:${pc}%;background:${g[1]}"></div>${mk(PASS,'Pass')}${mk(MERIT,'Merit',1)}${mk(DIST,'Distinction')}</div>
     ${fails.length?`<p class="warn">${fails.map(t=>`<b style="color:${stCol[t.st]}">${t.t}</b> ${t.st.toLowerCase()}`).join(' · ')}</p>`:'<p class="okline">Every fundamental track at or above its standard set.</p>'}</div></div>
   <div class="tiles"><div><b style="color:#30d158">${c}</b><span>Correct</span></div><div><b style="color:#ff453a">${n-c-om}</b><span>Incorrect</span></div><div><b>${om}</b><span>Omitted</span></div><div><b>${Math.round(b.elapsed/n)}s</b><span>Per question</span></div></div>

   <h2>Fundamental tracks</h2>
   <div class="grp">${T.map(t=>`<div class="ft"><div class="fth"><span class="dot" style="background:${FTC[t.t]}"></span><b>${t.t}</b><small>${t.summ?'Summative':'Formative'} · ${t.k} items</small><span class="pc">${Math.round(t.p)}%</span><span class="st" style="color:${stCol[t.st]};background:${stCol[t.st]}22">${t.st}</span></div>
     <div class="ftbar"><div class="fill" style="width:${t.p}%;background:${FTC[t.t]}"></div><i class="mas" style="left:${Math.max(0,t.mas)}%" title="MAS"></i><i class="std" style="left:${t.std}%" title="Standard set"></i></div>
     <div class="ftn"><span>${t.ok}/${t.k} correct</span><span>Standard set ${t.std}%</span><span>1.64×SEM ${t.sem.toFixed(1)}%</span><span>MAS ${Math.max(0,t.mas).toFixed(1)}%</span></div></div>`).join('')}</div>
   <p class="foot">White line = standard set (pass). Dashed line = MAS (minimum acceptable standard = standard set − 1.64×SEM, with the cohort SEM scaled for the number of items in this paper). At or above the standard set: Pass. Between MAS and standard set: Borderline. Below MAS: Fail for summative tracks (25 or more items), Concerning for formative tracks. Questions can count towards more than one track.</p>

   <h2>By session</h2>
   <div class="grp lgrid">${lects.map(o=>`<div class="lrow2"><span>${esc(LECT[o.l].short)}</span><div class="mini"><div style="width:${o.p}%;background:${o.p>=PASS?'#30d158':o.p>=40?'#ff9f0a':'#ff453a'}"></div></div><b>${o.ok}/${o.n}</b></div>`).join('')}</div>

   <h2>Question feedback</h2>
   <div class="segc">${[['all','All',n],['bad','Incorrect',cnt('bad')],['om','Omitted',cnt('om')],['ok','Correct',c]].map(([k,l,v])=>`<button data-aktf="${k}" class="${aktF.res===k?'on':''}">${l} <small>${v}</small></button>`).join('')}</div>
   <div class="chips"><button data-aktft="" class="${aktF.ft?'':'on'}">All tracks</button>${T.map(t=>`<button data-aktft="${t.t}" class="${aktF.ft===t.t?'on':''}" style="--c:${FTC[t.t]}">${t.t}</button>`).join('')}</div>
   <div class="grp" id="aktlist">${aktList(b)}</div>
   ${reviseHTML(b)}
  </div></div>`;  const el=$('#aktpc'),T0=performance.now(),tgt=Math.round(pc);if(el&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const st=t=>{const k=Math.min(1,(t-T0)/1400),e=1-Math.pow(1-k,3);el.textContent=Math.round(tgt*e)+'%';if(k<1)requestAnimationFrame(st)};requestAnimationFrame(st)}
  restorePage();
}

/* what to revise: worst lectures first, with their weak RemNote sections (topics) inside */
function reviseHTML(b){
  const L={};b.qs.forEach(x=>{const q=BY[x.id];const o=L[q.l]=L[q.l]||{n:0,ok:0,T:{}};o.n++;const sk=q.sec||q.t,t=o.T[sk]=o.T[sk]||{n:0,ok:0};t.n++;if(isOk(x)){o.ok++;t.ok++}});
  const pcol=p=>p>=70?'#30d158':p>=50?'#ff9f0a':'#ff453a';
  const ls=Object.entries(L).map(([l,v])=>({l:+l,...v,p:v.ok/v.n*100})).filter(o=>o.ok<o.n).sort((a,b)=>a.p-b.p||(b.n-b.ok)-(a.n-a.ok));
  if(!ls.length)return `<h2 class="revh">What to revise</h2><div class="grp revise"><p class="okline">Nothing to revise: every question correct.</p></div>`;
  return `<h2 class="revh">What to revise</h2><p class="subt">Lectures you did worst in first. Inside each, the flashcard sections where you dropped marks, so you can go straight to those cards.</p>
  <div class="grp revise">${ls.map(o=>{const ts=Object.entries(o.T).map(([t,v])=>({t,...v,p:v.ok/v.n*100})).filter(t=>t.ok<t.n).sort((a,b)=>a.p-b.p||(b.n-b.ok)-(a.n-a.ok));
    return `<div class="rvl"><div class="rvh"><b>${esc(LECT[o.l].code?LECT[o.l].code+' · ':'')}${esc(LECT[o.l].short)}</b><span class="rvp" style="color:${pcol(o.p)}">${o.ok}/${o.n} · ${Math.round(o.p)}%</span></div>
    <div class="mini"><div style="width:${o.p}%;background:${pcol(o.p)}"></div></div>
    <ul>${ts.map(t=>`<li><span>${esc(t.t)}</span><em style="color:${pcol(t.p)}">${t.ok}/${t.n}</em></li>`).join('')}</ul></div>`}).join('')}</div>`}
/* ================= RESULTS ================= */
const pageScroll={};
function savePage(){const el=document.querySelector('.home,.akt');if(el&&B&&(view==='results'||view==='akt'))pageScroll[view+B.no]=el.scrollTop}
function restorePage(){const el=document.querySelector('.home,.akt');if(el&&B&&pageScroll[view+B.no])el.scrollTop=pageScroll[view+B.no]}
function renderResults(b,auto){
  clearInterval(tick);view='results';B=b;
  const n=b.qs.length,QS=scQs(b),ns=QS.length,nx=n-ns,c=scoreOf(b),om=QS.filter(x=>x.sel==null).length,pc=ns?Math.round(c/ns*100):0;
  const r=46,C=2*Math.PI*r;
  app.innerHTML=`<div class="bar top rbar"><div class="brand">Med QBank<small>Test #${b.no} results</small></div><div class="spacer"></div><button class="ibtn" data-act="theme" aria-label="Dark mode" title="Dark mode">${I.theme()}</button>${b.learn&&OWNER?`<button class="btn" style="background:#fff;margin-right:6px" data-lxret="${b.no}">Back to Learn the lecture</button>`:''}<button class="btn" style="background:#fff" data-act="home">Back to dashboard</button></div>
  <div class="home ap"><div class="homein">
   ${auto?'<div class="card" style="border-color:#f1c40f"><b>Time is up.</b> The block ended automatically and unanswered questions were marked as omitted.</div>':''}
   <div class="card"><div class="score">
     <svg class="ring" viewBox="0 0 110 110" role="img" aria-label="${pc}% correct"><circle cx="55" cy="55" r="${r}" class="track" fill="none" stroke="#e6e9f0" stroke-width="12"/><circle cx="55" cy="55" r="${r}" fill="none" stroke="${pc<60?'#d23a2f':pc<80?'#e0a100':'#2e9b3e'}" stroke-width="12" stroke-dasharray="${C*pc/100} ${C}" transform="rotate(-90 55 55)" stroke-linecap="round"/><text x="55" y="61" text-anchor="middle" font-size="22" font-weight="700" fill="#1d1f24">${pc}%</text></svg>
     <div class="kpis" style="flex:1;min-width:260px"><div class="kpi"><b style="color:var(--ok)">${c}</b><span>Correct</span></div><div class="kpi"><b style="color:var(--bad)">${ns-c-om}</b><span>Incorrect</span></div><div class="kpi"><b>${om}</b><span>Omitted</span></div>${nx?`<div class="kpi"><b>${nx}</b><span>Excluded from score</span></div>`:''}<div class="kpi"><b>${fmtMS(b.elapsed/n).replace(' mins,','m').replace(' secs','s')}</b><span>Average time per question</span></div></div>
   </div>
   <div class="gen" style="margin-top:14px"><button class="btn pri" data-review="${b.no}">Review all questions</button>${n-c?`<button class="btn" data-reviewbad="${b.no}">Review incorrect and omitted</button>`:''}</div></div>
   <div class="card"><h2>Question breakdown</h2><div class="tblwrap"><table class="tests reslist"><thead><tr><th>#</th><th>Question Id</th><th>Lecture</th><th>Flashcard section</th><th>Result</th><th>Time</th><th></th></tr></thead><tbody>
   ${b.qs.map((x,i)=>{const q=BY[x.id];const res=x.sel==null?'om':isOk(x)?'ok':'bad';return `<tr><td class="num">${i+1}</td><td class="num">${q.id}</td><td>${LECT[q.l].short}</td><td>${esc(q.sec||q.t)}</td><td class="r-${res}">${{ok:'Correct',bad:'Incorrect',om:'Omitted'}[res]}${EXQ(x.id)?' <span class="hint">(excluded)</span>':''}</td><td class="num">${fmt(x.t).slice(3)}</td><td><button class="linkb" data-open="${i}">Open</button></td></tr>`}).join('')}
   </tbody></table></div></div>
   <div class="card revcard">${reviseHTML(b)}</div>
  </div></div>`;
  restorePage();
}

/* ================= POPUPS ================= */
function closePops(){document.querySelectorAll('.pop').forEach(p=>p.remove())}
function pop(id,title,html,w,pos){
  let p=document.getElementById(id);if(p){p.remove();return null}
  p=document.createElement('div');p.className='pop';p.id=id;p.style.width=w+'px';
  const W=innerWidth;p.style.left=Math.max(12,Math.min(W-w-12,pos?pos.x:W-w-24))+'px';p.style.top=(pos?pos.y:78)+'px';p.style.maxHeight=`calc(100vh - ${(pos?pos.y:78)+12}px)`;
  p.innerHTML=`<header>${title}<button aria-label="Close">×</button></header><div class="pbody">${html}</div>`;
  document.body.appendChild(p);
  p.querySelector('header button').onclick=()=>p.remove();
  const hd=p.querySelector('header');let dx,dy,drag=false;
  hd.addEventListener('pointerdown',e=>{if(e.target.tagName==='BUTTON')return;drag=true;dx=e.clientX-p.offsetLeft;dy=e.clientY-p.offsetTop;hd.setPointerCapture(e.pointerId)});
  hd.addEventListener('pointermove',e=>{if(!drag)return;p.style.left=Math.max(0,Math.min(innerWidth-60,e.clientX-dx))+'px';p.style.top=Math.max(0,Math.min(innerHeight-40,e.clientY-dy))+'px';p.style.maxHeight=`calc(100vh - ${p.offsetTop+12}px)`});
  hd.addEventListener('pointerup',()=>drag=false);hd.addEventListener('pointercancel',()=>drag=false);
  return p;
}
function refHTML(){
  const cur=B?BY[B.qs[B.idx].id].l:null;
  const ls=B?[cur,...new Set(B.qs.map(x=>BY[x.id].l))].filter((v,i,a)=>a.indexOf(v)===i):ORDER;
  return `<p class="hint" style="margin:0 0 10px">Abbreviations from the lecture slides for the lectures in this test. The current question's lecture is first.</p>`+
   ls.map(l=>`<b style="font-size:13px">${LECT[l].code}: ${esc(LECT[l].short)}</b>${LECT[l].ref&&LECT[l].ref.length?`<table class="reftab"><tr><th>Abbreviation</th><th>Meaning</th></tr>${LECT[l].ref.map(r=>`<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td></tr>`).join('')}</table>`:'<p class="hint" style="margin:4px 0 14px">No abbreviations list in this lecture.</p>'}`).join('')}
function helpHTML(){return `<ul class="helpl"><li><b>Select</b> an answer by clicking it, or press <kbd>A</kbd>–<kbd>E</kbd>.</li><li><b>Strike out</b> an option with a right-click (long-press on touch screens).</li><li><b>Very short answer</b> items: type a word or short phrase (small typos are accepted). If your answer is marked wrong but means the same thing, press <b>I was right</b>.</li><li><b>Highlight</b> text in the question by selecting it with the mouse.</li><li><kbd>Enter</kbd> submits in Tutor mode. <kbd>←</kbd> <kbd>→</kbd> move between items. <kbd>M</kbd> marks the item.</li><li><b>Suspend</b> saves the block so you can resume later from the dashboard.</li><li>Progress is saved in this browser only.</li></ul>`}
function openNotes(keep){
  if(!B)return;const id=B.qs[B.idx].id;
  const p=pop('notes','Notes · Question '+id,`<textarea id="notetxt" placeholder="Type a note for this question">${esc(S.notes[id]||'')}</textarea>`,340);
  if(p){const t=p.querySelector('textarea');if(!keep)t.focus();t.addEventListener('input',()=>{S.notes[id]=t.value;save()})}
  return p;
}
function openCalc(){
  const p=pop('calc','Calculator',`<div class="calc"><div class="disp" id="cdisp">0</div><div class="keys">${['C','±','√','÷','7','8','9','×','4','5','6','−','1','2','3','+','0','.','⌫','='].map(k=>`<button class="${'÷×−+'.includes(k)?'op':k==='='?'eq':''}" data-k="${k}">${k}</button>`).join('')}</div></div>`,250,{x:innerWidth-280,y:80});
  if(!p)return;let cur='0',acc=null,op=null,fresh=false;const d=p.querySelector('#cdisp');
  const show=()=>d.textContent=cur.length>14?Number(cur).toPrecision(10):cur;
  const ap=(a,b,o)=>o==='+'?a+b:o==='−'?a-b:o==='×'?a*b:o==='÷'?(b===0?NaN:a/b):b;
  p.querySelector('.keys').addEventListener('click',e=>{const k=e.target.dataset.k;if(!k)return;
    if(/\d/.test(k)){cur=(fresh||cur==='0')?k:cur+k;fresh=false}
    else if(k==='.'){if(fresh){cur='0.';fresh=false}else if(!cur.includes('.'))cur+='.'}
    else if(k==='C'){cur='0';acc=null;op=null}
    else if(k==='⌫'){cur=cur.length>1?cur.slice(0,-1):'0'}
    else if(k==='±'){cur=String(-Number(cur))}
    else if(k==='√'){cur=String(Math.sqrt(Number(cur)));fresh=true}
    else if(k==='='){if(op!=null){cur=String(+ap(acc,Number(cur),op).toPrecision(12));acc=null;op=null;fresh=true}}
    else{if(op!=null&&!fresh)cur=String(+ap(acc,Number(cur),op).toPrecision(12));acc=Number(cur);op=k;fresh=true}
    show()});
}
function modal(title,body,buttons){
  const s=document.createElement('div');s.className='scrim';
  s.innerHTML=`<div class="modal" role="dialog" aria-modal="true"><header>${title}</header><div class="mb">${body}</div><div class="mf">${buttons.map((b,i)=>`<button class="btn ${b.cls||''}" data-i="${i}">${b.label}</button>`).join('')}</div></div>`;
  document.body.appendChild(s);
  s.addEventListener('click',e=>{const i=e.target.dataset.i;if(i!=null){s.remove();buttons[i].fn&&buttons[i].fn()}else if(e.target===s)s.remove()});
  s.querySelector('.btn.pri,.btn.danger')?.focus();
}


/* ---- Ali's copy only: who has signed up (reads users/* from Firestore; only Ali's account may read it) ---- */
async function usersView(){
  const pop=(title,html)=>{document.querySelectorAll('.scrim.uv').forEach(x=>x.remove());const s=document.createElement('div');s.className='scrim uv';
    s.innerHTML=`<div class="modal uvm" role="dialog" aria-modal="true"><header>${title}</header><div class="mb">${html}</div><div class="mf"><button class="btn" data-x>Close</button></div></div>`;
    document.body.appendChild(s);s.addEventListener('click',e=>{if(e.target===s||e.target.hasAttribute('data-x'))s.remove()});return s};
  let adm=null;try{adm=JSON.parse(localStorage.getItem('qb-admin')||'null')}catch(e){}
  if(!adm){
    const s=pop('Sign in to see users',`<p style="margin:0 0 10px">Sign in with <b>your</b> Med QBank username (the one you made on the sign-up page).</p>
      <input id="ue" type="text" placeholder="Username" autocomplete="username" style="width:100%;box-sizing:border-box;padding:9px;margin-bottom:8px;font:inherit">
      <input id="up" type="password" placeholder="Password" autocomplete="current-password" style="width:100%;box-sizing:border-box;padding:9px;font:inherit">
      <button class="btn pri" id="ugo" style="margin-top:10px;width:100%">Sign in</button><p id="umsg" style="color:var(--bad);font-size:13px;min-height:16px;margin:8px 0 0"></p>`);
    s.querySelector('#ugo').onclick=async()=>{const r=await fbApi('signInWithPassword',{email:fbLogin(s.querySelector('#ue').value.trim()),password:s.querySelector('#up').value,returnSecureToken:true}).catch(()=>({error:{message:'No internet connection'}}));
      if(r.error){s.querySelector('#umsg').textContent=r.error.message==='INVALID_LOGIN_CREDENTIALS'?'Username or password is wrong.':r.error.message;return}
      localStorage.setItem('qb-admin',JSON.stringify({rt:r.refreshToken,uid:r.localId,email:r.email}));s.remove();usersView()};
    setTimeout(()=>s.querySelector('#ue').focus(),50);return;
  }
  const s=pop('Med QBank users','<p>Loading…</p>'),mb=s.querySelector('.mb');
  let tok=null,tokExp=0,busy=false;
  const getTok=async()=>{if(tok&&Date.now()<tokExp)return tok;const t=await fbTok(adm.rt);
    if(!t.id_token){localStorage.removeItem('qb-admin');throw new Error('Your sign-in ran out. Close this and press Users again')}
    tok=t.id_token;tokExp=Date.now()+(+t.expires_in||3600)*1000-120000;return tok};
  const list=async coll=>{const out=[];let page='';
    do{const d=await fbDoc(await getTok(),`${coll}?pageSize=300${page?'&pageToken='+page:''}`);
      if(d.error)throw new Error(d.error.message);
      (d.documents||[]).forEach(x=>out.push({id:x.name.split('/').pop(),f:x.fields||{}}));page=d.nextPageToken||''}while(page);return out};
  const ONLINE=3*60e3;   // shared copies ping once a minute while open on screen
  const when=x=>x?new Date(x).toLocaleString(undefined,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
  const ago=x=>{if(!x)return 'never';const m=Math.round((Date.now()-new Date(x))/60e3);return m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':when(x)};
  let rows=[];
  async function load(){
    if(busy||!document.body.contains(s))return;busy=true;
    try{
      const [us,cs]=await Promise.all([list('users'),list('control').catch(()=>[])]);
      const C={};cs.forEach(c=>C[c.id]={kicked:!!(c.f.kicked&&c.f.kicked.booleanValue),maint:!!(c.f.maint&&c.f.maint.booleanValue)});
      const g=(f,k)=>f[k]?(f[k].stringValue||f[k].timestampValue||f[k].integerValue||''):'';
      rows=us.map(u=>{let akt={};try{akt=JSON.parse(g(u.f,'akt')||'{}')}catch(e){}return {uid:u.id,name:g(u.f,'name'),up:g(u.f,'signedUp'),last:g(u.f,'lastSignIn'),seen:g(u.f,'lastSeen'),akt,c:C[u.id]||{}}});
      draw();
    }catch(e){mb.innerHTML=`<p>Could not load the list (${esc(e.message||e)}). Check your internet and try again.</p>`}
    busy=false}
  const aktCol=p=>p>=DIST?'#1f8a3b':p>=MERIT?'#2f7d32':p>=PASS?'#b26b00':'#c0362c';
  const aktCell=r=>{const ks=Object.keys(r.akt||{}).sort((a,b)=>a-b);if(!ks.length)return '<span class="hint">None yet</span>';
    return `<button class="linkb" data-aktone="${r.uid}">${ks.length} AKT${ks.length>1?'s':''}</button> <span class="hint">avg ${Math.round(ks.reduce((t,k)=>t+r.akt[k].p,0)/ks.length)}%</span>`};
  const aktPc=x=>x?`<b style="color:${aktCol(x.p)}">${Math.round(x.p)}%</b>`:'<span class="hint">–</span>';
  function aktOne(r){const ks=Object.keys(r.akt||{}).sort((a,b)=>a-b);
    modal(`AKT scores: ${esc(r.name)}`,`<table class="reftab"><tr><th>AKT</th><th>Score</th><th>Correct</th><th>Taken</th><th>Attempts</th></tr>${ks.map(k=>{const x=r.akt[k];return `<tr><td>${esc(aktName(+k))}</td><td>${aktPc(x)}</td><td>${x.c} / ${x.n}</td><td>${when(x.at)}</td><td>${x.a}</td></tr>`}).join('')}</table>
      <p class="hint" style="margin:8px 0 0">Latest finished attempt of each AKT. Pass ${PASS.toFixed(1)}%, merit ${MERIT}%, distinction ${DIST}%.</p>`,[{label:'Close',cls:'pri'}])}
  function aktAll(){const N=AKT.exams.length,rs=rows.filter(r=>Object.keys(r.akt||{}).length).sort((a,b)=>a.name.localeCompare(b.name));
    const used=[...Array(N)].map((_,i)=>i+1).filter(k=>rs.some(r=>r.akt[k]));
    modal('AKT scores (everyone)',rs.length?`<div style="max-height:65vh;overflow:auto"><table class="reftab"><tr><th>Username</th>${used.map(k=>`<th>${esc(aktName(k))}</th>`).join('')}</tr>
      ${rs.map(r=>`<tr><td><b>${esc(r.name)}</b></td>${used.map(k=>`<td>${aktPc(r.akt[k])}</td>`).join('')}</tr>`).join('')}</table></div>
      <p class="hint" style="margin:8px 0 0">Latest finished attempt. Green = merit or above, amber = pass, red = below pass (${PASS.toFixed(1)}%). Scores arrive within a minute of a student finishing an AKT, once they are on the new version.</p>`:'<p>No AKT results yet. Scores arrive once students open the new version and finish an AKT.</p>',[{label:'Close',cls:'pri'}])}
  function draw(){
    const on=r=>r.seen&&Date.now()-new Date(r.seen)<ONLINE&&!r.c.kicked;
    rows.sort((a,b)=>(on(b)-on(a))||(b.seen||b.last||'').localeCompare(a.seen||a.last||''));
    const n=rows.filter(on).length,nNew=rows.filter(r=>r.seen).length,wk=Date.now()-7*864e5,act=rows.filter(r=>(r.seen||r.last)&&new Date(r.seen||r.last)>wk).length;
    const sc=mb.querySelector('.uvs'),top=sc?sc.scrollTop:0;
    mb.innerHTML=`<p style="margin:0 0 10px"><b style="color:#1f8a3b">● ${n} online now</b> · <b>${rows.length}</b> signed up · <b>${act}</b> active in the last 7 days · <b>${nNew}</b> of ${rows.length} have opened the new version <span class="hint">(updates every 20 s)</span> <button class="pillbtn" data-aktall="1">AKT scores table</button></p>
     <div class="uvs" style="max-height:60vh;overflow:auto"><table class="reftab uvt"><tr><th>Username</th><th>Status</th><th>AKT scores</th><th>Signed up</th><th>Last sign-in</th><th>Access</th></tr>
     ${rows.map(r=>`<tr${r.c.kicked?' class="kicked"':''}><td><b>${esc(r.name)}</b></td>
       <td>${r.c.kicked?'<span class="ust off">Kicked</span>':on(r)?'<span class="ust on">● Online</span>':(r.seen?`<span class="ust">Seen ${ago(r.seen)}</span>`:'<span class="ust old" title="They have not opened Med QBank since the update that added online status, so Kick and Maintenance reach them the next time they open it">Not opened since the update</span>')}${r.c.maint?' <span class="ust mt">Maintenance</span>':''}</td>
       <td>${aktCell(r)}</td><td>${when(r.up)}</td><td>${when(r.last)}</td>
       <td class="uact"><button class="pillbtn${r.c.maint?' sel':''}" data-ctl="maint" data-uid="${r.uid}" title="Show SITE DOWN FOR MAINTENANCE on their app until you turn it off">${r.c.maint?'Maintenance: ON':'Maintenance'}</button>
         <button class="pillbtn ${r.c.kicked?'sel':'dng'}" data-ctl="kicked" data-uid="${r.uid}">${r.c.kicked?'Let back in':'Kick'}</button></td></tr>`).join('')||'<tr><td colspan="6">Nobody yet.</td></tr>'}</table></div>
     <p class="hint" style="margin:8px 0 0">Online = the app is open on their screen (checked once a minute). Kick and Maintenance work for everyone: they reach a person's app within a minute once they are on the new version (everyone moves to it the next time they open Med QBank), and lift by themselves when you turn them off. If you switch them on for someone still on the old version, it waits and applies as soon as they open the new one. Their answers are never touched.</p>`;
    const sc2=mb.querySelector('.uvs');if(sc2)sc2.scrollTop=top;
  }
  async function setCtl(uid,k,v){
    const r=rows.find(x=>x.uid===uid);if(!r)return;
    const body={fields:{[k]:{booleanValue:v},[k+'At']:{timestampValue:new Date().toISOString()}}};
    const d=await fbDoc(await getTok(),`control/${uid}?updateMask.fieldPaths=${k}&updateMask.fieldPaths=${k}At`,{method:'PATCH',body:JSON.stringify(body)});
    if(d.error)throw new Error(d.error.message);
    r.c[k]=v;draw();
  }
  mb.addEventListener('click',e=>{const t1=e.target.closest('[data-aktone]');if(t1){const r=rows.find(x=>x.uid===t1.dataset.aktone);if(r)aktOne(r);return}
    if(e.target.closest('[data-aktall]'))return aktAll();
    const b=e.target.closest('[data-ctl]');if(!b)return;
    const r=rows.find(x=>x.uid===b.dataset.uid),k=b.dataset.ctl,v=!(r&&r.c[k]);if(!r)return;
    const go=()=>{b.disabled=true;setCtl(r.uid,k,v).catch(x=>{b.disabled=false;modal('Could not change it',esc(x.message||x)+'<br><br>Check your internet and try again.',[{label:'OK',cls:'pri'}])})};
    if(k==='kicked'&&v)modal(`Kick ${esc(r.name)}?`,`Their app is locked within a minute with a vague "Med QBank is not available right now, please try again later" screen (it doesn't say they were kicked), until you press <b>Let back in</b>. Their answers stay saved on their device.`,[{label:'Cancel'},{label:'Kick',cls:'danger',fn:go}]);
    else go()});
  await load();
  const iv=setInterval(()=>{if(!document.body.contains(s))return clearInterval(iv);load()},20000);
}
/* ================= REPORT AN ERROR + FEEDBACK INBOX =================
   Anyone can report a problem with a question (top bar "Report") or with the app (dashboard "Report a problem").
   Reports go to Firestore reports/<auto id>: only the sender can create their own, only Ali's account can read,
   rank or close them (rules). Offline: kept in localStorage 'qb-rq' and sent the next time there is internet.
   Ali's copy has a Feedback inbox (red / amber / green, who + when, status, the question itself, Copy for Claude).
   Claude reads the same reports with qbank/tools/reports.py (/feedback). Answers (neuro-qbank-v1) are never touched. */
const RPT_Q=[   // [id, label, default rank] — the problems Ali has fixed before
 ['q',"The question isn’t right, is badly worded or doesn’t make sense",'amber'],
 ['wrong','The marked answer is wrong','red'],
 ['two','More than one answer could be right','red'],
 ['vsa','My typed answer should have been accepted','amber'],
 ['expl','The explanation is wrong or confusing','amber'],
 ['img','Picture missing, wrong or unreadable','red'],
 ['ctx','Needs the lecture to make sense ("the slide", "the case above")','amber'],
 ['long','The longest option gives the answer away','amber'],
 ['spec','Not on the spec / not medically relevant','amber'],
 ['trivia','Trivia, rote list or anecdote recall','green'],
 ['dupe','Repeat of another question','green'],
 ['rn','Flashcard link points to the wrong card','green'],
 ['typo','Typo, grammar or formatting','green'],
 ['other','Something else','green']];
const RPT_A=[
 ['q',"A question isn’t right, is badly worded or doesn’t make sense (give its ID)",'amber'],
 ['bug','Something is broken or frozen','red'],
 ['progress','Progress or answers went missing','red'],
 ['login','Sign-in problem','amber'],
 ['pics','Pictures or videos not loading','amber'],
 ['slow','Slow or laggy','green'],
 ['idea','Suggestion','green'],
 ['other','Something else','green']];
const RAG={red:['Red','Serious: wrong or broken'],amber:['Amber','Misleading or needs a fix'],green:['Green','Minor']};
const RST={new:'New',fixing:'Fixing',fixed:'Fixed',dismissed:'Dismissed'};
if(!window.QB_SHARED)window.qbAuth=(()=>{let tok=null,exp=0,uid=null;return async()=>{   // Ali's copy: the account behind the Users button
  let adm=null;try{adm=JSON.parse(localStorage.getItem('qb-admin')||'null')}catch(e){}
  if(!adm||!adm.rt)return null;
  if(!tok||Date.now()>exp||uid!==adm.uid){const t=await fbTok(adm.rt);if(!t.id_token)return null;tok=t.id_token;uid=adm.uid;exp=Date.now()+(+t.expires_in||3600)*1000-120000}
  return {tok,uid,name:'Ali'}}})();
const fsVal=v=>v==null?{nullValue:null}:Array.isArray(v)?{arrayValue:{values:v.map(fsVal)}}:v instanceof Date?{timestampValue:v.toISOString()}:typeof v==='number'?{integerValue:String(v)}:typeof v==='boolean'?{booleanValue:v}:{stringValue:String(v)};
const fsGet=x=>!x?null:'stringValue' in x?x.stringValue:'integerValue' in x?+x.integerValue:'timestampValue' in x?x.timestampValue:'booleanValue' in x?x.booleanValue:'arrayValue' in x?(x.arrayValue.values||[]).map(fsGet):null;
const rq=()=>{try{return JSON.parse(localStorage.getItem('qb-rq')||'[]')}catch(e){return []}};
async function rptFlush(){   // send anything that was reported while offline / signed out
  const q=rq();if(!q.length||!window.qbAuth)return 0;
  const a=await window.qbAuth().catch(()=>null);if(!a)return 0;
  let sent=0;const left=[];
  for(const r of q){try{const d=await fbDoc(a.tok,'reports',{method:'POST',body:JSON.stringify({fields:rptFields(r,a)})});if(d.error)throw 0;sent++}catch(e){left.push(r)}}
  localStorage.setItem('qb-rq',JSON.stringify(left));return sent}
function rptFields(r,a){const f={};Object.assign(r,{by:a.name||'Someone',byUid:a.uid});for(const k in r)f[k]=fsVal(k==='at'?new Date(r[k]):r[k]);return f}
function reportDialog(qid){
  const q=qid!=null?BY[qid]:null,L=q?LECT[q.l]:null,cats=q?RPT_Q:RPT_A;
  const strip=h=>String(h||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  const s=document.createElement('div');s.className='scrim rptw';
  s.innerHTML=`<div class="modal rptm" role="dialog" aria-modal="true" aria-labelledby="rph"><header id="rph">${q?'Report a problem with question ID '+q.id:'Report a problem with Med QBank'}</header><div class="mb">
   ${q?'':`<p class="rpl" style="margin-top:0">Question ID <span class="hint rpidh">(needed if it is about a question: it is shown at the top left of every question)</span></p><input class="rpid" inputmode="numeric" maxlength="7" placeholder="e.g. 16049"><p class="rpidq"></p>`}
   ${q?`<p class="rpq"><b>Question ID ${q.id}</b> · ${esc(L?L.short||L.title||'':'')}${B&&B.akt?` · AKT ${B.akt}`:''}<br><span>${esc(strip(q.s).slice(0,150))}${strip(q.s).length>150?'…':''}</span></p>`:''}
   <p class="rpl">What is wrong? <span class="hint">(pick all that apply)</span></p>
   <div class="rpcats">${cats.map(c=>`<label class="rpc"><input type="checkbox" value="${c[0]}" data-sev="${c[2]}"><span>${c[1]}</span></label>`).join('')}</div>
   <p class="rpl">How bad is it?</p>
   <div class="rprag" role="radiogroup">${Object.keys(RAG).map(k=>`<button type="button" class="rag ${k}" data-sev="${k}" role="radio" aria-checked="false"><i></i><b>${RAG[k][0]}</b><small>${RAG[k][1]}</small></button>`).join('')}</div>
   <p class="rpl">Tell Ali more <span class="hint">(${q?'e.g. which option is right and why':'what happened and what you were doing'})</span></p>
   <textarea class="rpnote" maxlength="1500" rows="3" placeholder="Optional, but it helps a lot"></textarea>
   <p class="rpmsg" aria-live="polite"></p>
   <p class="hint" style="margin:0">Ali sees your username, the time and what you write here. Your answers are not sent.</p>
  </div><div class="mf"><button class="btn" data-x>Cancel</button><button class="btn pri rpgo" disabled>Send report</button></div></div>`;
  document.body.appendChild(s);
  const $r=x=>s.querySelector(x),go=$r('.rpgo'),msg=$r('.rpmsg');let sev=null,touched=false;
  const setSev=k=>{sev=k;s.querySelectorAll('.rag').forEach(b=>{b.classList.toggle('on',b.dataset.sev===k);b.setAttribute('aria-checked',b.dataset.sev===k)})};
  const idIn=$r('.rpid'),idQ=()=>{const v=idIn?idIn.value.trim():'';return v&&BY[+v]?BY[+v]:null};
  const needId=()=>!!idIn&&!!s.querySelector('.rpc input[value=q]:checked');
  const ok=()=>{const v=idIn?idIn.value.trim():'',bad=!!v&&!idQ();
    if(idIn){idIn.classList.toggle('bad',bad||(needId()&&!v));const x=idQ(),pq=$r('.rpidq');
      pq.innerHTML=x?`<b>${esc((LECT[x.l]||{}).short||'')}</b> · ${esc(strip(x.s).slice(0,120))}${strip(x.s).length>120?'…':''}`:bad?'<span class="bad">No question has that ID. Check the number at the top left of the question.</span>':needId()?'<span class="bad">Type the question ID so Ali can find it.</span>':'';}
    go.disabled=!(s.querySelectorAll('.rpc input:checked').length&&sev)||(idIn&&(bad||(needId()&&!idQ())))};
  if(idIn)idIn.addEventListener('input',()=>{idIn.value=idIn.value.replace(/\D/g,'');ok()});
  s.addEventListener('change',e=>{if(!e.target.matches('.rpc input'))return;
    if(!touched){const on=[...s.querySelectorAll('.rpc input:checked')].map(i=>i.dataset.sev);setSev(on.includes('red')?'red':on.includes('amber')?'amber':on.length?'green':null)}ok()});
  s.querySelectorAll('.rag').forEach(b=>b.onclick=()=>{touched=true;setSev(b.dataset.sev);ok()});
  s.addEventListener('click',e=>{if(e.target===s||e.target.hasAttribute('data-x'))s.remove()});
  s.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')s.remove()});   // typing here must not drive the test (M, arrows...)
  go.onclick=async()=>{
    const qq=q||idQ(),LL=qq?LECT[qq.l]:null;
    const r={kind:qq?'question':'app',cats:[...s.querySelectorAll('.rpc input:checked')].map(i=>i.value),sev,note:$r('.rpnote').value.trim(),status:'new',at:Date.now(),
      src:window.QB_SHARED?'shared':'owner',view:view||''};
    if(qq)Object.assign(r,{qid:qq.id,lect:qq.l,lname:LL?(LL.short||LL.title||''):'',qt:qq.t||'',stem:strip(qq.s).slice(0,300),akt:q?(B&&B.akt?B.akt:0):(qq.id>=900000?Math.floor((qq.id-900000)/1000):0)});
    go.disabled=true;msg.className='rpmsg';msg.textContent='Sending…';
    let a=null;try{a=window.qbAuth?await window.qbAuth():null}catch(e){}
    if(a){try{const d=await fbDoc(a.tok,'reports',{method:'POST',body:JSON.stringify({fields:rptFields(r,a)})});if(d.error)throw new Error(d.error.message);
        s.remove();rptFlush();toast('Report sent. Thank you!');if(!window.QB_SHARED)rptPoll(true);return}
      catch(x){if(!(x instanceof TypeError)){msg.className='rpmsg bad';msg.textContent='Could not send it ('+(x.message||x)+'). Try again.';go.disabled=false;return}}}
    const all=rq();all.push(r);localStorage.setItem('qb-rq',JSON.stringify(all));
    s.remove();toast(a?'No internet: saved, it will be sent automatically.':'Saved. It will be sent once you are signed in'+(window.QB_SHARED?'.':' (press Users once).'));
  };
  setTimeout(()=>s.querySelector('.rpc input').focus(),50);
}
function toast(t,btn,fn){document.querySelectorAll('.qtoast').forEach(x=>x.remove());const d=document.createElement('div');d.className='qtoast';d.setAttribute('role','status');
  d.innerHTML=`<span>${t}</span>${btn?`<button class="btn pri">${btn}</button>`:''}<button class="qtx" aria-label="Close">✕</button>`;document.body.appendChild(d);
  if(btn)d.querySelector('.btn').onclick=()=>{d.remove();fn&&fn()};d.querySelector('.qtx').onclick=()=>d.remove();
  setTimeout(()=>d.classList.add('in'),10);setTimeout(()=>{if(document.body.contains(d)){d.classList.remove('in');setTimeout(()=>d.remove(),400)}},btn?20000:4000)}
/* ---- Ali's inbox ---- */
let RPTS=null,rptBusy=false;
async function rptLoad(){
  const a=await window.qbAuth();if(!a)throw new Error('NOSIGN');
  const out=[];let page='';
  do{const d=await fbDoc(a.tok,`reports?pageSize=300${page?'&pageToken='+page:''}`);if(d.error)throw new Error(d.error.message);
    (d.documents||[]).forEach(x=>{const r={id:x.name.split('/').pop()};for(const k in x.fields||{})r[k]=fsGet(x.fields[k]);out.push(r)});page=d.nextPageToken||''}while(page);
  return RPTS=out}
async function rptPoll(quiet){   // Ali's dashboard: badge + pop-up when someone reports something new
  if(window.QB_SHARED||rptBusy||document.hidden)return;rptBusy=true;
  try{await rptFlush();const old=new Set(JSON.parse(localStorage.getItem('qb-rseen')||'null')||[]),first=!localStorage.getItem('qb-rseen');
    const rs=await rptLoad(),fresh=rs.filter(r=>r.status==='new'&&!old.has(r.id));
    if(first)localStorage.setItem('qb-rseen',JSON.stringify(rs.map(r=>r.id)));
    rptBadge();
    const others=fresh.filter(r=>r.src!=='owner');
    if(!quiet&&!first&&others.length&&!document.querySelector('.fbw')){const r=others.sort((a,b)=>b.at.localeCompare(a.at))[0];
      toast(others.length>1?`<b>${others.length} new error reports</b> (latest from ${esc(r.by)})`:`<b>New ${RAG[r.sev]?RAG[r.sev][0].toLowerCase():''} report</b> from ${esc(r.by)}${r.qid?' on Q'+r.qid:''}`,'Open inbox',feedbackView)}
  }catch(e){}
  rptBusy=false}
function rptBadge(){const n=(RPTS||[]).filter(r=>r.status==='new').length,red=(RPTS||[]).some(r=>r.status==='new'&&r.sev==='red');
  document.querySelectorAll('.fbbadge').forEach(b=>{b.textContent=n;b.hidden=!n;b.classList.toggle('red',red)})}
if(!window.QB_SHARED&&FBON){setTimeout(()=>rptPoll(true),2500);setInterval(()=>rptPoll(false),60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)rptPoll(false)})}
else if(FBON){setTimeout(rptFlush,8000);addEventListener('online',()=>setTimeout(rptFlush,3000));
  setTimeout(rptReplies,12000);setInterval(rptReplies,300000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(rptReplies,1500)})}
/* Ali's replies to your reports (5 Dec 2026): each shared copy checks its own reports (Firestore lets a person read only
   the reports they sent) and shows any new reply from Ali once, then marks it seen (replySeen, the only field they may change). */
let rplyBusy=false;
async function rptReplies(){
  if(!window.QB_SHARED||!FBON||rplyBusy||document.hidden||document.querySelector('.auth,.scrim,.qblock')||(typeof view!=='undefined'&&view==='test'))return;
  rplyBusy=true;
  try{const a=window.qbAuth?await window.qbAuth():null;if(!a)return;
    const res=await fetch(`https://firestore.googleapis.com/v1/projects/${FB.project}/databases/(default)/documents:runQuery`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+a.tok},
      body:JSON.stringify({structuredQuery:{from:[{collectionId:'reports'}],where:{fieldFilter:{field:{fieldPath:'byUid'},op:'EQUAL',value:{stringValue:a.uid}}}}})}).then(r=>r.json());
    const seen=JSON.parse(localStorage.getItem('qb-rply-seen')||'{}');
    const rs=(Array.isArray(res)?res:[]).filter(x=>x.document).map(x=>{const o={id:x.document.name.split('/').pop()};for(const k in x.document.fields||{})o[k]=fsGet(x.document.fields[k]);return o})
      .filter(o=>o.reply&&o.replyAt&&seen[o.id]!==o.replyAt&&!(o.replySeen&&o.replySeen>=o.replyAt)).sort((x,y)=>String(x.replyAt).localeCompare(String(y.replyAt)));
    if(!rs.length||document.querySelector('.scrim'))return;
    const day=x=>new Date(x).toLocaleDateString(undefined,{day:'numeric',month:'short'});
    modal(rs.length>1?'Ali replied to your reports':'Ali replied to your report',rs.map(o=>`<div class="rply"><p class="hint" style="margin:0">Your report ${o.qid?`on question ${o.qid}${o.lname?' · '+esc(o.lname):''}${o.akt?' · AKT '+o.akt:''}`:'about the app'} · ${day(o.at)}</p>${o.note?`<blockquote>${esc(o.note)}</blockquote>`:''}<div class="rplytxt">${esc(o.reply)}</div></div>`).join(''),[{label:'Got it',cls:'pri'}]);
    const now=new Date();
    rs.forEach(o=>{seen[o.id]=o.replyAt;fbDoc(a.tok,`reports/${o.id}?updateMask.fieldPaths=replySeen`,{method:'PATCH',body:JSON.stringify({fields:{replySeen:{timestampValue:now.toISOString()}}})}).catch(()=>{})});
    localStorage.setItem('qb-rply-seen',JSON.stringify(seen));
  }catch(e){}finally{rplyBusy=false}}
function rptText(r){   // what to paste to Claude
  const q=r.qid?BY[r.qid]:null,L=q?LECT[q.l]:null,cat=c=>((r.kind==='app'?RPT_A:RPT_Q).find(x=>x[0]===c)||[c,c])[1];
  const strip=h=>String(h||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  let t=`Med QBank error report ${r.id} [${(r.sev||'').toUpperCase()}, ${RST[r.status]||r.status}]\nFrom ${r.by} (${r.src}) on ${new Date(r.at).toLocaleString()}\nProblem: ${(r.cats||[]).map(cat).join('; ')}\n${r.note?'Their note: '+r.note+'\n':''}${r.fix?'My note: '+r.fix+'\n':''}`;
  if(q){t+=`Question ID ${q.id} (lecture key ${q.l}, ${L?L.short||L.title:''}${r.akt?', AKT '+r.akt:''}), topic: ${q.t||''}\nStem: ${strip(q.s)}\n`;
    if(q.a)t+=`Accepted answers: ${q.a.join(' | ')}\n`;else t+=q.o.map((o,i)=>`${i?'  ':'* '}${'ABCDE'[i]}. ${strip(o)}${i?'':'  (marked correct)'}`).join('\n')+'\n';
    t+=`Explanation: ${strip(q.e).slice(0,900)}\n`}
  else t+=`App problem (seen on: ${r.view||'?'})\n`;
  return t}
async function feedbackView(){
  document.querySelectorAll('.scrim.fbw').forEach(x=>x.remove());
  const s=document.createElement('div');s.className='scrim fbw';
  s.innerHTML=`<div class="modal fbm" role="dialog" aria-modal="true" aria-labelledby="fbh"><header id="fbh">Feedback inbox</header><div class="mb"><p>Loading…</p></div>
   <div class="mf"><span class="hint fbupd" style="margin-right:auto"></span><button class="btn fbcopyall">Copy open reports for Claude</button><button class="btn" data-x>Close</button></div></div>`;
  document.body.appendChild(s);const mb=s.querySelector('.mb');
  const F=JSON.parse(sessionStorage.getItem('qb-fbf')||'null')||{st:'open',sev:'all'};
  const open=new Set(),drafts={};
  const when=x=>new Date(x).toLocaleString(undefined,{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  const ago=x=>{const m=Math.round((Date.now()-new Date(x))/60e3);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'};
  const strip=h=>String(h||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  const isOpen=r=>r.status==='new'||r.status==='fixing';
  const SO={red:0,amber:1,green:2},TO={new:0,fixing:1,fixed:2,dismissed:3};
  function qHTML(r){const q=r.qid?BY[r.qid]:null;if(!q)return r.qid?'<p class="hint">This question is no longer in the bank.</p>':'';
    return `<div class="fbq"><div class="fbqs">${q.s}</div>${q.a?`<p><b>Accepted:</b> ${q.a.map(esc).join(' · ')}</p>`:`<ol type="A">${q.o.map((o,i)=>`<li${i?'':' class="ok"'}>${o}${i?'':' <b>✓ marked correct</b>'}</li>`).join('')}</ol>`}<details><summary>Explanation</summary><div>${q.e||''}</div></details></div>`}
  function draw(){
    if(!RPTS)return;
    const all=RPTS,cnt=k=>all.filter(r=>isOpen(r)&&r.sev===k).length;
    const rs=all.filter(r=>(F.st==='all'||(F.st==='open'?isOpen(r):r.status===F.st))&&(F.sev==='all'||r.sev===F.sev))
      .sort((a,b)=>(TO[a.status]-TO[b.status])||(SO[a.sev]-SO[b.sev])||String(b.at).localeCompare(String(a.at)));
    const sc=mb.querySelector('.fbl'),top=sc?sc.scrollTop:0;
    const chip=(k,v,lab,n)=>`<button class="fchip${F[k]===v?' on':''}" data-f="${k}" data-v="${v}">${lab}${n!=null?` <b>${n}</b>`:''}</button>`;
    mb.innerHTML=`<div class="fbsum">${Object.keys(RAG).map(k=>`<button class="fbs ${k}${F.sev===k?' on':''}" data-f="sev" data-v="${F.sev===k?'all':k}"><b>${cnt(k)}</b><span>${RAG[k][0]} open</span></button>`).join('')}
       <div class="fbs tot"><b>${all.filter(r=>r.status==='new').length}</b><span>New</span></div><div class="fbs tot"><b>${all.length}</b><span>All time</span></div></div>
     <div class="fbfil">${chip('st','open','Open',all.filter(isOpen).length)}${Object.keys(RST).map(k=>chip('st',k,RST[k],all.filter(r=>r.status===k).length)).join('')}${chip('st','all','All')}
       <span class="fbsep"></span>${chip('sev','all','Any rank')}${Object.keys(RAG).map(k=>chip('sev',k,RAG[k][0])).join('')}</div>
     <div class="fbl">${rs.map(r=>{const q=r.qid?BY[r.qid]:null,cat=c=>((r.kind==='app'?RPT_A:RPT_Q).find(x=>x[0]===c)||[c,c])[1];
       return `<article class="fbr ${r.sev||'green'} st-${r.status}" data-id="${r.id}">
        <div class="fbtop"><span class="fbdot ${r.sev}" title="${RAG[r.sev]?RAG[r.sev][1]:''}"></span>
         <b class="fbtitle">${r.kind==='app'?'App problem':`Question ID ${r.qid} · ${esc(r.lname||'')}${r.akt?` · AKT ${r.akt}`:''}`}</b>
         ${r.status==='new'?'<span class="fbnew">NEW</span>':''}<span class="fbwho">by <b>${esc(r.by||'?')}</b>${r.src==='owner'?' (you)':''} · <time title="${when(r.at)}">${when(r.at)} · ${ago(r.at)}</time></span></div>
        ${q?`<p class="fbstem">${esc(strip(q.s).slice(0,170))}${strip(q.s).length>170?'…':''}</p>`:''}
        <div class="fbcats">${(r.cats||[]).map(c=>`<span>${esc(cat(c))}</span>`).join('')}</div>
        ${r.note?`<blockquote>${esc(r.note)}</blockquote>`:''}
        <div class="fbctl"><span class="fbl2">Rank</span>${Object.keys(RAG).map(k=>`<button class="rg ${k}${r.sev===k?' on':''}" data-set="sev" data-v="${k}" title="${RAG[k][1]}">${RAG[k][0]}</button>`).join('')}
         <span class="fbl2">Status</span>${Object.keys(RST).map(k=>`<button class="stb${r.status===k?' on':''}" data-set="status" data-v="${k}">${RST[k]}</button>`).join('')}
         <span class="fbsp"></span>${q?`<button class="lnk" data-qv>${open.has(r.id)?'Hide question':'Show question'}</button>`:''}<button class="lnk" data-cl>Copy for Claude</button><button class="lnk dng" data-del>Delete</button></div>
        <input class="fbfix" data-fix placeholder="Your note (what you changed, or why not)" value="${esc(r.fix||'')}" maxlength="500">
        ${r.src==='owner'||!r.byUid?'':`<div class="fbrep"><textarea class="fbreply" data-reply rows="2" maxlength="2000" placeholder="Reply to ${esc(r.by||'them')}: they see it in their Med QBank">${esc(drafts[r.id]!=null?drafts[r.id]:(r.reply||''))}</textarea>
         <div class="fbrepb"><button class="btn pri" data-sendreply>${r.replyAt?'Update reply':'Send reply'}</button><span class="hint">${r.replyAt?`Reply sent ${when(r.replyAt)}${r.replySeen&&r.replySeen>=r.replyAt?' · seen ✓':' · not seen yet'}`:''}</span></div></div>`}
        ${open.has(r.id)?qHTML(r):''}
       </article>`}).join('')||`<p class="fbempty">${all.length?'Nothing here with these filters.':'No reports yet. When someone presses <b>Report</b> on a question, it appears here.'}</p>`}</div>`;
    const sc2=mb.querySelector('.fbl');if(sc2)sc2.scrollTop=top;
    s.querySelector('.fbupd').textContent='Updates every 30 s · '+new Date().toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'});
  }
  async function patch(r,fields){const a=await window.qbAuth();if(!a)throw new Error('Sign in with Users first');
    fields.updatedAt=new Date();const f={},m=Object.keys(fields).map(k=>{f[k]=fsVal(fields[k]);return 'updateMask.fieldPaths='+k}).join('&');
    const d=await fbDoc(a.tok,`reports/${r.id}?${m}`,{method:'PATCH',body:JSON.stringify({fields:f})});if(d.error)throw new Error(d.error.message);
    Object.assign(r,fields,{updatedAt:fields.updatedAt.toISOString()})}
  const fail=x=>modal('Could not save that',esc(x.message||x)+'<br><br>Check your internet and try again.',[{label:'OK',cls:'pri'}]);
  async function copy(t){let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(e){const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();try{ok=document.execCommand('copy')}catch(_){}ta.remove()}
    toast(ok?'Copied. Paste it to Claude, or just tell Claude "/feedback".':'Could not copy. Tell Claude "/feedback" instead.')}
  mb.addEventListener('click',async e=>{
    const f=e.target.closest('[data-f]');if(f){F[f.dataset.f]=f.dataset.v;sessionStorage.setItem('qb-fbf',JSON.stringify(F));return draw()}
    const card=e.target.closest('.fbr');if(!card)return;const r=RPTS.find(x=>x.id===card.dataset.id);if(!r)return;
    const b=e.target.closest('[data-set]');
    if(b){if(r[b.dataset.set]===b.dataset.v)return;b.disabled=true;try{await patch(r,{[b.dataset.set]:b.dataset.v});draw();rptBadge()}catch(x){b.disabled=false;fail(x)}return}
    if(e.target.closest('[data-sendreply]')){const t=card.querySelector('[data-reply]').value.trim();if(!t)return toast('Type a reply first.');
      const sb=e.target.closest('[data-sendreply]');sb.disabled=true;
      try{await patch(r,{reply:t,replyAt:new Date()});delete drafts[r.id];draw();toast('Reply sent to '+esc(r.by||'them')+'. They see it next time Med QBank checks (within 5 minutes).')}catch(x){sb.disabled=false;fail(x)}return}
    if(e.target.closest('[data-qv]')){open.has(r.id)?open.delete(r.id):open.add(r.id);return draw()}
    if(e.target.closest('[data-cl]'))return copy(rptText(r));
    if(e.target.closest('[data-del]'))return modal('Delete this report?','It is removed for good. To keep a record, set it to <b>Fixed</b> or <b>Dismissed</b> instead.',[{label:'Cancel'},{label:'Delete',cls:'danger',fn:async()=>{
      try{const a=await window.qbAuth();const d=await fbDoc(a.tok,'reports/'+r.id,{method:'DELETE'});if(d&&d.error)throw new Error(d.error.message);RPTS=RPTS.filter(x=>x!==r);draw();rptBadge()}catch(x){fail(x)}}}]);
  });
  mb.addEventListener('change',async e=>{const i=e.target.closest('[data-fix]');if(!i)return;const r=RPTS.find(x=>x.id===i.closest('.fbr').dataset.id);
    if(r&&i.value.trim()!==(r.fix||''))try{await patch(r,{fix:i.value.trim()})}catch(x){fail(x)}});
  mb.addEventListener('input',e=>{const i=e.target.closest('[data-reply]');if(i)drafts[i.closest('.fbr').dataset.id]=i.value});
  mb.addEventListener('keydown',e=>e.stopPropagation());
  s.querySelector('.fbcopyall').onclick=()=>{const o=(RPTS||[]).filter(isOpen).sort((a,b)=>SO[a.sev]-SO[b.sev]);copy(o.length?o.map(rptText).join('\n---\n'):'No open reports.')};
  s.addEventListener('click',e=>{if(e.target===s||e.target.hasAttribute('data-x'))s.remove()});
  async function load(first){
    if(!document.body.contains(s))return;
    try{await rptFlush();await rptLoad();
      if(first){const seen=new Set(JSON.parse(localStorage.getItem('qb-rseen')||'[]'));RPTS.forEach(r=>seen.add(r.id));localStorage.setItem('qb-rseen',JSON.stringify([...seen]))}
      if(!mb.querySelector('.fbfix:focus,.fbreply:focus'))draw();rptBadge()}
    catch(x){if(x.message==='NOSIGN'){s.remove();return modal('Sign in first','Press <b>Users</b> and sign in with your Med QBank account once. The inbox uses the same sign-in.',[{label:'Open Users',cls:'pri',fn:usersView},{label:'Close'}])}
      if(first)mb.innerHTML=`<p>Could not load reports (${esc(x.message||x)}). Check your internet and try again.</p>`}}
  await load(true);
  const iv=setInterval(()=>{if(!document.body.contains(s))return clearInterval(iv);load(false)},30000);
}
/* ================= BACKUP: move progress between the claude.ai page and the standalone copy ================= */
function mergeProgress(o){
  if(!o||typeof o!=='object'||!o.hist||!Array.isArray(o.blocks))throw new Error('This is not a QBank backup.');
  let added=0;const wasEmpty=!Object.keys(S.hist).length&&!S.blocks.length;
  for(const id in o.hist){const mine=S.hist[id]||[],seen=new Set(mine.map(a=>a.ts));(o.hist[id]||[]).forEach(a=>{if(!seen.has(a.ts)){mine.push(a);added++}});mine.sort((a,b)=>a.ts-b.ts);if(mine.length)S.hist[id]=mine}
  const byC=new Map(S.blocks.map(b=>[b.created,b]));let nb=0;
  const prog=b=>(b.done?1e6:0)+b.qs.filter(x=>x.sel!=null).length;
  o.blocks.filter(b=>b.qs.every(x=>BY[x.id])).forEach(b=>{const m=byC.get(b.created);
    if(m){if(prog(b)>prog(m))Object.assign(m,b,{no:m.no});return}
    S.seq=Math.max(S.seq||0,...S.blocks.map(x=>x.no),0)+1;b.no=S.seq;S.blocks.push(b);nb++});
  S.blocks.sort((a,b)=>a.created-b.created);
  for(const id in o.flags||{})if(o.flags[id])S.flags[id]=true;
  for(const id in o.ex||{})if(o.ex[id]&&!(id in S.ex))S.ex[id]=true;
  for(const id in o.notes||{})if(o.notes[id]&&!S.notes[id])S.notes[id]=o.notes[id];
  if(wasEmpty&&o.prefs)S.prefs=Object.assign(S.prefs,o.prefs);   // a fresh copy takes on your lecture/topic selections
  save();return {added,nb};
}
function openBackup(){
  const data=JSON.stringify(S);
  modal('Backup your progress',`<p style="margin:0 0 8px"><b>Export</b>: copy this text (it is all your answers, tests, marks and notes).</p>
   <textarea id="bkout" readonly style="width:100%;height:90px;font:12px monospace">${esc(data)}</textarea>
   <p style="margin:4px 0 14px"><button class="btn" id="bkcopy">Copy</button> <span class="hint" id="bkmsg">${(data.length/1024).toFixed(0)} KB</span></p>
   <p style="margin:0 0 8px"><b>Import</b>: paste a backup from your other copy here. It is merged with what is already here; nothing is deleted.</p>
   <textarea id="bkin" placeholder="Paste backup here" style="width:100%;height:90px;font:12px monospace"></textarea>`,
   [{label:'Close'},{label:'Import',cls:'pri',fn:()=>{const t=bkin.value.trim();if(!t)return;
     try{const r=mergeProgress(JSON.parse(t));renderHome();modal('Imported',`Merged <b>${r.added}</b> answers and <b>${r.nb}</b> tests into this copy.`,[{label:'OK',cls:'pri'}])}
     catch(e){modal('Import failed',esc(e.message||'Could not read that text.'),[{label:'OK',cls:'pri'}])}}}]);
  const bkin=document.getElementById('bkin'),out=document.getElementById('bkout');
  document.getElementById('bkcopy').onclick=async()=>{out.select();let ok=false;try{await navigator.clipboard.writeText(data);ok=true}catch(e){try{ok=document.execCommand('copy')}catch(_){}}
    document.getElementById('bkmsg').textContent=ok?'Copied. Now open the other copy, press Backup and paste under Import.':'Select the text above and copy it (Cmd+C).'};
}

/* ================= EVENTS ================= */
app.addEventListener('click',e=>{
  const mw=e.target.closest('.modw[data-mod]');if(mw&&!e.target.closest('[data-act]')){setMod(mw.dataset.mod);return renderHome()}
  const t=e.target.closest('[data-act],[data-pos],[data-go],[data-mode],[data-resume],[data-review],[data-reviewbad],[data-results],[data-open],[data-aktgo],[data-aktres],[data-aktopen],[data-aktf],[data-aktft],[data-remove]');if(!t)return;
  const d=t.dataset;
  if(d.aktgo){return startAKT(+d.aktgo)}
  if(d.aktres){aktF={res:'all',ft:null};return renderAKT(S.blocks.find(x=>x.no==d.aktres))}
  if(d.aktopen!=null){e.preventDefault();B.idx=+d.aktopen;return openTest(B)}
  if(d.aktf!=null||d.aktft!=null){if(d.aktf!=null)aktF.res=d.aktf;else aktF.ft=d.aktft||null;
    document.querySelectorAll('.akt [data-aktf]').forEach(b=>b.classList.toggle('on',b.dataset.aktf===aktF.res));
    document.querySelectorAll('.akt [data-aktft]').forEach(b=>b.classList.toggle('on',(b.dataset.aktft||null)===aktF.ft));
    $('#aktlist').innerHTML=aktList(B);return}
  if(d.pos!=null){if(B&&B.done){const x=B.qs[B.idx];if(hidAns(x)){TRY[B.no+':'+x.id]=+d.pos;return render()}return}return choose(+d.pos)}
  if(d.go!=null){go(+d.go);if(innerWidth<900){navOpen=false;render()}return}
  if(d.mode){S.prefs.mode=d.mode;save();return renderHome()}
  if(d.remove){const b=S.blocks.find(x=>x.no==d.remove);if(!b)return;
    const na=b.qs.filter(x=>x.sel!=null||(x.ans&&String(x.ans).trim())).length;
    const sure=()=>modal('Delete '+na+' answer'+(na===1?'':'s')+'?','This takes <b>'+na+'</b> answer'+(na===1?'':'s')+' from test #'+b.no+' out of your progress and scores, and those questions go back to unused if this was their only attempt. <b>This cannot be undone.</b>',[{label:'Keep my answers',cls:'pri'},{label:'Delete '+na+' answer'+(na===1?'':'s'),cls:'danger',fn:()=>removeBlock(b.no,false)}]);
    return modal('Remove test #'+b.no+'?',na?'Remove it from '+(b.done?'Previous tests':'your suspended tests')+'. Its <b>'+na+'</b> answer'+(na===1?' stays':'s stay')+' in your progress and scores unless you choose to delete '+(na===1?'it':'them')+'.':'This test has no answers, so nothing is lost from your progress.',
      na?[{label:'Cancel'},{label:'Remove test, keep answers',cls:'pri',fn:()=>removeBlock(b.no,true)},{label:'Delete answers too…',cls:'danger',fn:sure}]:[{label:'Cancel'},{label:'Remove test',cls:'pri',fn:()=>removeBlock(b.no,true)}])}
  if(d.resume){const b=S.blocks.find(x=>x.no==d.resume);return openTest(b)}
  if(d.review){const b=S.blocks.find(x=>x.no==d.review);b.idx=0;return openTest(b)}
  if(d.reviewbad){const b=S.blocks.find(x=>x.no==d.reviewbad);const i=b.qs.findIndex(x=>!isOk(x));b.idx=Math.max(0,i);navOpen=true;return openTest(b)}
  if(d.results){return renderResults(S.blocks.find(x=>x.no==d.results))}
  if(d.open!=null){B.idx=+d.open;return openTest(B)}
  switch(d.act){
    case 'nav':navOpen=!navOpen;return render();
    case 'prev':return go(B.idx-1);
    case 'next':return go(B.idx+1);
    case 'exq':{const id=B.qs[B.idx].id;S.ex[id]=!EXQ(id);save();return render()}
    case 'flag':{const id=B.qs[B.idx].id;S.flags[id]=!S.flags[id];if(!S.flags[id])delete S.flags[id];save();return render()}
    case 'submit':return submit();
    case 'hideans':S.prefs.hideAns=!S.prefs.hideAns;SHOWN.clear();save();return render();
    case 'reveal':{const x=B.qs[B.idx],k=B.no+':'+x.id;if(isVSA(BY[x.id])){const v=document.getElementById('vsa');if(v&&v.value.trim())TRY[k]=v.value.trim()}SHOWN.add(k);return render()}
    case 'iwasright':case 'undoright':{const x=B.qs[B.idx];x.ov=d.act==='iwasright'?true:null;const h=S.hist[x.id];if(h&&h.length)h[h.length-1].c=isOk(x);save();return render()}
    case 'theme':toggleTheme();document.querySelectorAll('[data-act=theme]').forEach(x=>{x.querySelector('svg').outerHTML=I.theme()});return;
    case 'help':return pop('help','How to use this test',helpHTML(),360);
    case 'ref':case 'ref2':return pop('ref','Reference',refHTML(),380);
    case 'notes':return openNotes();
    case 'calc':return openCalc();
    case 'suspend':return modal('Suspend block','Your answers and remaining time are saved. Resume it any time from the dashboard.',[{label:'Cancel'},{label:'Suspend',cls:'pri',fn:()=>{save();closePops();renderHome()}}]);
    case 'end':{const un=B.qs.filter(x=>x.sel==null).length;return modal('End block',`${un?`You have <b>${un}</b> unanswered question${un===1?'':'s'}; they will be marked as omitted. `:''}Are you sure you want to end this block?`,[{label:'No'},{label:'Yes, end block',cls:'danger',fn:()=>endBlock(false)}])}
    case 'results':closePops();return B.akt?renderAKT(B):renderResults(B);
    case 'home':return renderHome();
    case 'hub':setMod(null);return renderHub();
    case 'allon':S.prefs.lectOff={};S.prefs.topicOff={};save();return renderHome();
    case 'expandall':document.querySelectorAll('details.lrow:not([hidden])').forEach(x=>{x.open=true;openL.add(+x.dataset.l)});return;
    case 'collapseall':document.querySelectorAll('details.lrow').forEach(x=>x.open=false);openL.clear();return;
    case 'lall':case 'lnone':case 'lonly':{const l=+d.l,P=S.prefs;
      if(d.act==='lonly')ORDER.forEach(k=>{if(k!==l)P.lectOff[k]=true});
      if(d.act==='lnone')P.lectOff[l]=true;else{delete P.lectOff[l];topicsOf(l).forEach(t=>delete P.topicOff[l+'|'+t])}
      save();return renderHome()}
    case 'alloff':ORDER.forEach(l=>S.prefs.lectOff[l]=true);save();return renderHome();
    case 'mall':case 'monly':{const P=S.prefs;ORDER.forEach(l=>{if(modOf(l)===d.m){delete P.lectOff[l];topicsOf(l).forEach(x=>delete P.topicOff[l+'|'+x])}else if(d.act==='monly')P.lectOff[l]=true});save();return renderHome()}
    case 'generate':return generate();
    case 'backup':return openBackup();
    case 'users':return usersView();
    case 'feedback':return feedbackView();
    case 'report':return reportDialog(B.qs[B.idx].id);
    case 'reportapp':return reportDialog(null);
    case 'reset':return modal('Reset all progress','This clears every answer, mark, note and test in this browser. It cannot be undone.',[{label:'Cancel'},{label:'Reset',cls:'danger',fn:()=>{try{localStorage.removeItem(KEY)}catch(e){}try{sessionStorage.removeItem(KEY+'-live')}catch(e){}S=load();renderHome()}}]);
  }
});
app.addEventListener('change',e=>{
  const t=e.target,P=S.prefs;
  if(t.name==='pool'){P.pool=t.value}
  else if(t.dataset.lect){const l=+t.dataset.lect;
    if(t.checked){delete P.lectOff[l];const tp=topicsOf(l);if(tp.every(x=>P.topicOff[l+'|'+x]))tp.forEach(x=>delete P.topicOff[l+'|'+x])}   // ticking a lecture with no topics left selects them all
    else P.lectOff[l]=true}
  else if(t.dataset.topic){const k=t.dataset.topic,l=+k.split('|')[0];
    if(P.lectOff[l]){delete P.lectOff[l];topicsOf(l).forEach(x=>P.topicOff[l+'|'+x]=true)}   // topic in an unticked lecture: study just that topic
    if(t.checked)delete P.topicOff[k];else P.topicOff[k]=true;
    if(topicsOf(l).every(x=>P.topicOff[l+'|'+x]))P.lectOff[l]=true}
  else if(t.id==='nq'){P.n=parseInt(t.value)||20;save();return}
  else return;
  save();renderHome();
});
app.addEventListener('input',e=>{if(e.target.id==='lsearch'){lq=e.target.value;applySearch()}});
app.addEventListener('input',e=>{if(e.target.id!=='vsa'||view!=='test')return;const x=B.qs[B.idx];if(revealed(x))return;x.ans=e.target.value;x.sel=x.ans.trim()?0:null;save();const b=document.querySelector('[data-act=submit]');if(b)b.disabled=x.sel==null});
app.addEventListener('keydown',e=>{const mw=e.target.closest&&e.target.closest('.modw[data-mod]');if(mw&&(e.key==='Enter'||e.key===' ')){e.preventDefault();setMod(mw.dataset.mod);renderHome()}});   // home-page widgets work from the keyboard
app.addEventListener('keydown',e=>{if(e.target.id==='vsa'&&e.key==='Enter'&&B&&B.mode==='tutor'){e.preventDefault();submit()}});
app.addEventListener('contextmenu',e=>{const c=e.target.closest('.choice');if(!c||view!=='test')return;e.preventDefault();const x=B.qs[B.idx];if(revealed(x))return;const pos=+c.dataset.pos;x.strike=x.strike.includes(pos)?x.strike.filter(p=>p!==pos):[...x.strike,pos];save();render()});
app.addEventListener('mouseup',e=>{
  if(view!=='test')return;const stem=$('#stem');if(!stem||!stem.contains(e.target))return;
  const sel=getSelection();if(!sel||sel.isCollapsed||!sel.rangeCount)return;
  const r=sel.getRangeAt(0);if(!stem.contains(r.commonAncestorContainer))return;
  try{const m=document.createElement('mark');r.surroundContents(m);sel.removeAllRanges();B.qs[B.idx].hl=stem.innerHTML;save()}catch(err){}
});
app.addEventListener('dblclick',e=>{const m=e.target.closest('#stem mark');if(!m)return;m.replaceWith(...m.childNodes);B.qs[B.idx].hl=$('#stem').innerHTML;save()});
document.addEventListener('keydown',e=>{
  if(view!=='test'||e.target.closest('textarea,input')||document.querySelector('.scrim'))return;
  const k=e.key.toUpperCase();
  if('ABCDE'.includes(k)&&k.length===1){choose('ABCDE'.indexOf(k));e.preventDefault()}
  else if(k==='ENTER'){e.preventDefault();if(e.target.closest('.choice'))choose(+e.target.closest('.choice').dataset.pos);else if(B.mode==='tutor')submit()}
  else if(k==='ARROWRIGHT'||k==='N'){e.preventDefault();go(B.idx+1)}
  else if(k==='ARROWLEFT'||k==='P'){e.preventDefault();go(B.idx-1)}
  else if(k==='M'){e.preventDefault();const id=B.qs[B.idx].id;S.flags[id]=!S.flags[id];if(!S.flags[id])delete S.flags[id];save();render()}
});
/* no Mac error beep: a plain key press outside a text box that the page doesn't use is swallowed (the app's web view beeps for unhandled keys) */
document.addEventListener('keydown',e=>{if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey)return;if(e.target.closest&&e.target.closest('textarea,input,select,[contenteditable]'))return;
  if(e.key.length===1&&e.key!==' '||['Enter','ArrowLeft','ArrowRight','Backspace','Delete','Escape'].includes(e.key))e.preventDefault()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});

/* LEARN-UI-START  (spliced into index.html by tools/splice_learn.py; edit learn_ui.js, then run the splice)
   Ali, 12 Dec 2026: three owner-only parts of a module dashboard, fed by tools/learn.py <CODE>:
   1. LEARN THE LECTURE: numbered lecture tiles; each section = slides (+ speaker notes + learning aids) -> study guide -> video chapter -> questions,
      with a flashcard break half way.   2. STUDY GUIDES: a quiet PDF reader (contents + highlights sidebar, highlighter, search, zoom).
   3. MY PROGRESS: private tracker like the Progress Tracker sheet (RemNote goes per card + question-bank progress), refreshed by tools/plan/sync.py.
   Separate localStorage keys (qb-lx, qb-ghl, qb-gpos, qb-trk-conf); never touches neuro-qbank-v1. */
const LX={data:{},trk:null,st:null,g:null};
const lxGet=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||'null')||d}catch(e){return d}};
const lxSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const lxOn=()=>OWNER&&MOD&&LX.data[MOD]&&LX.data[MOD].lects.length;
const lxL=slug=>LX.data[MOD]&&LX.data[MOD].lects.find(x=>x.slug===slug);
const lxNum=L=>{const m=String(L.code||'').match(/(\d+[a-z]?)\s*$/i);return m?m[1]:'·'};
function lxLoad(code,file,v){return new Promise(r=>{const s=document.createElement('script');s.src=file+'?v='+v;s.charset='utf-8';s.onload=s.onerror=r;document.head.appendChild(s)})}
async function lxBoot(){
  if(!OWNER||!QB.learnMods)return;
  for(const c in QB.learnMods){QB.learnData=null;await lxLoad(c,'data/LEARN_'+c+'.js',QB.learnMods[c]);if(QB.learnData)LX.data[c]=QB.learnData;
    QB.trkData=null;await lxLoad(c,'data/TRK_'+c+'.js',Date.now());if(QB.trkData)(LX.trk=LX.trk||{})[c]=QB.trkData;
    QB.pathData=null;await lxLoad(c,'data/LEARN_'+c+'_path.js',Date.now());if(QB.pathData)(LX.path=LX.path||{})[c]=QB.pathData}}
async function lxTrkRefresh(){if(!MOD)return;QB.trkData=null;await lxLoad(MOD,'data/TRK_'+MOD+'.js',Date.now());if(QB.trkData)(LX.trk=LX.trk||{})[MOD]=QB.trkData}

/* ---------- learning state ---------- */
const lxState=()=>lxGet('qb-lx',{});
function lxMark(slug,i,step){const s=lxState();const a=(s[slug]=s[slug]||{v:{},at:0});const k=String(i);a.v[k]=a.v[k]||{};a.v[k][step]=1;a.at=i;a.step=step;a.ts=Date.now();lxSet('qb-lx',s)}
function qStat(ids){let u=0,c=0;ids.forEach(id=>{const a=lastAttempt(id);if(a){u++;if(a.c)c++}});return{n:ids.length,u,c}}
function secDone(L,s){const v=((lxState()[L.slug]||{}).v||{})[s.i]||{};const steps=lxSteps(L,s).filter(x=>x!=='fc');return steps.every(x=>x==='qs'?(!s.qs.length||qStat(s.qs).u===s.qs.length||v.qs):v[x])}
function lxSteps(L,s){return ['sl','gd'].concat(s.ch&&L.vid?['vd']:[]).concat(s.qs.length?['qs']:[])}
const STEPN={sl:'Slides',gd:'Study guide',vd:'Video',qs:'Questions'};
const lxMid=L=>Math.floor(L.secs.length/2)-1;   // the flashcard break sits after this section

/* ---------- dashboard cards ---------- */
function learnCard(){
  if(!lxOn())return '';
  const st=lxState();
  return `<div class="card lxcard"><h2>Learn the lecture</h2><p class="sub">Work through each lecture in order, one section at a time: the slides with their speaker notes, the study guide, the video chapter, then the questions. A flashcard break comes half way.</p>
   <div class="lxgrid">${LX.data[MOD].lects.map(L=>{const done=L.secs.filter(s=>secDone(L,s)).length,pc=Math.round(done/L.secs.length*100),a=st[L.slug],cur=a&&L.secs[a.at];
     return `<button class="lxtile" data-lx="${esc(L.slug)}"><span class="lxn">${esc(lxNum(L))}</span><span class="lxt"><b>${esc(L.title)}</b><i>${esc(L.by||'')}</i></span>
      <span class="lxm"><span class="lxbar"><i style="width:${pc}%"></i></span><span>${done} of ${L.secs.length} sections${cur?' · next: '+esc(cur.t.replace(/^[\d.]+\s*/,'')):''}</span></span></button>`}).join('')}</div></div>`}

function guidesCard(){
  if(!lxOn())return '';
  const pos=lxGet('qb-gpos',{});
  return `<div class="card"><h2>Study guides</h2><p class="sub">Every lecture's study guide in a quiet reader, with the contents beside it, a highlighter and search. Each guide opens where you stopped.</p>
   <div class="gdgrid">${LX.data[MOD].lects.map(L=>{const p=pos[L.slug];return `<button class="gdtile" data-gd="${esc(L.slug)}"><span class="gdth" style="background-image:url(learn/${L.slug}/g01.jpg)"></span>
     <span class="tx"><b>${esc(L.title)}</b><span>${esc(L.code)} · ${L.pages.length} pages${p&&p>1?' · page '+p:''}</span></span></button>`}).join('')}</div></div>`}

/* Card counts match RemNote (Ali, 13 Dec 2026): a row is one rem's text cards or its image-occlusion boxes;
   c[8] = cards in the row, c[9] = cards remembered at least once, c[10] = 1 for image occlusion. */
const cN=cs=>cs.reduce((a,c)=>a+(c[8]||1),0),cL=cs=>cs.reduce((a,c)=>a+(c[9]!=null?c[9]:c[4]?1:0),0);
const cSplit=cs=>{const o=cs.filter(c=>c[10]),t=cs.filter(c=>!c[10]);return o.length?` (${cN(t)} flashcards + ${cN(o)} image occlusion)`:''};
/* Resets (Ali, 13 Dec 2026): My progress can start again for everything, a lecture or one section, for flashcards, questions or both.
   A reset only moves the point My progress counts from (qb-trk-reset = {'*'|lectId|lectId+'|'+secId: {fc: s, qs: s}}, plus T.reset for every copy);
   RemNote reviews and Med QBank answers are kept, so nothing else changes and a reset can be undone. */
const trkR=()=>lxGet('qb-trk-reset',{});
function trkSince(lid,sid,kind){const R=trkR(),T=LX.trk&&LX.trk[MOD],f=k=>(R[k]&&R[k][kind])||0;return Math.max(T&&T.reset||0,f('*'),lid?f(lid):0,sid?f(lid+'|'+sid):0)}
function cSt(c,t){if(!t||!c[11])return{g:c[3],l:c[9]!=null?c[9]:c[4]?1:0,last:c[5]};
  const rv=c[11].filter(r=>r[0]>=t),ok=new Set(rv.filter(r=>r[1]!=null&&r[1]>=1).map(r=>r[2]));return{g:rv.length,l:ok.size,last:rv.length?rv[rv.length-1][0]:0}}
function qSt(list){let u=0,c=0,rep=0;list.forEach(([id,t])=>{const h=(S.hist[id]||[]).filter(a=>(a.ts||0)>=t*1000);if(h.length){u++;if(h[h.length-1].c)c++;if(h.length>1)rep++}});return{n:list.length,u,c,rep}}
function trkCalc(){
  const T=LX.trk&&LX.trk[MOD];if(!T)return null;
  const qByT={};ALL.filter(q=>modOf(q.l)===MOD).forEach(q=>{(qByT[q.l+'|'+q.t]=qByT[q.l+'|'+q.t]||[]).push(q.id)});
  let cards=0,learnt=0,goes=0;const allQ=[],seen=new Set(),all=[];
  const lects=T.lects.map(l=>{const inSec=new Set();
    const secs=l.secs.map(s=>{const t=trkSince(l.id,s.id,'fc'),st=s.cards.map(c=>cSt(c,t)),tq=trkSince(l.id,s.id,'qs');
      const ids=l.keys.flatMap(k=>qByT[k+'|'+s.name.replace(/​/g,'').trim()]||[]);ids.forEach(id=>inSec.add(id));
      const ql=ids.map(id=>[id,tq]);
      return{s,st,n:cN(s.cards),l:st.reduce((a,x)=>a+x.l,0),g:st.reduce((a,x)=>a+x.g,0),last:Math.max(0,...st.map(x=>x.last)),ql,q:qSt(ql)}});
    const tl=trkSince(l.id,null,'qs'),ql=secs.flatMap(x=>x.ql).concat(ALL.filter(q=>l.keys.includes(q.l)&&!inSec.has(q.id)).map(q=>[q.id,tl]));
    ql.forEach(x=>{seen.add(x[0]);allQ.push(x)});all.push(...l.secs.flatMap(s=>s.cards));
    const L={l,secs,n:secs.reduce((a,x)=>a+x.n,0),lt:secs.reduce((a,x)=>a+x.l,0),g:secs.reduce((a,x)=>a+x.g,0),ql,q:qSt(ql)};
    cards+=L.n;learnt+=L.lt;goes+=L.g;return L});
  const tg=trkSince(null,null,'qs');ALL.filter(q=>modOf(q.l)===MOD&&!seen.has(q.id)).forEach(q=>allQ.push([q.id,tg]));
  return{T,lects,cards,learnt,goes,qs:qSt(allQ),split:cSplit(all)}}
const trkNumbers=trkCalc;
function trkReset(key,kinds){
  const R=trkR(),prev=JSON.stringify(R),conf=lxGet('qb-trk-conf',{}),pconf=JSON.stringify(conf),now=Math.floor(Date.now()/1000);
  Object.keys(R).forEach(k=>{if(key==='*'||k.startsWith(key+'|'))kinds.forEach(x=>delete R[k][x])});
  R[key]=R[key]||{};kinds.forEach(x=>R[key][x]=now);lxSet('qb-trk-reset',R);
  if(kinds.includes('fc')){Object.keys(conf).forEach(k=>{if(key==='*'||k===key||k.startsWith(key+'|'))delete conf[k]});lxSet('qb-trk-conf',conf)}
  renderTracker();toast('Progress reset','Undo',()=>{localStorage.setItem('qb-trk-reset',prev);localStorage.setItem('qb-trk-conf',pconf);renderTracker()})}
function trkResetDlg(pre){
  const T=LX.trk[MOD],nm=k=>{if(k==='*')return 'everything in '+MOD;const[a,b]=k.split('|'),l=T.lects.find(x=>x.id===a);return b?(l.secs.find(x=>x.id===b)||{}).name+' ('+l.title+')':l.title};
  let key=pre||'*',kind='both';
  modal('Reset my progress',`<div class="trs"><label class="trsl" for="trsk">What to reset</label>
    <select id="trsk" class="trsel"><option value="*">Everything in ${esc(MOD)}</option>${T.lects.filter(l=>l.secs.length||l.keys.length).map(l=>`<optgroup label="${esc(l.doc+'. '+l.title)}"><option value="${l.id}">Whole lecture: ${esc(l.title)}</option>${l.secs.map(s=>`<option value="${l.id}|${s.id}">${esc(s.name)}</option>`).join('')}</optgroup>`).join('')}</select>
    <div class="trsl">Which part</div><div class="trseg" role="radiogroup">${[['both','Both'],['fc','Flashcards'],['qs','Questions']].map(([v,t],i)=>`<label><input type="radio" name="trsw" value="${v}" ${i?'':'checked'}><span>${t}</span></label>`).join('')}</div>
    <p class="trsn">Your counts start again from zero. Your RemNote reviews and your answers in the question bank are kept, and you can undo straight after.</p></div>`,
    [{label:'Cancel'},{label:'Reset…',cls:'danger',fn:()=>{const what={both:'flashcards and questions',fc:'flashcards',qs:'questions'}[kind];
      modal('Are you sure?',`Reset your <b>${what}</b> progress for <b>${esc(nm(key))}</b>? My progress will count from now.`,
        [{label:'Cancel'},{label:'Yes, reset',cls:'danger',fn:()=>trkReset(key,kind==='both'?['fc','qs']:[kind])}])}}]);
  const sc=[...document.querySelectorAll('.scrim')].pop(),sel=sc.querySelector('#trsk');sel.value=key;
  sel.onchange=()=>key=sel.value;sc.querySelectorAll('[name=trsw]').forEach(r=>r.onchange=()=>kind=r.value)}
function trkCard(){
  if(!lxOn())return '';const n=trkNumbers();if(!n)return '';
  const pc=(a,b)=>b?Math.round(a/b*100):0;
  return `<div class="card trkcard"><div class="trkhead"><div><h2>My progress</h2><p class="sub">Private to you. Flashcards come from your RemNote reviews (updated every minute); questions from this bank.</p></div><button class="btn pri" data-trk="1">Open tracker</button></div>
   <div class="trkrings">
    ${ring(pc(n.learnt,n.cards),'Flashcards learnt',`${n.learnt} of ${n.cards}${n.split}`)}
    ${ring(n.cards?Math.min(100,Math.round(n.goes/n.cards/3*100)):0,'Review goes',`${n.goes} goes · ${(n.cards?n.goes/n.cards:0).toFixed(1)} per card`)}
    ${ring(pc(n.qs.u,n.qs.n),'Questions done',`${n.qs.u} of ${n.qs.n}`)}
    ${ring(pc(n.qs.c,n.qs.u),'Correct (last go)',`${n.qs.c} of ${n.qs.u}`)}</div></div>`}
function ring(p,label,sub){const r=26,C=2*Math.PI*r;return `<div class="trkring"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="tk"/><circle cx="32" cy="32" r="${r}" class="fg" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-p/100)}"/></svg><b>${p}%</b><span>${label}</span><i>${sub}</i></div>`}

/* ---------- shared page chrome ---------- */
function lxShell(sub,inner,cls){
  return `<div class="bar top lgbar mt-${MOD.toLowerCase()}"><div class="brand">Med QBank<small>${esc(MOD)} · ${sub}</small></div><div class="spacer"></div>
   <button class="ibtn" data-act="theme" aria-label="Dark mode" title="Dark mode">${I.theme()}</button><button class="btn" data-act="home">‹ Dashboard</button></div>
   <div class="home lg mt-${MOD.toLowerCase()} ${cls||''}">${inner}</div>`}
function lxLeave(){if(LX.v){LX.v.pause();LX.v=null}if(LX.io){LX.io.disconnect();LX.io=null}document.removeEventListener('keydown',lxKeys,true)}

/* ---------- guide pages (used by the reader and by the Learn "Study guide" step) ---------- */
const HLC=['#fde047','#86efac','#f9a8d4','#93c5fd'];
const ghl=()=>lxGet('qb-ghl',{});
function pageHTML(L,p){const pg=L.pages[p-1];return `<div class="gpage" data-p="${p}" style="aspect-ratio:1/${pg.r}"><img src="learn/${L.slug}/g${String(p).padStart(2,'0')}.jpg" alt="Page ${p}" loading="lazy" decoding="async"><div class="gwords"></div><div class="ghl"></div></div>`}
function pageWords(L,p){const out=[];L.pages[p-1].l.forEach(ln=>ln.forEach(w=>out.push(w)));return out}
function fillPage(L,el){if(el.dataset.f)return;el.dataset.f=1;const p=+el.dataset.p;
  el.querySelector('.gwords').innerHTML=pageWords(L,p).map((w,i)=>`<span data-w="${i}" style="left:${w[0]/10}%;top:${w[1]/10}%;width:${w[2]/10}%;height:${w[3]/10}%"></span>`).join('');paintHL(L,el)}
function paintHL(L,el,tmp){const p=+el.dataset.p,ws=pageWords(L,p),hs=((ghl()[L.slug]||{})[p]||[]).concat(tmp?[tmp]:[]);
  el.querySelector('.ghl').innerHTML=hs.map((h,hi)=>{const[a,b]=[Math.min(h[0],h[1]),Math.max(h[0],h[1])];let s='';
    for(let i=a;i<=b&&i<ws.length;i++){const w=ws[i],nx=ws[i+1],join=i<b&&nx&&Math.abs(nx[1]-w[1])<2?Math.max(0,nx[0]-w[0]-w[2]):0;
      s+=`<i data-h="${tmp&&hi===hs.length-1?-1:hi}" style="left:${w[0]/10}%;top:${(w[1]-1)/10}%;width:${(w[2]+join)/10}%;height:${(w[3]+2)/10}%;background:${HLC[h[2]||0]}"></i>`}return s}).join('')}
function watchPages(L,root){if(LX.io)LX.io.disconnect();LX.io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)fillPage(L,e.target)}),{root:null,rootMargin:'600px 0px'});
  root.querySelectorAll('.gpage').forEach(el=>LX.io.observe(el))}
/* highlighter: press and drag across words while the highlighter is on; tap a highlight (highlighter on) to remove it */
let hlDrag=null;
document.addEventListener('pointerdown',e=>{if(!LX.hlOn)return;const w=e.target.closest('.gpage [data-w],.gpage .ghl i');if(!w)return;const pg=w.closest('.gpage'),L=lxL(pg.closest('[data-slug]').dataset.slug);if(!L)return;
  e.preventDefault();if(w.dataset.h!=null&&w.dataset.h>=0){hlDrag={L,pg,rm:+w.dataset.h,a:null};return}
  hlDrag={L,pg,a:+w.dataset.w,b:+w.dataset.w};paintHL(L,pg,[hlDrag.a,hlDrag.b,LX.hlC||0])},true);
document.addEventListener('pointermove',e=>{if(!hlDrag||hlDrag.a==null)return;const t=document.elementFromPoint(e.clientX,e.clientY),w=t&&t.closest('[data-w]');
  if(w&&w.closest('.gpage')===hlDrag.pg&&+w.dataset.w!==hlDrag.b){hlDrag.b=+w.dataset.w;paintHL(hlDrag.L,hlDrag.pg,[hlDrag.a,hlDrag.b,LX.hlC||0])}},true);
document.addEventListener('pointerup',()=>{if(!hlDrag)return;const{L,pg}=hlDrag,p=+pg.dataset.p,all=ghl(),m=(all[L.slug]=all[L.slug]||{}),arr=(m[p]=m[p]||[]);
  if(hlDrag.a!=null)arr.push([Math.min(hlDrag.a,hlDrag.b),Math.max(hlDrag.a,hlDrag.b),LX.hlC||0]);else arr.splice(hlDrag.rm,1);
  if(!arr.length)delete m[p];lxSet('qb-ghl',all);hlDrag=null;paintHL(L,pg);if(view==='guide')gdSide()},true);

/* ---------- STUDY GUIDE READER ---------- */
function renderGuide(slug,page){
  lxLeave();clearInterval(tick);view='guide';B=null;const L=lxL(slug);if(!L)return renderHome();
  LX.g={L,tab:LX.g&&LX.g.L===L?LX.g.tab:'toc',q:'',zoom:lxGet('qb-gzoom',1)};
  const pos=lxGet('qb-gpos',{}),start=page||pos[slug]||1,m=MOD.toLowerCase();
  /* one docked header + a fixed sidebar + one scrolling page column: nothing floats over the pages (Ali, 12 Dec 2026) */
  app.innerHTML=`<div class="gdapp home lg mt-${m}"><header class="gdbar">
     <button class="btn gdback" data-act="home" aria-label="Back to the dashboard">‹ Dashboard</button>
     <div class="gdti"><b>${esc(L.title)}</b><span>${esc(L.code)} · study guide</span></div>
     <div class="gdtools">
      <div class="gdgrp"><button class="gdic gdhl ${LX.hlOn?'on':''}" data-ghlon="1" title="Highlighter (H)" aria-label="Highlighter">${HL_ICON}</button>
       <span class="gdsw">${HLC.map((c,i)=>`<button data-ghc="${i}" class="${(LX.hlC||0)===i?'on':''}" style="--c:${c}" aria-label="Highlight colour ${i+1}"></button>`).join('')}</span></div>
      <div class="gdgrp"><button class="gdic" data-gz="-1" title="Zoom out" aria-label="Zoom out">−</button><span class="gdzv" id="gdzv">${Math.round(LX.g.zoom*100)}%</span><button class="gdic" data-gz="1" title="Zoom in" aria-label="Zoom in">+</button></div>
      <span class="gdpg" id="gdpg">1 / ${L.pages.length}</span>
      <button class="gdic" data-act="theme" aria-label="Dark mode" title="Dark mode">${I.theme()}</button></div></header>
    <div class="gd" data-slug="${esc(slug)}" style="--gz:${LX.g.zoom}">
     <aside class="gdside"><div class="gdtabs" role="tablist"><button data-gtab="toc">Contents</button><button data-gtab="hl">Highlights</button><button data-gtab="find">Search</button></div><div id="gdlist"></div></aside>
     <section class="gdscroll"><div class="gdpages" id="gdpages">${L.pages.map((_,i)=>pageHTML(L,i+1)).join('')}</div></section></div></div>`;
  const box=$('.gdscroll');LX.g.box=box;watchPages(L,app);gdSide();
  const goPage=(p,y)=>{const el=app.querySelector(`.gpage[data-p="${p}"]`);if(el)box.scrollTop=el.offsetTop-28+(y?el.offsetHeight*y/1000-12:0)};
  requestAnimationFrame(()=>goPage(start));
  let raf=0;box.addEventListener('scroll',()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;const mid=box.scrollTop+box.clientHeight/3;let cur=1;
    app.querySelectorAll('.gpage').forEach(el=>{if(el.offsetTop<=mid)cur=+el.dataset.p});
    const t=$('#gdpg');if(t)t.textContent=cur+' / '+L.pages.length;const ps=lxGet('qb-gpos',{});ps[slug]=cur;lxSet('qb-gpos',ps);
    document.querySelectorAll('#gdlist [data-gp]').forEach(b=>b.classList.toggle('on',+b.dataset.gp<=cur&&+(b.dataset.gn||999)>cur))})});
  LX.g.go=goPage;document.addEventListener('keydown',lxKeys,true)}
const HL_ICON='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/></svg>';
function gdSide(){const g=LX.g;if(!g)return;const L=g.L,el=$('#gdlist');if(!el)return;
  document.querySelectorAll('[data-gtab]').forEach(b=>b.classList.toggle('on',b.dataset.gtab===g.tab));
  if(g.tab==='toc')el.innerHTML=`<nav class="gdtoc">${L.toc.map((t,i)=>{const nx=L.toc.slice(i+1).find(x=>x.p>t.p);return `<button class="l${t.lvl}" data-gp="${t.p}" data-gy="${t.y}" data-gn="${nx?nx.p:''}"><span>${esc(t.t)}</span><i>${t.p}</i></button>`}).join('')}</nav>`;
  else if(g.tab==='hl'){const m=ghl()[L.slug]||{},rows=[];Object.keys(m).sort((a,b)=>a-b).forEach(p=>{const ws=pageWords(L,+p);m[p].forEach(h=>rows.push([+p,h,ws.slice(h[0],h[1]+1).map(w=>w[4]).join(' ')]))});
    el.innerHTML=rows.length?`<div class="gdhls">${rows.map(([p,h,t])=>`<button data-gp="${p}" data-gy="${(pageWords(L,p)[h[0]]||[0,0])[1]}"><i style="background:${HLC[h[2]||0]}"></i><span>${esc(t.length>160?t.slice(0,160)+'…':t)}</span><em>p. ${p}</em></button>`).join('')}</div>`
      :`<p class="gdnone">No highlights yet. Turn on the highlighter (<kbd>H</kbd>), then drag across the words you want to keep.</p>`}
  else{el.innerHTML=`<input id="gdq" type="search" placeholder="Search this guide…" value="${esc(g.q)}" autocomplete="off" aria-label="Search this guide"><div id="gdres"></div>`;const q=$('#gdq');q.addEventListener('input',()=>{g.q=q.value;gdFind()});gdFind();setTimeout(()=>q.focus(),0)}}
function gdFind(){const g=LX.g,L=g.L,q=g.q.trim().toLowerCase(),out=$('#gdres');if(!out)return;if(q.length<2){out.innerHTML='';return}
  const hits=[];L.pages.forEach((_,i)=>{const ws=pageWords(L,i+1),txt=ws.map(w=>w[4]).join(' '),low=txt.toLowerCase();let at=low.indexOf(q);
    while(at>=0&&hits.length<80){let c=0,wi=0;for(;wi<ws.length;wi++){if(c+ws[wi][4].length>=at)break;c+=ws[wi][4].length+1}
      hits.push([i+1,ws[wi]?ws[wi][1]:0,txt.slice(Math.max(0,at-50),at+q.length+60)]);at=low.indexOf(q,at+q.length)}});
  out.innerHTML=hits.length?`<p class="gdnone">${hits.length}${hits.length>=80?'+':''} matches</p><div class="gdhls">${hits.map(h=>`<button data-gp="${h[0]}" data-gy="${h[1]}"><span>${esc(h[2]).replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'ig'),m=>`<mark>${m}</mark>`)}</span><em>p. ${h[0]}</em></button>`).join('')}</div>`:'<p class="gdnone">No matches.</p>'}
function lxKeys(e){if(e.metaKey||e.ctrlKey||e.altKey||(e.target.closest&&e.target.closest('input,textarea')))return;
  if(view==='guide'){if(e.key==='h'||e.key==='H'){e.preventDefault();LX.hlOn=!LX.hlOn;document.querySelectorAll('[data-ghlon]').forEach(b=>b.classList.toggle('on',LX.hlOn));$('.gd').classList.toggle('hlon',LX.hlOn)}}
  if(view==='learn'&&LX.st&&LX.st.step==='sl'&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();lxSlide(e.key==='ArrowRight'?1:-1)}}

/* ---------- LEARN THE LECTURE ---------- */
function renderLearn(slug,i,step){
  lxLeave();clearInterval(tick);view='learn';B=null;const L=lxL(slug);if(!L)return renderHome();
  const a=lxState()[slug]||{};i=i!=null?i:(a.at||0);const s=L.secs[i]||L.secs[0];
  if(step==null)step=i===(a.at||0)&&a.step&&a.step!=='fc'?a.step:'sl';if(step!=='fc'&&!lxSteps(L,s).includes(step))step='sl';
  LX.st={L,i,step,si:0};
  const v=lxState()[slug]||{v:{}},mid=lxMid(L);
  let lastH1='';
  const rail=L.secs.map((x,j)=>{const h=x.h1!==lastH1?`<div class="lxh1">${esc(x.h1.replace(/^\d+\.\s*/,''))}</div>`:'';lastH1=x.h1;const d=secDone(L,x);
    return h+`<button class="lxsec ${j===i&&step!=='fc'?'on':''} ${d?'done':''}" data-lxs="${j}"><i>${d?'✓':''}</i><span>${esc(x.t)}</span></button>`+(j===mid?`<button class="lxsec fc ${step==='fc'?'on':''}" data-lxfc="1"><i>◆</i><span>Flashcard break</span></button>`:'')}).join('');
  const steps=lxSteps(L,s),vv=(v.v||{})[i]||{};
  const body=step==='fc'?fcBreak(L):`<div class="lxhead"><span class="lxkick">${esc(s.h1)}</span><h2>${esc(s.t)}</h2>
     <div class="lxsteps seg" role="tablist">${steps.map((x,n)=>`<button data-lxstep="${x}" class="${x===step?'on':''}"><em>${n+1}</em>${STEPN[x]}${vv[x]||(x==='qs'&&s.qs.length&&qStat(s.qs).u===s.qs.length)?' <b class="ok">✓</b>':''}</button>`).join('')}</div></div>
    <div class="lxbody" id="lxbody"></div>
    <div class="lxnext">${lxNav(L,i,step)}</div>`;
  app.innerHTML=lxShell('Learn the lecture',`<div class="lx" data-slug="${esc(slug)}"><aside class="lxrail"><div class="lxrt"><span class="lxn sm">${esc(lxNum(L))}</span><div><b>${esc(L.title)}</b><i>${esc(L.by||'')}</i></div></div>${rail}</aside><section class="lxmain">${body}</section></div>`,'lxv');
  $('.home').scrollTop=0;const r=$('.lxsec.on');if(r)r.scrollIntoView({block:'center'});
  if(step!=='fc'){lxMark(slug,i,step);lxStep()}
  else{const s2=lxState();(s2[slug]=s2[slug]||{v:{}}).fc=Date.now();lxSet('qb-lx',s2)}
  document.addEventListener('keydown',lxKeys,true)}
function lxNav(L,i,step){const s=L.secs[i],steps=lxSteps(L,s),k=steps.indexOf(step);
  if(k<steps.length-1)return `<button class="btn pri" data-lxstep="${steps[k+1]}">Next: ${STEPN[steps[k+1]]} ›</button>`;
  if(i===lxMid(L))return `<button class="btn pri" data-lxfc="1">Next: Flashcard break ›</button>`;
  return i<L.secs.length-1?`<button class="btn pri" data-lxs="${i+1}">Next section: ${esc(L.secs[i+1].t)} ›</button>`:`<button class="btn pri" data-act="home">Finished: back to the dashboard</button>`}
function lxStep(){const{L,i,step}=LX.st,s=L.secs[i],el=$('#lxbody');if(!el)return;
  if(step==='sl'){if(!s.sl.length){el.innerHTML=`<p class="gdnone">This section comes from the recording only, so it has no slide. Go on to the study guide.</p>${aidsHTML(s)}`;return}
    const n=s.sl[LX.st.si],sl=L.slides[n-1];
    el.innerHTML=`<div class="lxslide"><div class="lxsimg"><img src="learn/${L.slug}/s${String(n).padStart(2,'0')}.jpg" alt="Slide ${n}">
       ${s.sl.length>1?`<button class="lxsar l" data-lxsl="-1" aria-label="Previous slide" ${LX.st.si?'':'disabled'}>‹</button><button class="lxsar r" data-lxsl="1" aria-label="Next slide" ${LX.st.si<s.sl.length-1?'':'disabled'}>›</button>`:''}</div>
      <div class="lxscap"><span>Slide ${n}${s.sl.length>1?` · ${LX.st.si+1} of ${s.sl.length} in this section`:''}</span>${s.sl.length>1?'<span class="lxkeys"><kbd>←</kbd> <kbd>→</kbd></span>':''}</div>
      <div class="lxnotes"><h3>Speaker notes</h3>${sl.notes?`<div>${esc(sl.notes).replace(/\n/g,'<br>')}</div>`:'<p class="gdnone">No speaker notes on this slide.</p>'}</div>
      ${aidsHTML(s)}</div>`}
  else if(step==='gd'){el.innerHTML=`<div class="lxgd" data-slug="${esc(L.slug)}"><div class="lxgdt"><span>Study guide · pages ${s.p}${s.p2>s.p?'–'+s.p2:''}</span><div class="spacer"></div>
      <button class="ibtn gdhl ${LX.hlOn?'on':''}" data-ghlon="1" title="Highlighter" aria-label="Highlighter">${HL_ICON}</button><button class="btn" data-gd="${esc(L.slug)}" data-gdp="${s.p}">Open in reader</button></div>
      <div class="gdpages">${Array.from({length:s.p2-s.p+1},(_,k)=>pageHTML(L,s.p+k)).join('')}</div></div>`;
    watchPages(L,el);if(s.y>80){const pg=el.querySelector('.gpage');requestAnimationFrame(()=>{const b=$('.home');b.scrollTop=el.offsetTop+pg.offsetHeight*s.y/1000-190})}}
  else if(step==='vd'){const[t0,t1]=s.ch;el.innerHTML=`<div class="lxvid"><video id="lxv" playsinline preload="metadata" controls></video><p class="lxscap"><span>Video chapter · ${mmss(t0)}–${mmss(t1)} (${Math.max(1,Math.round((t1-t0)/60))} min)</span><button class="btn" data-lxrep="1">↺ Replay chapter</button></p></div>`;
    const v=$('#lxv');LX.v=v;let r=1;try{r=+localStorage.getItem('qb-vrate')||1}catch(e){}v.src=vsrc(L.vid)+'#t='+t0;
    const seek=()=>{v.playbackRate=r;if(v.currentTime<t0-1||v.currentTime>t1)v.currentTime=t0};v.addEventListener('loadedmetadata',seek,{once:true});v.addEventListener('canplay',seek,{once:true});
    v.addEventListener('timeupdate',()=>{if(v.currentTime>=t1-0.15&&!v.paused){v.pause();v.currentTime=t1-0.15;toast('End of this chapter')}});
    v.play().catch(()=>{})}
  else if(step==='qs'){const st=qStat(s.qs),un=s.qs.filter(id=>!lastAttempt(id)),wrong=s.qs.filter(id=>{const a=lastAttempt(id);return a&&!a.c});
    el.innerHTML=`<div class="lxqs"><div class="lxqn"><div><b>${st.n}</b><span>questions on this section</span></div><div><b>${st.u}</b><span>done</span></div><div><b>${st.u?Math.round(st.c/st.u*100):0}%</b><span>correct on the last go</span></div></div>
      <div class="lxqb">${un.length?`<button class="btn pri" data-lxq="u">Do the ${un.length} new question${un.length===1?'':'s'} (tutor mode)</button>`:''}${wrong.length?`<button class="btn" data-lxq="w">Redo the ${wrong.length} I got wrong</button>`:''}<button class="btn" data-lxq="a">All ${st.n}</button></div>
      <p class="gdnone">Questions open in the usual tutor screen. When you finish, the results page has a button that brings you back here.</p></div>`}}
function aidsHTML(s){if(!s.aids.length)return '';const T={key:'Key point',exam:'Exam tip',mem:'Memory aid',simple:'In simple terms',rec:'From the recording',note:'Note'};
  return `<div class="lxaids"><h3>Learning aids</h3>${s.aids.map(a=>`<div class="aid ${esc(a[0])}"><span>${esc(a[1]||T[a[0]]||a[0])}</span>${a[2].map(x=>`<p>${x}</p>`).join('')}</div>`).join('')}</div>`}
function lxSlide(d){const st=LX.st,s=st.L.secs[st.i],n=st.si+d;if(n<0||n>=s.sl.length)return;st.si=n;lxStep()}
function fcBreak(L){const T=LX.trk&&LX.trk[MOD],tl=T&&T.lects.find(x=>x.keys.includes(L.k)),mid=lxMid(L);
  const names=[...new Set(L.secs.slice(0,mid+1).map(s=>s.rn&&s.rn[0]).filter(Boolean))];
  const rows=names.map(nm=>{const sec=tl&&tl.secs.find(x=>x.name.replace(/\u200b/g,'').trim()===nm.trim()),id=sec?sec.id:(L.secs.find(s=>s.rn&&s.rn[0]===nm).rn[1]),cs=sec?sec.cards:[],ln=cs.filter(c=>c[4]).length;
    return `<div class="fcrow"><div><b>${esc(nm)}</b><span>${cs.length?`${ln} of ${cs.length} cards learnt · ${cs.reduce((a,c)=>a+c[3],0)} goes`:'Cards'}</span><span class="lxbar"><i style="width:${cs.length?Math.round(ln/cs.length*100):0}%"></i></span></div>
      ${id?`<a class="btn" href="https://www.remnote.com/w/${RNKB}/${id}" target="_blank" rel="noopener">Open in RemNote</a><a class="linkb" href="remnote://w/${RNKB}/${id}">app</a>`:''}</div>`}).join('');
  return `<div class="lxhead"><span class="lxkick">Half way</span><h2>Flashcard break</h2><p class="sub">You have covered the first half of the lecture. Lock it in now: go through these RemNote sections, then carry on with the second half.</p></div>
   <div class="fcbreak">${rows||'<p class="gdnone">No flashcard sections found for this half.</p>'}</div>
   <div class="lxnext"><button class="btn pri" data-lxs="${mid+1}">Carry on: ${esc((L.secs[mid+1]||{}).t||'')} ›</button></div>`}


/* ---------- MY PROGRESS (private tracker) ---------- */
function renderTracker(){
  lxLeave();clearInterval(tick);view='tracker';B=null;
  const n=trkNumbers();if(!n)return renderHome();
  if(n.T.reset&&n.T.reset>lxGet('qb-trk-sr',0)){lxSet('qb-trk-conf',{});lxSet('qb-trk-sr',n.T.reset)}
  const conf=lxGet('qb-trk-conf',{}),open=LX.trkOpen=LX.trkOpen||{};
  const ago=t=>{if(!t)return '–';const d=(Date.now()/1000-t)/86400;return d<1?'today':d<2?'yesterday':Math.floor(d)+' days ago'};
  const lects=n.lects.map(({l,secs,n:nn,lt:ln,g:goes,ql,q:qs})=>{const cards=l.secs.flatMap(s=>s.cards);
    const rows=secs.map(({s,st,n:nn,l:ln,g,last,ql:ids,q})=>{const key=l.id+'|'+s.id;
      return `<details class="trow" ${open[key]?'open':''} data-tk="${key}"><summary><span class="tn">${esc(s.name)}</span>
        <span class="tc"><span class="lxbar"><i style="width:${Math.round(ln/nn*100)}%"></i></span><em>${ln}/${nn}</em></span>
        <span class="tg">${g}<small> goes</small></span><span class="tq">${ids.length?`${q.u}/${q.n}<small> · ${q.u?Math.round(q.c/q.u*100):0}%</small>`:'<small>–</small>'}</span>
        <span class="tl">${ago(last)}</span>
        <span class="tconf" onclick="event.preventDefault()">${[1,2,3,4,5].map(k=>`<button data-conf="${key}" data-cv="${k}" class="${(conf[key]||0)>=k?'on':''}" aria-label="Confidence ${k}"></button>`).join('')}</span></summary>
        <div class="tcards">${s.cards.map((c,j)=>{const x=st[j];return `<div class="tcard ${x.l?'ok':x.g?'seen':''}"><span class="f">${esc(c[1])}</span><span class="b">${esc(c[2])}</span><span class="dots" title="${x.g} goes">${x.g?'●'.repeat(Math.min(x.g,8))+(x.g>8?' +'+(x.g-8):''):'<small>not yet</small>'}</span><span class="w">${ago(x.last)}</span></div>`}).join('')}</div>
        <div class="trsrow"><button class="btn sm" data-trst="${key}">Reset this section…</button></div></details>`}).join('');
    const lk=LX.data[MOD].lects.find(x=>l.keys.includes(x.k));
    return `<div class="card tlec"><div class="tlh"><span class="lxn sm">${esc(l.doc)}</span><div><h2>${esc(l.title)}</h2><p class="sub">${nn?`${ln} of ${nn} cards learnt${cSplit(cards)} · ${goes} review goes`:'No flashcards yet'}${ql.length?` · ${qs.u} of ${qs.n} questions done · ${qs.u?Math.round(qs.c/qs.u*100):0}% right · ${qs.rep} repeated`:''}</p></div>
      <span class="tlbtns">${l.secs.length||l.keys.length?`<button class="btn" data-trst="${l.id}">Reset…</button>`:''}${lk&&lxL(lk.slug)?`<button class="btn" data-lx="${esc(lk.slug)}">Learn it</button>`:''}</span></div>
      ${l.secs.length?`<div class="thead"><span>Section</span><span>Flashcards learnt</span><span>Goes</span><span>Questions</span><span>Last review</span><span>Confidence</span></div>${rows}`:''}</div>`}).join('');
  app.innerHTML=lxShell('My progress',`<div class="homein trk">
    <div class="card trkcard"><div class="trkhead"><div><h2>My progress</h2><p class="sub">Private: only in your own copy. Flashcards: every review go from RemNote, updated ${ago(n.T.ts)==='today'?'at '+new Date(n.T.ts*1000).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}):ago(n.T.ts)}. Card counts match RemNote: every image-occlusion box and each side of a two-way card counts as its own card. A card counts as learnt once you score it remembered. Questions: your answers in this bank.${n.T.reset||Object.keys(trkR()).length?' Counting from your last reset.':''}</p></div><span class="tlbtns"><button class="btn" data-trst="*">Reset…</button><button class="btn" data-trkr="1">↻ Refresh</button></span></div>
     <div class="trkrings">${ring(n.cards?Math.round(n.learnt/n.cards*100):0,'Flashcards learnt',`${n.learnt} of ${n.cards}${n.split}`)}${ring(n.cards?Math.min(100,Math.round(n.goes/n.cards/3*100)):0,'Review goes',`${n.goes} goes · ${(n.cards?n.goes/n.cards:0).toFixed(1)} per card`)}${ring(n.qs.n?Math.round(n.qs.u/n.qs.n*100):0,'Questions done',`${n.qs.u} of ${n.qs.n}`)}${ring(n.qs.u?Math.round(n.qs.c/n.qs.u*100):0,'Correct (last go)',`${n.qs.c} of ${n.qs.u}`)}</div></div>
    ${lects}</div>`,'trkv');
  $('.home').scrollTop=0}

/* ---------- events ---------- */
app.addEventListener('click',e=>{
  const t=e.target.closest('[data-lx],[data-lxs],[data-lxstep],[data-lxfc],[data-lxsl],[data-lxq],[data-lxrep],[data-gd],[data-gtab],[data-gp],[data-ghlon],[data-ghc],[data-gz],[data-trk],[data-trkr],[data-trst],[data-conf],[data-lxret]');if(!t)return;const d=t.dataset;
  if(d.conf){e.preventDefault();e.stopPropagation();const c=lxGet('qb-trk-conf',{});c[d.conf]=c[d.conf]==+d.cv?+d.cv-1:+d.cv;lxSet('qb-trk-conf',c);t.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.dataset.cv<=c[d.conf]));return}
  if(d.lxret){const b=S.blocks.find(x=>x.no==d.lxret);return b&&b.learn&&renderLearn(b.learn[0],b.learn[1],'qs')}
  if(d.lx)return renderLearn(d.lx);
  if(d.lxs!=null)return renderLearn(LX.st.L.slug,+d.lxs,'sl');
  if(d.lxfc)return renderLearn(LX.st.L.slug,LX.st.i,'fc');
  if(d.lxstep){if(LX.v)LX.v.pause();LX.st.step=d.lxstep;return renderLearn(LX.st.L.slug,LX.st.i,d.lxstep)}
  if(d.lxsl)return lxSlide(+d.lxsl);
  if(d.lxrep&&LX.v){LX.v.currentTime=LX.st.L.secs[LX.st.i].ch[0];LX.v.play().catch(()=>{});return}
  if(d.lxq){const s=LX.st.L.secs[LX.st.i],ids=d.lxq==='u'?s.qs.filter(id=>!lastAttempt(id)):d.lxq==='w'?s.qs.filter(id=>{const a=lastAttempt(id);return a&&!a.c}):s.qs.slice();
    lxMark(LX.st.L.slug,LX.st.i,'qs');lxLeave();practise(shuffle(ids.filter(id=>BY[id]&&!BY[id].ret)));const b=S.blocks[S.blocks.length-1];if(b){b.learn=[LX.st.L.slug,LX.st.i];save()}return}
  if(d.gd)return renderGuide(d.gd,d.gdp?+d.gdp:null);
  if(d.gtab){LX.g.tab=d.gtab;return gdSide()}
  if(d.gp&&LX.g&&view==='guide')return LX.g.go(+d.gp,+d.gy||0);
  if(d.ghlon){LX.hlOn=!LX.hlOn;document.querySelectorAll('[data-ghlon]').forEach(b=>b.classList.toggle('on',LX.hlOn));document.querySelectorAll('.gd,.lxgd').forEach(x=>x.classList.toggle('hlon',LX.hlOn));return}
  if(d.ghc!=null){LX.hlC=+d.ghc;LX.hlOn=true;document.querySelectorAll('[data-ghc]').forEach(b=>b.classList.toggle('on',b===t));document.querySelectorAll('[data-ghlon]').forEach(b=>b.classList.add('on'));$('.gd').classList.add('hlon');return}
  if(d.gz){const g=LX.g,box=g.box,f=box.scrollTop/box.scrollHeight;g.zoom=Math.max(.6,Math.min(1.8,Math.round((g.zoom+ +d.gz*.1)*100)/100));lxSet('qb-gzoom',g.zoom);$('.gd').style.setProperty('--gz',g.zoom);$('#gdzv').textContent=Math.round(g.zoom*100)+'%';box.scrollTop=f*box.scrollHeight;return}
  if(d.trst){e.preventDefault();return trkResetDlg(d.trst)}
  if(d.trk)return renderTracker();
  if(d.trkr){lxTrkRefresh().then(()=>{renderTracker();toast('Up to date')});return}
});
app.addEventListener('toggle',e=>{const x=e.target;if(x.dataset&&x.dataset.tk){LX.trkOpen[x.dataset.tk]=x.open}},true);
/* Mac app full screen (Ali, 13 Dec 2026): like a native app, the top bar hides and slides down when the pointer reaches the top edge */
(function(){if(!document.documentElement.classList.contains('macapp'))return;const R=document.documentElement;let hideT=0;
  const fs=()=>Math.abs(outerWidth-screen.width)<2&&outerHeight>=screen.height-2;
  const sync=()=>{const on=fs();R.classList.toggle('fs',on);if(!on)R.classList.remove('barshow')};
  addEventListener('resize',sync);sync();
  const bar=()=>document.querySelector('.bar.top.lgbar,.gdbar');
  document.addEventListener('mousemove',e=>{if(!R.classList.contains('fs'))return;const b=bar();
    if(e.clientY<=8){clearTimeout(hideT);R.classList.add('barshow');return}
    if(!R.classList.contains('barshow')||!b)return;const r=b.getBoundingClientRect();
    if(e.clientY>r.bottom+24&&!document.querySelector('.pop:hover')){clearTimeout(hideT);hideT=setTimeout(()=>R.classList.remove('barshow'),350)}else clearTimeout(hideT)},{passive:true});
  document.addEventListener('mouseleave',()=>{if(R.classList.contains('barshow')){clearTimeout(hideT);hideT=setTimeout(()=>R.classList.remove('barshow'),350)}})})();
/* ---------- LECTURE SLIDES reader (Ali, 13 Dec 2026): each slide big, its speaker notes and comments under it, a filmstrip beside ---------- */
function slidesCard(){
  if(!lxOn())return '';const pos=lxGet('qb-spos',{});
  return `<div class="card"><h2>Lecture slides</h2><p class="sub">Read through every lecture's slides with the speaker notes and comments under each one. Use the arrow keys to move, and each deck opens where you stopped.</p>
   <div class="gdgrid">${LX.data[MOD].lects.map(L=>{const p=pos[L.slug];return `<button class="gdtile vdtile sltile" data-sd="${esc(L.slug)}"><span class="gdth" style="background-image:url(learn/${L.slug}/s01.jpg)"><em>${L.slides.length} slides</em></span>
     <span class="tx"><b>${esc(L.title)}</b><span>${esc(L.code)} · ${L.slides.filter(x=>x.notes).length} with notes${p&&p>1?' · slide '+p:''}</span></span></button>`}).join('')}</div></div>`}
function renderSlides(slug,n){
  lxLeave();clearInterval(tick);view='slides';B=null;const L=lxL(slug);if(!L)return renderHome();
  const pos=lxGet('qb-spos',{});n=Math.max(1,Math.min(L.slides.length,n||pos[slug]||1));
  const secOf={};L.secs.forEach(s=>s.sl.forEach(k=>secOf[k]=s.t));
  let last='';const strip=L.slides.map(x=>{const h=secOf[x.n]&&secOf[x.n]!==last?`<div class="sdsec">${esc(secOf[x.n])}</div>`:'';if(secOf[x.n])last=secOf[x.n];
    return h+`<button class="sdth" data-sn="${x.n}"><img src="learn/${L.slug}/s${String(x.n).padStart(2,'0')}.jpg" alt="" loading="lazy" decoding="async"><span>${x.n}${x.notes||x.cm.length?'<i title="Has notes"></i>':''}</span></button>`}).join('');
  app.innerHTML=`<div class="gdapp home lg mt-${MOD.toLowerCase()}"><header class="gdbar">
     <button class="btn gdback" data-act="home" aria-label="Back to the dashboard">‹ Dashboard</button>
     <div class="gdti"><b>${esc(L.title)}</b><span>${esc(L.code)} · slides</span></div>
     <div class="gdtools"><div class="gdgrp"><button class="gdic" data-sstep="-1" aria-label="Previous slide" title="Previous (←)">‹</button><span class="gdpg" id="sdpg"></span><button class="gdic" data-sstep="1" aria-label="Next slide" title="Next (→)">›</button></div>
      <button class="gdic" data-act="theme" aria-label="Dark mode" title="Dark mode">${I.theme()}</button></div></header>
    <div class="gd sd" data-slug="${esc(slug)}"><aside class="gdside sdstrip">${strip}</aside><section class="gdscroll sdmain" id="sdmain"></section></div></div>`;
  LX.sd={L,n:0,secOf};sdGo(n);document.addEventListener('keydown',lxKeys,true)}
function sdGo(n){const S2=LX.sd;if(!S2)return;const L=S2.L;n=Math.max(1,Math.min(L.slides.length,n));if(n===S2.n)return;S2.n=n;const x=L.slides[n-1];
  const pos=lxGet('qb-spos',{});pos[L.slug]=n;lxSet('qb-spos',pos);$('#sdpg').textContent=n+' / '+L.slides.length;
  $('#sdmain').innerHTML=`<div class="sdwrap">${S2.secOf[n]?`<div class="lxkick">${esc(S2.secOf[n])}</div>`:''}<div class="sdslide"><img src="learn/${L.slug}/s${String(n).padStart(2,'0')}.jpg" alt="Slide ${n}"></div>
    <div class="sdnotes"><section><h3>Speaker notes</h3>${x.notes?`<div class="sdtxt">${esc(x.notes).replace(/\n/g,'<br>')}</div>`:'<p class="gdnone">No speaker notes on this slide.</p>'}</section>
    ${x.cm.length?`<section><h3>Comments</h3>${x.cm.map(c=>`<p class="sdcm">${esc(c)}</p>`).join('')}</section>`:''}</div></div>`;
  $('#sdmain').scrollTop=0;
  document.querySelectorAll('.sdth').forEach(b=>{const on=+b.dataset.sn===n;b.classList.toggle('on',on);if(on){const c=b.parentNode,r=b.offsetTop;if(r<c.scrollTop+20||r>c.scrollTop+c.clientHeight-b.offsetHeight-20)c.scrollTo({top:r-c.clientHeight/3,behavior:'smooth'})}})}
app.addEventListener('click',e=>{const t=e.target.closest('[data-sd],[data-sn],[data-sstep]');if(!t)return;const d=t.dataset;
  if(d.sd)return renderSlides(d.sd);if(d.sn)return sdGo(+d.sn);if(d.sstep&&LX.sd)return sdGo(LX.sd.n+ +d.sstep)});
document.addEventListener('keydown',e=>{if(view!=='slides'||!LX.sd||e.metaKey||e.ctrlKey||e.altKey||(e.target.closest&&e.target.closest('input,textarea')))return;
  const k={ArrowRight:1,ArrowDown:1,PageDown:1,' ':1,ArrowLeft:-1,ArrowUp:-1,PageUp:-1}[e.key];if(k){e.preventDefault();sdGo(LX.sd.n+k)}
  else if(e.key==='Home'){e.preventDefault();sdGo(1)}else if(e.key==='End'){e.preventDefault();sdGo(LX.sd.L.slides.length)}},true);
/* ---------- Study path (Ali, 13 Dec 2026): one route per lecture, Learn (guide, video, RX Bricks) -> Practise (Med QBank, then Passmed) -> Fix (wrong answers).
   Data: docs/studypath/<CODE>.json -> data/LEARN_<CODE>_path.js (tools/studypath.py). Links only, nothing copied from RX Bricks or Passmed.
   Own localStorage key qb-sp = {lectKey:{b:{i:1}, pm:{i:[done,correct]}}}; never touches neuro-qbank-v1. */
const spSt=()=>lxGet('qb-sp',{}),spK=(s,k)=>(s[k]=s[k]||{b:{},pm:{}});
function spRow(P,k,st){const p=P.lects[k],Lc=LECT[k];if(!Lc)return '';const s=st[k]||{b:{},pm:{}},L=lxL&&LX.data[MOD]?LX.data[MOD].lects.find(x=>x.k==k):null;
  const ids=ALL.filter(q=>q.l==k).map(q=>q.id),q=qStat(ids),wr=ids.filter(id=>{const a=lastAttempt(id);return a&&!a.c}).length,un=q.n-q.u;
  const core=p.b.filter(x=>x[2]),coreDone=p.b.every((x,i)=>!x[2]||s.b[i]);
  const pmAim=p.pm.reduce((a,x)=>a+x[2],0),pmDone=p.pm.reduce((a,x,i)=>a+((s.pm[i]||[])[0]||0),0),pmWrong=p.pm.reduce((a,x,i)=>{const v=s.pm[i]||[];return a+Math.max(0,(v[0]||0)-(v[1]||0))},0);
  const s1=coreDone,s2=q.n&&!un&&pmDone>=pmAim,s3=s2&&!wr;
  const pill=(n,t,ok)=>`<span class="spst${ok?' ok':''}"><b>${ok?'✓':n}</b>${t}</span>`;
  const brick=(x,i)=>`<label class="spb${x[2]?' core':''}"><input type="checkbox" data-spb="${k}|${i}"${s.b[i]?' checked':''}><a href="${esc(x[1])}" target="_blank" rel="noopener">${esc(x[0])}</a><em>${x[2]?'core':'optional'}</em></label>`;
  const pmr=(x,i)=>{const v=s.pm[i]||[];return `<div class="spp"><span><b>${esc(x[0])} › ${esc(x[1])}</b><i>aim ${x[2]} questions</i></span>
    <span class="spin"><input type="number" min="0" inputmode="numeric" value="${v[0]??''}" placeholder="done" data-spm="${k}|${i}|0" aria-label="Passmed questions done"><input type="number" min="0" inputmode="numeric" value="${v[1]??''}" placeholder="right" data-spm="${k}|${i}|1" aria-label="Passmed questions right"></span></div>`};
  return `<div class="sprow"><div class="sphd"><span class="lxn sm">${esc(L?lxNum(L):Lc.code.replace(/\D+/g,''))}</span><span class="lxt"><b>${esc(Lc.title)}</b><i>${esc(Lc.by||'')}</i></span>
     <span class="spsts">${pill(1,'Learn',s1)}${pill(2,'Practise',s2)}${pill(3,'Fix',s3)}</span></div>
   <div class="spcols">
    <div class="spcol"><h3>1 · Learn</h3><div class="spbtns">${L?`<button class="btn" data-gd="${esc(L.slug)}">Study guide</button>`:''}${VLK[k]?`<button class="btn" data-vopen="${esc(VLK[k].f)}">Video</button>`:''}</div>
      <div class="spsub">RX Bricks · ${p.b.filter((x,i)=>s.b[i]).length} of ${p.b.length} read (${core.length} core)</div>${p.b.map(brick).join('')}${p.why?`<p class="spwhy">${esc(p.why)}</p>`:''}</div>
    <div class="spcol"><h3>2 · Practise</h3><div class="spsub">Med QBank first · ${q.u} of ${q.n} done${q.u?` · ${Math.round(q.c/q.u*100)}% right`:''}</div>
      <div class="spbtns">${un?`<button class="btn pri" data-spq="${k}|u">Do ${Math.min(un,20)} new</button>`:''}${q.n?`<button class="btn" data-spq="${k}|a">Mixed 20</button>`:''}${q.u?`<button class="btn" data-spr="${k}">Reset questions</button>`:''}${spUndo()[k]?`<button class="btn" data-spu="${k}">Undo reset</button>`:''}</div>
      <div class="spsub">Then Passmed · ${pmDone} of ${pmAim} logged</div>${p.pm.map(pmr).join('')}<div class="spbtns">${p.pm.map(x=>`<a class="btn" href="${esc(P.pm)}#qbpm=${encodeURIComponent(x[0]+'|'+x[1])}" target="_blank" rel="noopener">Open ${esc(x[1])} in Passmed</a>`).join('')}</div></div>
    <div class="spcol"><h3>3 · Fix</h3><div class="spsub">Med QBank wrong now: <b>${wr}</b></div>${wr?`<div class="spbtns"><button class="btn pri" data-spq="${k}|w">Redo ${wr} wrong</button></div>`:''}
      <div class="spsub">Passmed wrong: <b>${pmWrong}</b></div><p class="spwhy">${pmWrong?'Ask Claude for <b>Passmed cards</b> and your Passmed wrong answers become your own RemNote cards in HLB › Mistakes, in the weekly batch.':'Wrong answers from Passmed become your own RemNote cards in HLB › Mistakes in the weekly batch.'}</p></div>
   </div></div>`}
function spCard(){const P=OWNER&&MOD&&LX.path&&LX.path[MOD];if(!P)return '';const st=spSt();
  return `<div class="card spcard"><h2>Study path</h2><p class="sub">One route per lecture: learn it (guide, video, RX Bricks), practise it (Med QBank, then Passmed), then fix what you got wrong. Tick bricks and log Passmed scores here; they stay in this copy only.</p>
   ${Object.keys(P.lects).sort((a,b)=>a-b).map(k=>spRow(P,k,st)).join('')}</div>`}
app.addEventListener('change',e=>{const t=e.target;if(!t.dataset)return;const st=spSt();
  if(t.dataset.spb){const[k,i]=t.dataset.spb.split('|');const s=spK(st,k);if(t.checked)s.b[i]=1;else delete s.b[i];lxSet('qb-sp',st);return renderHome()}
  if(t.dataset.spm){const[k,i,j]=t.dataset.spm.split('|');const s=spK(st,k);const v=s.pm[i]=s.pm[i]||[0,0];v[+j]=Math.max(0,parseInt(t.value)||0);if(v[1]>v[0])v[1]=v[0];lxSet('qb-sp',st);return renderHome()}});
/* Reset one lecture's Med QBank answers (Ali, 13 Dec 2026): removes its answer history and the tests made only of its questions; Undo puts them back. */
const spUndo=()=>lxGet('qb-sp-undo',{});
function spReset(k){const ids=new Set(ALL_FULL.concat(QB.list).filter(q=>q.l==k).map(q=>String(q.id)));const u=spUndo(),keep={hist:{},blocks:[]};
  for(const id in S.hist)if(ids.has(String(id))){keep.hist[id]=S.hist[id];delete S.hist[id]}
  S.blocks=S.blocks.filter(b=>{const only=b.qs.length&&b.qs.every(x=>ids.has(String(x.id)));if(only)keep.blocks.push(b);return !only});
  const L=LX.data[MOD]&&LX.data[MOD].lects.find(x=>x.k==k),lx=lxState();if(L&&lx[L.slug]){keep.lx=[L.slug,JSON.parse(JSON.stringify(lx[L.slug]))];Object.values(lx[L.slug].v||{}).forEach(v=>delete v.qs);lxSet('qb-lx',lx)}
  u[k]=keep;lxSet('qb-sp-undo',u);save();renderHome()}
function spRestore(k){const u=spUndo(),keep=u[k];if(!keep)return;Object.assign(S.hist,keep.hist);if(keep.lx){const lx=lxState();lx[keep.lx[0]]=keep.lx[1];lxSet('qb-lx',lx)}S.blocks=S.blocks.concat(keep.blocks).sort((a,b)=>(a.no||0)-(b.no||0));delete u[k];lxSet('qb-sp-undo',u);save();renderHome()}
app.addEventListener('click',e=>{const r=e.target.closest('[data-spr],[data-spu]');if(!r)return;
  if(r.dataset.spu)return spRestore(r.dataset.spu);const k=r.dataset.spr;
  if(confirm(`Reset your Med QBank answers for ${LECT[k]?LECT[k].code:'this lecture'}? Its questions become unused again and tests made only of them are removed. Other lectures are not touched, and you can undo this.`))spReset(k)});
app.addEventListener('click',e=>{const t=e.target.closest('[data-spq]');if(!t)return;const[k,m]=t.dataset.spq.split('|');
  let ids=ALL.filter(q=>q.l==k&&!q.ret).map(q=>q.id);
  ids=m==='u'?shuffle(ids.filter(id=>!lastAttempt(id))).slice(0,20):m==='w'?ids.filter(id=>{const a=lastAttempt(id);return a&&!a.c}):shuffle(ids).slice(0,20);
  if(ids.length)practise(shuffle(ids))});
/* LEARN-UI-END */
await lxBoot();renderHome();
/* standalone copy: merge a saved backup file once (made from the claude.ai copy) */
if(QB.imp){const stamp='qbank-imported-'+(QB.imp.blocks||[]).length+'-'+Object.keys(QB.imp.hist||{}).length+'-'+JSON.stringify(QB.imp).length;
  let done=null;try{done=localStorage.getItem(stamp)}catch(e){}
  if(!done){try{const r=mergeProgress(QB.imp);try{localStorage.setItem(stamp,'1')}catch(e){}renderHome();modal('Progress imported',`Brought over <b>${r.added}</b> answers and <b>${r.nb}</b> tests from your claude.ai copy.`,[{label:'OK',cls:'pri'}])}catch(e){}}}
})();

/* neumorphic glass: pointer-follow highlight + shrink-on-scroll toolbars */
(function(){
  document.addEventListener('pointermove',function(e){var el=e.target.closest&&e.target.closest('.home.lg .card,.home.lg .kpi,.home.lg .akttile,.akt .grp,.akt .tiles div');
    if(!el)return;var r=el.getBoundingClientRect();el.style.setProperty('--mx',(e.clientX-r.left)+'px');el.style.setProperty('--my',(e.clientY-r.top)+'px')},{passive:true});
  document.addEventListener('scroll',function(e){var t=e.target;if(!t||!t.classList)return;
    if(t.classList.contains('home'))t.classList.toggle('scrolled',t.scrollTop>40)
    else if(t.classList.contains('akt'))t.classList.toggle('scrolled',t.scrollTop>40)},true);
})();

;
/* QBJUMP: dashboard section bar (Ali, 13 Dec 2026: "easily navigable with all the options") */
(function(){
  var app=document.getElementById('app');if(!app)return;
  var rm=matchMedia('(prefers-reduced-motion: reduce)');
  var SHORT={'Learn the lecture':'Learn','My progress':'Progress','Find a question':'Search','Lecture videos':'Videos','Study guides':'Guides','Lecture slides':'Slides','Suspended test':'Suspended','Previous tests':'Past tests','Performance by topic':'Performance'};
  function home(){return app.querySelector('.home.lg:not(.hubp):not(.lxv):not(.gdv) .homein')}
  function cardsOf(h){return [].filter.call(h.children,function(c){return c.classList.contains('card')&&c.querySelector('h2')})}
  function label(c){var t=c.querySelector('h2').textContent.split('·')[0].trim();return SHORT[t]||t}
  function build(){
    var h=home();if(!h||h.querySelector(':scope>.qbjump'))return;
    var cards=cardsOf(h);if(cards.length<4)return;
    var nav=document.createElement('nav');nav.className='qbjump';nav.setAttribute('aria-label','Dashboard sections');
    cards.forEach(function(c){var b=document.createElement('button');b.type='button';b.textContent=label(c);nav.appendChild(b)});
    nav.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
      var c=cardsOf(h).filter(function(x){return label(x)===b.textContent})[0];if(c)c.scrollIntoView({behavior:rm.matches?'auto':'smooth',block:'start'})});
    h.insertBefore(nav,cards[0]);mark();
  }
  function mark(){var h=home(),nav=h&&h.querySelector(':scope>.qbjump');if(!nav)return;
    var y=nav.getBoundingClientRect().bottom+40,cur='';cardsOf(h).forEach(function(c){if(c.getBoundingClientRect().top<y)cur=label(c)});
    [].forEach.call(nav.children,function(b,i){var o=cur?b.textContent===cur:i===0;if(b.classList.contains('on')===o)return;b.classList.toggle('on',o);
      if(o){var l=b.offsetLeft,r=l+b.offsetWidth;if(l<nav.scrollLeft)nav.scrollLeft=l-8;else if(r>nav.scrollLeft+nav.clientWidth)nav.scrollLeft=r-nav.clientWidth+8}})}
  document.addEventListener('scroll',mark,{capture:true,passive:true});
  new MutationObserver(build).observe(app,{childList:true});build();
})();
