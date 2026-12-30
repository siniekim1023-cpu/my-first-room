{
const $=id=>document.getElementById(id), ADMIN=location.hash==='#booth-admin', BOOTH=ADMIN||location.hash==='#booth', VER=+(document.currentScript?.src.split('v=')[1]||0), BASE=BOOTH?'firstroom.booth':'firstroom.v2', WALL='firstroom.booth.rooms', OLD='firstroom.v1', clone=o=>JSON.parse(JSON.stringify(o));
const tpl=id=>ROOMS.find(r=>r.id===id), pc=R=>`${pyeong(R)}평`;
const setup=r=>clone({W:r.W,H:r.H,poly:r.poly,opens:r.opens,blocks:r.blocks,fixed:r.fixed,outs:r.outs});
const blank=()=>({prac:null,rooms:[],own:[],purse:{won:0,day:'',qday:'',q:0,seen:[],got:[]},needs:['sleep','study','cloth'],view:{prac:'art',mine:'art'}});
const DAY=10000, RIGHT=10000, AD=10000, DAILY=3, GOODS=Object.entries(ITEMS).filter(([,d])=>d.won), WON=n=>n.toLocaleString('ko-KR')+'원', today=()=>{ const d=new Date(); return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`; };
let db=blank();
let S=null, M='prac', sel=-1, tab='', showFlow=false, page='start';
// 되돌리기(past)와 다시 하기(ahead). 새로 고치면 다시 하기는 비운다. whose는 이 기록의 주인인 방
let past=[], ahead=[], whose=null; const keep=v=>{ past.push(v); if(past.length>50) past.shift(); ahead=[]; }, wipe=who=>{ past=[]; ahead=[]; whose=who; }, turnTo=(from,to,now)=>{ if(!from.length) return null; to.push(now()); return from.pop(); };
const geo=(m=>s=>{ const r=tpl(s.room); if(!s.flip) return r; if(!m.has(r)) m.set(r,mirror(r)); return m.get(r); })(new Map());
const R=()=>M==='mine'?S.room:geo(S), mine=()=>M==='mine';

/* 저장: 로그인하지 않으면 이 브라우저에만, 로그인하면 계정에도 남는다. 읽을 때는 모양이 맞는 것만 받는다 */
let me=null, link=null, seen=''; // 로그인한 사람, 계정과 어디까지 맞췄는지, 마지막으로 본 내용
const ME='firstroom.me', KEY=()=>me?`firstroom.u.${me.uid}`:BASE, LINK=()=>`firstroom.l.${me.uid}`;
const peek=k=>{ try{ return JSON.parse(localStorage.getItem(k)); }catch{ return null; } }, stow=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch{ return false; } }, drop=k=>{ try{ localStorage.removeItem(k); }catch{} };
const LIMIT={real:1,dream:2}; // 드림룸을 더 만드는 건 나중에 앱에서 유료로 연다
const num=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b, arr=(a,f)=>Array.isArray(a)&&a.every(f);
const okItem=i=>i&&Object.hasOwn(ITEMS,i.t)&&num(i.x,0,MOST)&&num(i.y,0,MOST)&&num(i.w,5,MOST)&&num(i.h,5,MOST)&&[0,1,2,3].includes(i.r)&&!!COLORS[i.c]&&(i.z==null||num(i.z,1,400))&&(i.n==null||(typeof i.n==='string'&&i.n.length<=14));
const okNeeds=a=>arr(a,k=>Object.hasOwn(NEEDS,k))&&a.length>0;
const okRoom=r=>r&&num(r.W,150,MOST)&&num(r.H,150,MOST)&&(r.poly==null||(arr(r.poly,p=>arr(p,v=>num(v,0,MOST))&&p.length===2)&&num(r.poly.length,3,40)&&!badShape(r.poly)))&&(r.outs==null||arr(r.outs,p=>num(p?.x,0,MOST)&&num(p.y,0,MOST)))&&(r.pic==null||['x','y','w','h'].every(k=>num(r.pic[k],-1e5,1e5)))
  &&arr(r.opens,o=>['door','win'].includes(o.k)&&num(o.side,0,outline(r).length-1)&&num(o.pos,0,MOST)&&num(o.len,20,MOST))&&arr(r.fixed,okItem)
  &&arr(r.blocks,b=>['bath','wall'].includes(b.k)&&[b.x,b.y].every(v=>num(v,0,MOST))&&[b.w,b.h].every(v=>num(v,5,MOST))&&(b.k==='wall'||(num(b.side,0,3)&&num(b.pos,0,MOST)&&num(b.len,20,300))));
const okBase=s=>s&&arr(s.items,okItem)&&okNeeds(s.needs)&&!!FLOORS[s.floor]&&!!WALLS[s.wall];
const okPrac=s=>okBase(s)&&!!tpl(s.room)&&num(s.bonus,0,15)&&arr(s.asked,Number.isInteger), okPhoto=p=>p==null||(typeof p.src==='string'&&p.src.length<9e5&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.src)&&(p.w==null||(num(p.x,0,1)&&num(p.y,0,1)&&num(p.w,.02,1)&&num(p.h,.02,1)))), okMine=s=>okBase(s)&&okRoom(s.room)&&Number.isInteger(s.id)&&s.kind in LIMIT&&typeof s.name==='string'&&s.name.length<=14&&okPhoto(s.photo);
// 예전에 저장한 방을 지금 방식(방 모양, 콘센트, 사진 자리)으로 옮긴다
function renew(s){ if(typeof s.pid!=='string'||!/^[a-z0-9]{1,40}$/.test(s.pid)) s.pid=null; if(!s.room.outs) s.room={...carve({...s.room,outs:[]}),outs:[]}; const p=s.photo, r=s.room; if(p?.w){ r.pic={x:-p.x/p.w*r.W,y:-p.y/p.h*r.H,w:r.W/p.w,h:r.H/p.h}; s.photo={src:p.src}; } return s; }
const okPurse=p=>p&&num(p.won,0,1e7)&&[p.day,p.qday].every(t=>typeof t==='string'&&t.length<12)&&num(p.q,0,3)&&arr(p.seen,Number.isInteger)&&arr(p.got,t=>Object.hasOwn(ITEMS,t)&&!!ITEMS[t].won);
function take(d){ if(!d) return; if(BOOTH&&typeof d.nick==='string'&&d.nick.length<=8) { db.nick=d.nick; db.id=d.id; } if(okPrac(d.prac)) db.prac=d.prac; const old=d.mine&&{...d.mine,id:1,kind:'real',name:'진짜 내 방'}; for(const r of [...(Array.isArray(d.rooms)?d.rooms:[]),...(old?[old]:[])]) if(okMine(r)&&db.rooms.filter(q=>q.kind===r.kind).length<LIMIT[r.kind]) db.rooms.push(renew(r)); if(okPurse(d.purse)) db.purse=d.purse; if(arr(d.own,okItem)) db.own=d.own; if(okNeeds(d.needs)) db.needs=d.needs; if(num(d.last,0,1e15)) db.last=d.last;
  for(const m of ['prac','mine']) if(['art','plan'].includes(d.view?.[m])) db.view[m]=d.view[m]; }
function load(){ db=blank(); const d=peek(KEY()); try{ if(d) take(d);
  else if(!BOOTH&&!me) { const o=peek(OLD); if(o) take({prac:o.cur&&{...o.cur,wall:0,needs:['sleep','study','cloth','eat'],items:o.cur.items.map(i=>({t:i.t,x:i.x*30,y:i.y*30,r:i.r,c:i.c,w:ITEMS[i.t].w,h:ITEMS[i.t].h}))}}); } }catch{} }
// 사진은 내용으로 만든 이름(pid)만 방에 적고 따로 저장한다
const picId=(m=>p=>{ if(!m.has(p)){ let a=0xdeadbeef, b=0x41c6ce57; for(let i=0;i<p.src.length;i++){ const c=p.src.charCodeAt(i); a=Math.imul(a^c,2654435761); b=Math.imul(b^c,1597334677); } m.set(p,(a>>>0).toString(36)+'z'+(b>>>0).toString(36)+'z'+p.src.length.toString(36)); } return m.get(p); })(new WeakMap());
const bare=()=>({...db,rooms:db.rooms.map(({photo,pid,...r})=>({...r,photo:null,pid:photo?picId(photo):pid||null}))}), body=()=>JSON.stringify(bare());
function save(){ if(S&&M==='prac') db.prac=S; else if(S){ const k=db.rooms.findIndex(r=>r.id===S.id); k<0?db.rooms.push(S):db.rooms[k]=S; }
  if(!stow(KEY(),db)) stow(KEY(),bare()); // 자리가 모자라면 사진만 빼고 저장
  if(me){ const b=body(); if(b!==seen){ seen=b; link.dirty=true; stow(LINK(),link); tell('wait'); later(); } } }

/* 화면 바꾸기. 아래 메뉴는 큰 화면 네 곳과 거기 딸린 화면에서만 보인다 */
const PAGES=['booth','start','hub','mart','my','purse','pay','acct','pick','fit','edit','play','result','sheet'], TAB={start:'start',pick:'start',hub:'hub',mart:'mart',my:'my',purse:'my',pay:'my'};
function show(v){ page=v; document.body.dataset.page=v; for(const n of PAGES) $(n).hidden=n!==v; $('bar').hidden=!TAB[v]; for(const b of $('bar').children) b.dataset.go===TAB[v]?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'); scrollTo(0,0); deepen(); }
// ← 가 가는 곳. 휴대폰의 뒤로 가기(버튼, 옆으로 밀기)도 같은 곳으로 간다. came은 나의 예산을 연 화면
let came='my', deep=false; const TO={edit:'eBack',fit:'fNo',play:'home',result:'rBack',sheet:'sBack',acct:'aNo'};
function back(){ if(TO[page]) return $(TO[page]).click(); if(page==='mart'&&S) return $('martBack').click(); if(page==='pay') return my(); if(page==='purse') return ({start,mart,pay}[came]||my)(); start(); }
function deepen(){ if(deep||page==='start'||page==='booth') return; deep=true; try{ history.pushState({deep},''); }catch{} }
addEventListener('popstate',()=>{ if(!deep) return; deep=false; const d=document.querySelector('dialog[open]'); d?d.close():back(); deepen(); });
document.querySelectorAll('[data-back]').forEach(b=>b.onclick=back);
const refresh=()=>({start,hub,mart,my,purse})[page]?.();
const chips=(el,list)=>{ el.innerHTML=Object.entries(NEEDS).map(([k,[n]])=>`<button type="button" data-n="${k}" aria-pressed="${list.includes(k)}">${n}</button>`).join(''); };
const flip=(list,k)=>list.includes(k)?(list.length>1?list.filter(v=>v!==k):list):Object.keys(NEEDS).filter(v=>v===k||list.includes(v));
const josa=(n,a,b)=>{ const l=n.slice(-1), c=l.charCodeAt(0)-0xAC00, end=/\d/.test(l)?'013678'.includes(l):c>=0&&c<11172?c%28>0:null; return n+(end==null?`${a}(${b})`:end?a:b); };
const on=(id,f)=>{ $(id).onclick=e=>{ const b=e.target.closest('button'); if(b) f(b.dataset,b); }; };

/* 처음 화면과 방 고르기 */
const I=(t,x,y,r,c)=>({t,x,y,r,c,w:ITEMS[t].w,h:ITEMS[t].h});
const HERO=[I('rug',130,150,0,1),I('bed',0,0,0,2),I('desk',150,0,0,0),I('chair',180,60,2,1),I('plant',120,0,0,3),I('night',0,215,0,9),I('ward',300,120,1,0),I('draw',0,280,3,4),I('rtable',165,170,0,4)];
const NOOK=[I('rug',232,205,0,1),I('bed',0,180,1,3),I('desk',180,0,0,0),I('chair',212,60,2,4),I('plant',440,0,0,3),I('rtable',267,225,0,0)];
function start(msg){ S=null; const r=!BOOTH&&(db.rooms.find(r=>r.id===db.last)||db.rooms[0]); $('hero').hidden=!!r; $('heroMine').hidden=!r;
  if(r){ draw($('heroC'),r.room,r,{mode:'art'}); $('heroName').textContent=r.name; } else { draw($('heroA'),ROOMS[1],{items:HERO},{mode:'art',pad:18}); draw($('heroB'),ROOMS[1],{items:HERO},{mode:'plan',pad:18}); }
  const ell=ROOMS.find(r=>r.poly)||ROOMS[0]; draw($('doorMine'),ROOMS[1],{items:HERO},{mode:'plan',bare:1,pad:18}); draw($('doorPrac'),ell,{floor:2,items:NOOK},{mode:'art'});
  $('mineNote').textContent=db.rooms.length?`꾸미던 방 ${db.rooms.length}개를 이어서 꾸며요.`:'평면도 사진으로 진짜 내 방을 만들어요.';
  $('goWon').hidden=BOOTH; $('goWon').textContent=`내 예산 ${WON(db.purse.won)}`; $('goDay').hidden=BOOTH||db.purse.day===today(); $('goDay').querySelector('b').textContent='+'+WON(DAY);
  $('resume').hidden=!db.prac?.items.length; $('news').textContent=typeof msg==='string'?msg:''; tell(state); $('news').hidden=!$('news').textContent; show('start'); }
/* 부스 전용(주소 끝에 #booth): 닉네임으로 시작하고, 끝나면 다음 사람에게 넘긴다. 완성한 방은 이 컴퓨터의 '오늘의 방'에 걸린다 (#booth-admin 에서 내리기) */
const okShow=g=>g&&typeof g.nick==='string'&&g.nick.length<=8&&arr(g.type,t=>typeof t==='string'&&t.length<90)&&g.type.length===2&&!!tpl(g.room)&&arr(g.items,okItem)&&!!FLOORS[g.floor]&&!!WALLS[g.wall];
const shown=()=>{ try{ const l=JSON.parse(localStorage.getItem(WALL)); return Array.isArray(l)?l.filter(okShow):[]; }catch{ return []; } }, hang=l=>{ try{ localStorage.setItem(WALL,JSON.stringify(l.slice(0,40))); }catch{} };
function booth(){ S=null; const l=shown(); $('bPic').toggleAttribute('hidden',!!l.length); $('wallBox').hidden=!l.length; $('allDown').hidden=!ADMIN; if(!l.length) draw($('bPic'),ROOMS[1],{items:HERO},{mode:'art'});
  $('gallery').innerHTML=l.map((g,k)=>`<div><button data-g="${k}"><svg id="g-${k}" aria-hidden="true"></svg><b>${esc(g.nick)}님의 방</b><span>${esc(g.type[0])}</span></button>${ADMIN?`<button class="down" data-down="${k}">내리기</button>`:''}</div>`).join(''); l.forEach((g,k)=>draw($('g-'+k),geo(g),g,{mode:'art'}));
  $('nick').value=''; show('booth'); $('nick').focus({preventScroll:true}); }
on('gallery',d=>{ const l=shown(); if(d.down) return sure('이 방을 내릴까요?',`${l[d.down].nick}님의 방이 전시에서 사라져요.`,'내리기',()=>{ l.splice(+d.down,1); hang(l); booth(); });
  const g=l[d.g]; draw($('lPic'),geo(g),g,{mode:'art'}); $('lName').textContent=`${g.nick}님의 ${g.type[0]} 방`; $('lType').textContent=`${tpl(g.room).name}. ${g.type[1]}`; $('look').showModal(); });
$('lNo').onclick=()=>$('look').close(); $('allDown').onclick=()=>sure('모든 방을 내릴까요?','이 컴퓨터에 전시된 방이 모두 사라져요.','모두 내리기',()=>{ hang([]); booth(); });
$('bForm').onsubmit=e=>{ e.preventDefault(); const n=$('nick').value.trim(); if(!n){ $('nick').value=''; return; } db=blank(); db.nick=n; db.id=Date.now(); M='prac'; tab=''; save(); start(); };
let yes=null, nay=null; const sure=(head,text,ok,f,no='취소',f2)=>{ $('cHead').textContent=head; $('cText').textContent=text; $('cYes').textContent=ok; $('cNo').textContent=no; $('cNo').hidden=!no; yes=f; nay=f2; if(!$('clear').open) $('clear').showModal(); };
$('cNo').onclick=()=>{ $('clear').close(); nay?.(); }; $('cYes').onclick=()=>{ $('clear').close(); yes(); };
document.querySelectorAll('.next').forEach(b=>{ b.hidden=!BOOTH; b.onclick=()=>sure('다음 사람에게 넘길까요?',`${db.nick}님이 꾸미던 내용은 지워지고 닉네임 화면으로 돌아가요. 방 연습에서 완성한 방은 오늘의 방에 남아요.`,'넘기기',()=>{ S=null; db=blank(); try{ localStorage.removeItem(BASE); }catch{} booth(); }); });
/* 계정: 이메일과 비밀번호. 방은 늘 이 기기에 먼저 저장하고, 잠시 뒤 계정에도 저장한다 */
const CLOUD=!BOOTH&&!!FIRE.key, GONE=['TOKEN_EXPIRED','USER_NOT_FOUND','USER_DISABLED','INVALID_REFRESH_TOKEN'], WRONG='이메일이나 비밀번호가 맞지 않아요.', MANY='오늘은 메일을 더 보낼 수 없어요. 내일 다시 해 주세요.', MAIL='이메일 주소를 다시 확인해 주세요.';
const OOPS={EMAIL_EXISTS:'이미 가입한 이메일이에요. 로그인하거나 비밀번호를 찾아 보세요.',INVALID_EMAIL:MAIL,RESET_PASSWORD_EXCEED_LIMIT:MANY,QUOTA_EXCEEDED:MANY,INVALID_LOGIN_CREDENTIALS:WRONG,INVALID_PASSWORD:WRONG,EMAIL_NOT_FOUND:WRONG,USER_NOT_FOUND:WRONG,WEAK_PASSWORD:'비밀번호는 여섯 글자 이상으로 적어 주세요.',TOO_MANY_ATTEMPTS_TRY_LATER:'너무 여러 번 시도했어요. 조금 뒤에 다시 해 주세요.',OFFLINE:'인터넷 연결을 확인하고 다시 해 주세요.',OLD:'새 버전이 나왔어요. 새로고침한 뒤 다시 로그인해 주세요.'};
const STATE={ok:'계정에 저장됐어요',wait:'계정에 저장하는 중이에요',off:'지금은 이 기기에만 저장돼 있어요. 연결되면 계정에도 저장해요',old:'새 버전이 나왔어요. 새로고침해 주세요'};
let state='ok', timer=0, busy=false, asking=false, stale=false, how='login'; // stale: 다른 기기에서 고쳤는지 먼저 봐야 한다
function tell(s){ state=s; $('yState').textContent=STATE[s]+'.'; if(s==='old'){ $('news').textContent=STATE.old+'.'; $('news').hidden=false; } $('fKeep').textContent=me?'사진은 내 계정에 저장돼서 다른 기기에서도 보여요. 다른 이용자는 볼 수 없어요.':'사진은 이 브라우저에만 저장되고 다른 곳으로 보내지 않아요.'; }
const pids=s=>new Set((JSON.parse(s||'{}').rooms||[]).map(r=>r.pid).filter(Boolean)); // 이 내용에 쓰인 사진들
const later=(ms=8000)=>{ if(!timer) timer=setTimeout(()=>{ timer=0; sync(); },ms); }, still=()=>{ clearTimeout(timer); timer=0; };
const calm=()=>!document.querySelector('dialog[open],.held')&&page!=='fit'&&page!=='acct'; // 묻거나 끄는 중에는 화면을 바꾸지 않는다
const unmark=({v,stamp,...d})=>d, match=(at,base,dirty)=>{ link={at,sent:[],base,dirty}; stow(LINK(),link); tell(dirty?'wait':'ok'); }; // 계정과 맞춘 때를 적어 둔다
async function sync(last){ still(); if(!me||busy||asking||state==='old'||!(stale||link.dirty)) return; const who=me; let wait=0; busy=true;
  try{ if(stale){ if(!calm()){ wait=3000; return; } const r=await Cloud.read(who); if(me!==who) return; if(!calm()){ wait=3000; return; }
      const far=r&&JSON.parse(r.data); if(far?.v>VER) return tell('old');
      if(!r){ if(link.at) await Cloud.check(who).catch(e=>{ throw GONE.includes(e.code)?Object.assign(e,{code:'USER_NOT_FOUND'}):e; }); if(me!==who) return; link.at=''; link.dirty=true; }
      else if(link.sent.includes(far.stamp)){ const b=JSON.stringify(unmark(far)); match(r.at,b,body()!==b); }
      else if(r.at!==link.at) link.dirty?settle(far,r.at):adopt(far,r.at);
      stale=false; if(asking) return; }
    if(link.dirty){ const b=body(), was=pids(link.base), now=pids(b); for(const r of db.rooms) if(r.photo&&!was.has(picId(r.photo))) await Cloud.putPhoto(who,picId(r.photo),r.photo.src); if(me!==who) return;
      const stamp=Math.random().toString(36).slice(2); link.sent=[...link.sent,stamp].slice(-9); stow(LINK(),link);
      const at=await Cloud.write({...who,at:link.at},JSON.stringify({...JSON.parse(b),v:VER,stamp}),last===true); if(me!==who) return; match(at,b,body()!==b); for(const id of was) if(!now.has(id)) await Cloud.dropPhoto(who,id).catch(()=>{}); if(me!==who) return; }
    tell(link.dirty?'wait':'ok'); pull(); }
  catch(e){ if(me!==who) return; if(GONE.includes(e.code)) lost(e.code); else if(['FAILED_PRECONDITION','ALREADY_EXISTS'].includes(e.code)||(e.code==='NOT_FOUND'&&link.at)){ stale=true; wait=1000; } else { tell('off'); wait=30000; } }
  finally{ busy=false; if(me===who&&!asking&&(stale||link.dirty)) later(wait||8000); } }
// 이 기기에 없는 사진을 계정에서 가져온다
let pulling=false; async function pull(){ if(!me||pulling) return; pulling=true; const who=me; let got=false;
  try{ for(const {id,pid} of db.rooms.filter(r=>r.pid&&!r.photo)){ const p={src:await Cloud.photo(who,pid)}; if(me!==who) return; const r=db.rooms.find(r=>r.id===id); if(!r||r.photo||r.pid!==pid) continue; if(p.src&&okPhoto(p)) r.photo=p; else r.pid=null; got=true; } }catch{}
  finally{ pulling=false; if(got&&me===who){ stow(KEY(),db)||stow(KEY(),bare()); if(page==='edit'&&calm()) drawEdit(); } } }
// 계정에 있는 내용을 이 기기로 가져온다. 이 기기에 이미 있는 사진은 다시 받지 않는다
function adopt(far,at){ const pics=new Map(db.rooms.filter(r=>r.photo).map(r=>[picId(r.photo),r.photo])), old=body(), at0={page,M,sid:S?.id}; db=blank(); take(far); for(const r of db.rooms) r.photo=pics.get(r.pid)||null; seen=body(); match(at,seen,false); stow(KEY(),db)||stow(KEY(),bare()); if(seen!==old) boot(at0); }
// 두 기기에서 따로 고쳤을 때: 돈과 산 가구는 합치고, 방은 이 기기에서 안 고쳤으면 계정 것을 쓰고, 둘 다 고쳤으면 물어본다
function settle(far,at){ const base=JSON.parse(link.base||'{}'), core=d=>JSON.stringify([d.rooms,d.own,d.prac]), p=db.purse, f=okPurse(far.purse)?far.purse:blank().purse, t=today();
  const purse={...f,won:Math.min(1e7,Math.max(0,f.won+p.won-(base.purse?.won||0))),day:p.day===t?t:f.day,...(p.qday===t&&{qday:t,q:f.qday===t?Math.max(p.q,f.q):p.q}),got:[...new Set([...f.got,...p.got])]};
  const theirs=()=>{ adopt({...far,purse},at); const b=JSON.stringify({...JSON.parse(seen),purse:f}); match(at,b,seen!==b); };
  if(base.rooms&&core(JSON.parse(body()))===core(base)) return theirs();
  const list=d=>d.rooms?.map(r=>`${r.name}(가구 ${r.items.length}개)`).join(', ')||'만든 방 없음'; asking=true;
  sure('다른 기기에서도 방을 고쳤어요',`하나만 남길 수 있어요. 이 기기: ${list(db)}. 다른 기기: ${list(far)}.`,'이 기기 것 남기기',()=>{ asking=false; db.purse=purse; match(at,JSON.stringify(unmark(far)),true); seen=body(); stow(KEY(),db)||stow(KEY(),bare()); refresh(); sync(); },'다른 기기 것 남기기',()=>{ asking=false; theirs(); sync(); }); }
$('clear').onclose=()=>{ if(asking&&!$('clear').open&&me){ asking=false; stale=true; later(60000); } }; // 고르지 않고 닫으면 잠시 뒤 다시 묻는다
function leave(clean){ still(); if(clean){ drop(KEY()); drop(LINK()); } me=link=null; seen=''; stale=false; drop(ME); load(); state='ok'; start(); } // 이 기기에 로그인하지 않고 만든 방은 그대로 남아 있다
function lost(code){ const gone=code==='USER_NOT_FOUND'; leave(gone); gone?sure('계정이 지워졌어요','다른 기기에서 이 계정을 지웠어요.','확인',()=>{},''):sure('로그인이 풀렸어요','다시 로그인하면 이어서 할 수 있어요.','로그인',()=>acct('login'),'나중에'); }
async function signIn(kind,email,pw,nick){ const who=await Cloud[kind](email,pw), guest=db; who.email=email; who.nick=nick||email.split('@')[0].slice(0,12);
  if(kind==='join'){ me=who; seen=body(); match('','',true); stow(BASE,blank()); }
  else{ const r=await Cloud.read(who), far=r?JSON.parse(r.data):{}; if(far.v>VER) throw Object.assign(new Error('OLD'),{code:'OLD'}); if(r?.nick) who.nick=r.nick; me=who; const l=peek(LINK());
    if(l){ link=l; load(); seen=body(); stale=true; } else { db=blank(); take(far); seen=body(); match(r?.at||'',seen,!r); } }
  stow(ME,me); stow(KEY(),db)||stow(KEY(),bare()); state=link.dirty?'wait':'ok'; my(); if(kind==='login') bring(guest); sync(); pull(); }
// 로그인하기 전에 이 기기에서 만든 방을 계정으로 옮긴다
function bring(guest){ if(!guest.rooms.length) return; const left={}; for(const k in LIMIT) left[k]=LIMIT[k]-db.rooms.filter(r=>r.kind===k).length; const come=[], stay=[]; for(const r of guest.rooms) (left[r.kind]-->0?come:stay).push(r);
  const names=l=>l.map(r=>r.name).join(', '), rest=stay.length?` ${josa(names(stay),'은','는')} 계정에 자리가 없어서 이 기기에 남아요. 로그아웃하면 다시 보여요.`:'';
  if(!come.length) return sure('이 기기에 있던 방',rest.trim(),'확인',()=>{},'');
  sure('이 기기에 있던 방도 옮길까요?',`${josa(names(come),'을','를')} 계정으로 옮겨요.${rest}`,'옮기기',()=>{ for(const r of come){ if(db.rooms.some(q=>q.id===r.id)) r.id=Date.now()+db.rooms.length; if(db.rooms.some(q=>q.name===r.name)) r.name=['드림룸 1','드림룸 2'].find(n=>!db.rooms.some(q=>q.name===n))||r.name; db.rooms.push(r); }
    db.own.push(...clone(guest.own)); db.purse.got=[...new Set([...db.purse.got,...guest.purse.got])]; guest.rooms=stay; if(!stay.length) guest.own=[]; stow(BASE,guest); save(); refresh(); },'옮기지 않기'); }
async function signOut(){ $('yOut').disabled=true; for(let k=0;k<3&&me&&link.dirty&&!asking;k++){ while(busy) await new Promise(f=>setTimeout(f,100)); await sync(); } $('yOut').disabled=false; if(!me||asking) return; const out=()=>{ leave(true); my('로그아웃했어요.'); };
  link.dirty?sure('아직 계정에 저장하지 못했어요','지금 로그아웃하면 마지막에 고친 내용이 사라져요. 인터넷에 연결된 뒤에 다시 해 보세요.','그래도 로그아웃',out):out(); }
const FORM={login:['로그인','다른 기기에서 만든 방을 이어서 꾸밀 수 있어요.','로그인'],pass:['비밀번호 변경','지금 비밀번호를 확인하고 새 비밀번호로 바꿔요. 다른 기기에서는 새 비밀번호로 다시 로그인하면 돼요.','비밀번호 바꾸기'],join:['회원가입','지금까지 만든 방과 사진은 계정으로 옮겨져요. 이메일은 로그인하고 비밀번호를 찾을 때만 써요.','가입하기'],
  find:['비밀번호 찾기','가입한 이메일을 적으면 비밀번호를 바꾸는 링크를 보내 드려요.','메일 받기'],drop:['계정을 지울까요?','계정에 저장한 방과 사진, 내 예산이 모두 사라지고 되돌릴 수 없어요. 지우려면 비밀번호를 적어 주세요.','계정 지우기']};
const aSay=(t,ok)=>{ $('aMsg').textContent=t; $('aMsg').classList.toggle('ok',!!ok); };
function acct(kind){ how=kind; const [head,note,ok]=FORM[kind], d=kind==='drop', c=kind==='pass', j=kind==='join', f=kind==='find', l=kind==='login'; $('aHead').textContent=head; $('aNote').textContent=note; $('aOk').textContent=ok; aSay('');
  $('aTabs').hidden=!l&&!j; $('aMailBox').hidden=d||c; $('aPassBox').hidden=$('aTick').hidden=f; $('aNewBox').hidden=!c; $('aNickBox').hidden=$('aInfo').hidden=!j; $('aFind').hidden=j||f; for(const b of $('aTabs').children) b.setAttribute('aria-pressed',b.dataset.a===kind);
  $('aPassName').textContent=c?'지금 비밀번호':'비밀번호'; $('aRule').textContent=j?' (여섯 글자 이상)':''; $('aPass').autocomplete=j?'new-password':'current-password'; if(me) $('aMail').value=me.email;
  if(page!=='acct'){ $('aPass').value=$('aNew').value=''; $('aShow').checked=$('aAge').checked=false; $('aPass').type=$('aNew').type='password'; show('acct'); } if(MOUSE.matches) (d||c||(!f&&$('aMail').value)?$('aPass'):$('aMail')).focus(); }
function my(msg){ S=null; $('yHead').textContent=me?`${me.nick}님`:'로그인하고 이어서 꾸며요'; $('yMail').textContent=me?me.email:'다른 휴대폰이나 컴퓨터에서도 내 방이 그대로 보여요.'; $('yIn').hidden=!!me; $('yState').hidden=$('yMore').hidden=!me; $('yCard').hidden=!CLOUD; $('yWon').textContent=WON(db.purse.won); $('yNote').textContent=typeof msg==='string'?msg:''; tell(state); show('my'); }
$('goAcct').onclick=()=>acct('login'); $('goJoin').onclick=()=>acct('join'); $('yPass').onclick=()=>acct('pass'); $('yDrop').onclick=()=>acct('drop'); $('yOut').onclick=signOut; on('aTabs',d=>acct(d.a)); $('aFind').onclick=()=>acct('find'); $('aNo').onclick=()=>{ if($('aOk').disabled) return; how==='find'&&!me?acct('login'):my(); };
$('aShow').onchange=()=>{ $('aPass').type=$('aNew').type=$('aShow').checked?'text':'password'; };
$('aForm').onsubmit=async e=>{ e.preventDefault(); const kind=how, m=$('aMail').value.trim(), pw=$('aPass').value, n=$('aNick').value.trim(), fresh=$('aNew').value, bad=!['drop','pass'].includes(kind)&&!/^\S+@\S+\.\S+$/.test(m)?MAIL:kind!=='find'&&!pw?(kind==='pass'?'지금 비밀번호를 적어 주세요.':'비밀번호를 적어 주세요.'):kind==='pass'&&fresh.length<6?'새 비밀번호는 여섯 글자 이상으로 적어 주세요.':kind==='join'&&pw.length<6?OOPS.WEAK_PASSWORD:kind==='join'&&!n?'닉네임을 적어 주세요.':kind==='join'&&!$('aAge').checked?'개인정보 안내를 읽고 동의에 체크해 주세요.':''; aSay(bad); if(bad) return;
  const all=[...$('aForm').querySelectorAll('button,input')]; all.forEach(b=>b.disabled=true); aSay('잠시만 기다려 주세요.',true);
  try{ if(kind==='find'){ await Cloud.find(m); aSay('메일을 보냈어요. 메일에 있는 링크에서 비밀번호를 바꾼 뒤 로그인해 주세요. 안 보이면 스팸함도 확인해 주세요.',true); }
    else{ if(kind==='drop'){ asking=true; while(busy) await new Promise(f=>setTimeout(f,100)); await Cloud.drop({...await Cloud.login(me.email,pw),at:''}); leave(true); my('계정을 지웠어요.'); } else if(kind==='pass'){ while(busy) await new Promise(f=>setTimeout(f,100)); me.refresh=await Cloud.change(me,pw,fresh); stow(ME,me); my('비밀번호를 바꿨어요.'); } else await signIn(kind,m,pw,kind==='join'?n:''); $('aPass').value=$('aNew').value=''; aSay(''); } }
  catch(x){ aSay(['drop','pass'].includes(kind)&&OOPS[x.code]===WRONG?(kind==='pass'?'지금 비밀번호가 맞지 않아요.':'비밀번호가 맞지 않아요.'):OOPS[x.code]||'지금은 연결이 안 돼요. 잠시 뒤에 다시 해 주세요.'); }
  finally{ if(kind==='drop') asking=false; all.forEach(b=>b.disabled=false); } };
if(CLOUD){ me=peek(ME); if(!me?.uid||!me.refresh||typeof me.nick!=='string'||typeof me.email!=='string') me=null; else { link=peek(LINK())||{at:'',sent:[],base:'',dirty:false}; stale=true; }
  document.addEventListener('visibilitychange',()=>{ if(!me) return; if(document.hidden) sync(true); else { stale=true; sync(); } }); addEventListener('online',()=>sync()); addEventListener('storage',e=>{ if(e.key===ME) location.reload(); }); }
load(); if(me) seen=body();
let kindOf='any', lot=null;
function roll(){ const pool=ROOMS.filter(r=>(kindOf==='any'||r.kind===kindOf)&&r.id!==lot?.room), r=pool[Math.random()*pool.length|0]; lot={room:r.id,flip:Math.random()<.5}; }
function showLot(){ const r=tpl(lot.room); draw($('lotPic'),geo(lot),{},{mode:'art'}); $('lotName').textContent=r.name; $('lotNote').textContent=r.note; $('lotCash').textContent=`예산 ${r.budget}만 원`; for(const b of $('homes').children) b.setAttribute('aria-pressed',b.dataset.h===kindOf); }
$('homes').innerHTML=Object.entries(KINDS_OF_HOME).map(([k,n])=>`<button data-h="${k}">${n}</button>`).join('');
on('homes',d=>{ kindOf=d.h; roll(); showLot(); }); $('lotMore').onclick=()=>{ roll(); showLot(); }; $('lotGo').onclick=()=>practice(lot.room,lot.flip);
function practice(room,flip){ M='prac'; S={room,flip:!!flip,needs:[...db.needs],items:[],bonus:0,asked:[],floor:0,wall:0}; play('가구를 누르면 방에 들어와요. 끌어서 옮겨 보세요.'); }
function pick(){ S=null; const same=l=>l.length===db.needs.length&&l.every(k=>db.needs.includes(k));
  $('presets').innerHTML=PRESETS.map(([n,l],k)=>`<button data-p="${k}" aria-pressed="${same(l)}">${n}</button>`).join(''); chips($('pNeeds'),db.needs); if(page==='pick') return;
  roll(); showLot(); $('rooms').innerHTML=ROOMS.map(r=>`<button data-r="${r.id}"><svg id="th-${r.id}" aria-hidden="true"></svg><b>${r.name}</b><span>${r.note}</span><span>예산 ${r.budget}만 원</span></button>`).join(''); ROOMS.forEach(r=>draw($('th-'+r.id),r,{},{mode:'art'})); show('pick'); }
on('presets',d=>{ db.needs=[...PRESETS[d.p][1]]; save(); pick(); }); on('pNeeds',d=>{ db.needs=flip(db.needs,d.n); save(); pick(); $('pNeeds').querySelector(`[data-n=${d.n}]`).focus(); });
on('rooms',d=>practice(d.r));

/* 나의 방: 진짜 내 방 하나와 드림룸 둘 */
const enter=s=>{ M='mine'; S=s; db.last=s.id; };
function hub(){ S=null; for(const [id,kind,add] of [['slotReal','real','진짜 내 방 만들기'],['slotDream','dream','드림룸 만들기']]){ const l=db.rooms.filter(r=>r.kind===kind);
    $(id).innerHTML=l.map(r=>`<div class="slot"><button class="open" data-open="${r.id}"><svg id="sl-${r.id}" aria-hidden="true"></svg><b>${esc(r.name)}</b><span>${r.room.W}×${r.room.H}cm, ${pc(r.room)}</span><span>가구 ${r.items.length}개</span></button><button class="toss" data-toss="${r.id}" aria-label="${esc(r.name)} 지우기">지우기</button></div>`).join('')+(l.length<LIMIT[kind]?`<button class="new" data-new="${kind}">${add}</button>`:'');
    l.forEach(r=>draw($('sl-'+r.id),r.room,r,{mode:'art'})); }
  show('hub'); }
for(const id of ['slotReal','slotDream']) on(id,d=>{ const r=db.rooms.find(r=>String(r.id)===(d.open||d.toss));
  if(d.open){ enter(r); play(`${r.name}, 이어서 꾸며 보세요.`); }
  else if(d.toss) sure(`${josa(r.name,'을','를')} 지울까요?`,'방 구조와 놓은 가구가 사라져요. 지우면 되돌릴 수 없어요.','지우기',()=>{ db.rooms=db.rooms.filter(q=>q!==r); save(); hub(); });
  else { const n=[1,2].find(n=>!db.rooms.some(r=>r.name===`드림룸 ${n}`))||1; enter({id:Date.now(),kind:d.new,name:d.new==='real'?'진짜 내 방':`드림룸 ${n}`,room:setup(tpl('m')),needs:[...db.needs],items:[],floor:0,wall:0}); edit('평면도 사진이 있으면 먼저 넣어 보세요. 없으면 방 크기를 적고 구조를 끌어서 맞추면 돼요.'); } });

/* 끌기 공통 */
function grab(svg,h){ let d=null; const at=e=>{ const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x,p.y]; };
  // 가구를 잡았을 때만 화면 스크롤을 막는다. 빈 곳을 밀면 평소처럼 스크롤된다
  svg.addEventListener('touchstart',e=>{ if(e.target.closest('.it')) e.preventDefault(); },{passive:false});
  svg.addEventListener('pointerdown',e=>{ if(d||e.button) return; const g=e.target.closest('.it'); if(!g) return h.none(...at(e)); const k=g.dataset.k,[x,y]=at(e);
    svg.querySelector('g.layer').classList.add('held'); d={id:e.pointerId,k,x,y,o:h.pick(k),far:false}; svg.setPointerCapture(e.pointerId); svg.focus({preventScroll:true}); });
  svg.addEventListener('pointermove',e=>{ if(!d||e.pointerId!==d.id) return; const [x,y]=at(e); if(!d.far&&Math.hypot(x-d.x,y-d.y)<4) return; d.far=true; d.now=[x,y];
    d.raf??=requestAnimationFrame(()=>{ if(!d) return; d.raf=null; h.move(d.k,d.o[0]+d.now[0]-d.x,d.o[1]+d.now[1]-d.y); }); });
  const end=(e,stop)=>{ if(!d||e.pointerId!==d.id) return; const t=d; if(t.raf){ cancelAnimationFrame(t.raf); if(!stop) h.move(t.k,t.o[0]+t.now[0]-t.x,t.o[1]+t.now[1]-t.y); } d=null; svg.querySelectorAll('.held').forEach(n=>n.remove()); h.end(t.k,t.far&&!stop,e); };
  svg.addEventListener('pointerup',e=>end(e)); svg.addEventListener('pointercancel',e=>end(e,true)); }
// 이 범위를 지나는 반듯한 벽들의 위치. k=0이면 세로 벽의 x, k=1이면 가로 벽의 y
const flats=(k,lo,hi)=>walls(R()).filter(w=>Math.abs(w.u[k])<.001&&Math.min(w.a[1-k],w.b[1-k])<hi&&Math.max(w.a[1-k],w.b[1-k])>lo).map(w=>w.a[k]);
// 벽과 옆 가구에 6cm 안으로 가까워지면 딱 붙인다
function snap(a,x,y,obs,step){ const g={x:x-8,y:y-8,w:a.w+16,h:a.h+16}, by=obs.filter(o=>cross(g,o)), one=(v,len,max,p,q)=>{ const c=[...(p==='x'?flats(0,g.y,g.y+g.h):flats(1,g.x,g.x+g.w)).flatMap(e=>[e,e-len]),...by.flatMap(o=>[o[p]-len,o[p]+o[q],o[p],o[p]+o[q]-len])].filter(c=>Math.abs(c-v)<=6).sort((m,n)=>Math.abs(m-v)-Math.abs(n-v))[0]; return Math.max(0,Math.min(max-len,c??Math.round(v/step)*step)); };
  return [one(x,a.w,R().W,'x','w'),one(y,a.h,R().H,'y','h')]; }

/* 내 방 구조. 고른 것(sel): o 문·창문, b 욕실·벽, f 붙박이, p 콘센트. 모양을 고칠 때는 w 벽, v 모서리 */
const bag=(r,c)=>({o:r.opens,b:r.blocks,f:r.fixed,p:r.outs})[c], part=(r,k)=>k&&bag(r,k[0])?.[+k.slice(1)], KIND={door:'문',win:'창문',bath:'욕실',wall:'벽·기둥'};
const called=(r,k)=>{ const p=part(r,k); return k[0]==='f'?label(p):k[0]==='p'?'콘센트':KIND[p.k]; }, partKeys=r=>['o','b','f','p'].flatMap(c=>(bag(r,c)||[]).map((_,k)=>c+k)), wallKey=k=>k?.[0]==='w'||k?.[0]==='v';
const lastDoor=(r,k)=>part(r,k)?.k==='door'&&r.opens.filter(o=>o.k==='door').length<2;
const span=(r,s)=>walls(r)[s].len;
function badRoom(r){ const solid=[...r.blocks,...r.fixed].map(rect), shape=badShape(outline(r)); if(shape) return shape;
  for(const o of r.opens){ if(o.len<(o.k==='door'?60:20)) return o.k==='door'?'문 폭은 60cm 이상이어야 해요.':'창문 길이는 20cm 이상이어야 해요.'; if(o.pos<0||o.pos+o.len>span(r,o.side)+.5) return `${KIND[o.k]}이 벽보다 길거나 벽 밖으로 나가요.`; }
  if(r.opens.some((o,k)=>r.opens.some((p,n)=>n>k&&p.side===o.side&&o.pos<p.pos+p.len&&p.pos<o.pos+o.len))) return '문이나 창문끼리 겹쳐요.';
  for(const b of r.blocks) if(b.k==='bath'){ if(b.w<90||b.h<90) return '욕실은 가로세로 90cm 이상으로 넣어 주세요.'; if(b.pos<0||b.pos+b.len>(b.side%2?b.h:b.w)) return '욕실 문이 욕실 벽보다 길어요.'; }
  if(solid.some(a=>a.w<5||a.h<5||!inside(r,a))) return '방 밖으로 나가는 구조가 있어요.';
  if(solid.some((a,k)=>solid.some((b,n)=>n>k&&cross(a,b)))) return '다른 구조와 겹쳐요.';
  if(r.opens.some(o=>r.blocks.some(b=>hitQ(quad(r,o,5),rect(b)))||(o.k==='door'&&r.fixed.some(f=>hitQ(quad(r,o,5),rect(f)))))) return '문이나 창문 앞을 막아요.'; return ''; }
let ghost=null, next=null, shaping=false, turn=0, shapeKey='', seePhoto=false; const snapE=()=>({r:JSON.stringify(S.room),p:S.photo,i:S.pid});
function edit(msg,shape){ sel=null; wipe(null); shaping=!!shape; shapeKey=''; seePhoto=false; if(page!=='edit') show('edit'); drawEdit(msg||'고칠 부분을 누르거나 끌어서 옮겨 보세요.'); }
// 고른 구조의 오른쪽 아래 점을 끌면 크기가 바뀐다
const grip=(r,k)=>{ const p=part(r,k); if(!p||k[0]==='p') return null; if(k[0]!=='o'){ const a=rect(p); return [a.x+a.w,a.y+a.h]; } return at(r,p,p.pos+p.len); };
function sketch(){ const r=ghost||S.room; draw($('blue'),r,{photo:seePhoto?S.photo:null},{mode:'plan',edit:1,shape:shaping,sel,grip:grip(r,sel)}); }
function drawEdit(msg){ const r=S.room, p=part(r,sel), t=sel?.[0]; sketch(); if(msg) $('eSay').textContent=msg;
  $('edit').classList.toggle('shaping',shaping); $('edit').classList.toggle('traced',!!(S.photo||S.pid)); $('ePeek').hidden=!S.photo||!r.pic; $('ePeek').setAttribute('aria-pressed',seePhoto); $('shapeGo').textContent=shaping?'모양 다 맞췄어요':'벽을 끌어서 모양 고치기'; for(const b of $('shapes').children) b.setAttribute('aria-pressed',b.dataset.s===(r.poly?shapeKey:'box'));
  $('eArea').textContent=pc(r); $('eTitle').value=S.name; $('ePhoto').firstElementChild.textContent=S.photo?'다른 사진으로 바꾸기':'평면도 사진 넣기'; $('edit').classList.toggle('fresh',!S.photo&&!S.pid&&!S.items.length); $('eNoPhoto').hidden=!S.photo&&!S.pid; $('eW').value=r.W; $('eH').value=r.H; $('eBase').value=''; $('eUndo').disabled=!past.length; $('eRedo').disabled=!ahead.length; chips($('eNeeds'),S.needs); const was=$('eSel').dataset.k; $('eSel').hidden=!p&&!(shaping&&sel); $('eSel').dataset.k=sel||''; if(sel&&sel!==was) $('eSel').parentElement.scrollTop=0;
  if($('eSel').hidden) return save();
  const set=(l,i,name,v)=>{ $(l).hidden=name==null; if(name!=null){ $(l).firstElementChild.textContent=name+' (cm)'; $(i).value=Math.round(v); } }; for(const l of ['lw','lh','lx','ly']) set(l); $('eRot').hidden=$('eDel').hidden=false; $('eDel').disabled=false; $('eDel').textContent='빼기';
  if(t==='w'){ $('eName').textContent='고른 벽'; set('lw','ew','벽 길이',edgesOf(outline(r))[+sel.slice(1)].len); $('eRot').textContent='이 벽 꺾기'; $('eDel').hidden=true; }
  else if(t==='v'){ $('eName').textContent='고른 모서리'; $('eRot').textContent='비스듬히 깎기'; $('eDel').textContent='모서리 없애기'; $('eDel').disabled=outline(r).length<4; }
  else { $('eName').textContent=called(r,sel);
    if(t==='o'){ const {u}=walls(r)[p.side]; set('lw','ew',p.k==='door'?'폭':'길이',p.len); set('lx','ex',Math.abs(u[0])>.7?(u[0]>0?'왼쪽 벽 끝에서':'오른쪽 벽 끝에서'):(u[1]>0?'위쪽 벽 끝에서':'아래쪽 벽 끝에서'),p.pos); }
    else { if(t!=='p'){ set('lw','ew','가로',p.w); set('lh','eh',t==='f'?'깊이':'세로',p.h); } set('lx','ex','왼쪽 벽에서',p.x); set('ly','ey','위쪽 벽에서',p.y); }
    $('eRot').hidden=t==='o'||t==='p'||p.k==='wall'; $('eRot').textContent=t==='f'?'돌리기':'욕실 문 방향 바꾸기'; $('eDel').disabled=lastDoor(r,sel); }
  save(); }
function commit(n,ok){ const bad=badRoom(n); if(bad){ drawEdit(bad); return false; } keep(snapE()); S.room=n; drawEdit(ok||'바꿨어요.'); return true; }
function change(fn,ok){ const n=clone(S.room); fn(n); if(!badRoom(n)) n.outs=pin(n,n.outs); return commit(n,ok); }
// 방 모양을 바꾸면 안에 있던 구조를 새 벽에 다시 앉힌다
function reshape(pts,push,ok){ const l=tidy(pts), bad=badShape(l), n=outline(S.room).length; if(bad){ drawEdit(bad); return false; } const {room,lost}=refit(S.room,l,push); if(l.length!==n) sel=null; return commit(room,ok(room)+(lost.length?` 자리가 없어서 뺐어요: ${lost.join(', ')}`:'')); }
const nowSize=r=>`방은 이제 ${r.W}×${r.H}cm, ${pc(r)}이에요.`;
$('shapes').innerHTML=Object.entries(SHAPES).map(([k,[n]])=>`<button data-s="${k}">${n}</button>`).join('');
on('shapes',({s})=>{ turn=s===shapeKey?turn+1:0; const r=S.room; sel=null; shaping=s!=='box'; if(reshape(shapeOf(s,turn,r.W,r.H),null,()=>s==='box'?'네모난 방으로 바꿨어요.':'벽의 길이표를 끌어서 내 방과 똑같이 맞춰 주세요. 같은 모양을 한 번 더 누르면 방향이 돌아가요.')) shapeKey=s; drawEdit(); });
$('shapeGo').onclick=()=>{ shaping=!shaping; sel=null; drawEdit(shaping?'벽을 끌면 밀리고, 모서리를 끌면 비스듬해져요. 벽을 누르면 길이를 적거나 꺾을 수 있어요.':'벽 모양은 이제 안 움직여요. 문, 창문, 콘센트를 끌어서 자리를 맞춰 주세요.'); };
const val=id=>Math.round(Number($(id).value));
for(const [id,k,p,q,s] of [['eW','W','x','w',0],['eH','H','y','h',1]]) $(id).onchange=()=>change(r=>{ const was=r[k], v=val(id), pts=r.poly?.map(c=>c.map((n,i)=>i===s&&n>was-1?v:n)); if(!num(v,150,MOST)){ r[k]=v; delete r.poly; return; }
  for(const a of [...r.blocks,...r.fixed]){ const len=rect(a)[q]; a[p]=a[p]+len===was?v-len:Math.max(0,Math.min(v-len,a[p])); } for(const o of r.outs) if(o[p]===was) o[p]=v; if(r.pic){ r.pic[p]*=v/was; r.pic[q]*=v/was; }
  if(pts){ Object.assign(r,badShape(pts)?{poly:pts}:refit({...r,blocks:r.blocks,fixed:r.fixed},pts).room); return; } r[k]=v; for(const o of r.opens) if(o.side%2===s) o.pos=Math.max(0,Math.min(v-o.len,o.pos)); },'방 크기를 바꿨어요.');
$('ew').onchange=()=>{ const v=val('ew'), k=sel; if(k[0]==='w'){ if(num(v,20,MOST)) reshape(wallLength(outline(S.room),+k.slice(1),v),null,nowSize); else drawEdit(`벽 길이는 20cm에서 ${MOST}cm 사이로 넣어 주세요.`); return; }
  change(r=>{ const p=part(r,sel); if(sel[0]==='o') p.len=v; else { p.w=v; if(p.k==='bath'&&!(p.side%2)) p.pos=Math.max(0,Math.min(p.pos,v-p.len)); } }); };
$('eh').onchange=()=>change(r=>{ const p=part(r,sel); p.h=val('eh'); if(p.k==='bath'&&p.side%2) p.pos=Math.max(0,Math.min(p.pos,p.h-p.len)); });
$('ex').onchange=()=>change(r=>{ const p=part(r,sel); p[sel[0]==='o'?'pos':'x']=val('ex'); }); $('ey').onchange=()=>change(r=>{ part(r,sel).y=val('ey'); });
$('eBase').innerHTML='<option value="">고르세요</option>'+ROOMS.map(r=>`<option value="${r.id}">${r.name}</option>`).join('');
$('eBase').onchange=()=>{ const r=tpl($('eBase').value), {pic,W,H}=S.room; if(r){ keep(snapE()); S.room=setup(r); if(pic) S.room.pic={x:pic.x*r.W/W,y:pic.y*r.H/H,w:pic.w*r.W/W,h:pic.h*r.H/H}; sel=null; shapeKey=''; drawEdit(`${r.name} 구조를 가져왔어요. 치수를 내 방에 맞게 고쳐 주세요.`); } };
const PARTS={door:'문',win:'창문',out:'콘센트',bath:'욕실',wall:'벽·기둥',sink:'싱크대',fridge:'냉장고',wash:'세탁기',closet:'붙박이장'};
$('eAdd').innerHTML=Object.entries(PARTS).map(([k,n])=>`<button data-k="${k}">+ ${n}</button>`).join('');
on('eAdd',({k})=>{ const r=S.room, W=walls(r), solid=[...r.blocks,...r.fixed].map(rect), tryIt=(key,o)=>{ const n=clone(r); n[key].push(o); if(badRoom(n)) return false; sel=key[0]+(n[key].length-1); return change(m=>m[key].push(o),`${PARTS[k]} 추가 완료. 끌어서 자리를 맞춰 주세요.`); };
  if(k==='out'){ // 이미 있는 콘센트에서 가장 먼 벽에 놓는다
    let best=null; for(const w of W) for(let t=20;t<w.len;t+=20){ const [x,y]=along(w,t), s=stick(r,{x,y}); if(!s) continue; const d=Math.min(400,...r.outs.map(o=>Math.hypot(o.x-s.x,o.y-s.y))); if(!best||d>best.d) best={d,x:s.x,y:s.y}; }
    if(best&&r.outs.length<20){ sel='p'+r.outs.length; return change(m=>m.outs.push({x:best.x,y:best.y}),'콘센트 추가 완료. 실제 자리로 끌어다 놓으면 벽에 붙어요.'); } }
  else if(k==='door'||k==='win'){ for(const len of k==='door'?[90,80,70,60]:[120,80,40]) for(const side of r.poly?W.map((_,n)=>n):[2,3,1,0]) for(let pos=0;pos+len<=W[side].len;pos+=10) if(tryIt('opens',{k,side,pos,len})) return; }
  else for(const g of k==='bath'?[150,120,90]:k==='wall'?[40,20,10]:[0]) for(let y=0;y<r.H;y+=10) for(let x=0;x<r.W;x+=10) for(const q of k in ITEMS?[0,3,1,2]:[0]) if((a=>inside(r,a)&&!solid.some(b=>cross(a,b)))(k in ITEMS?rect(fx(k,x,y,q)):{x,y,w:g,h:g})&&(k in ITEMS?tryIt('fixed',fx(k,x,y,q)):tryIt('blocks',k==='bath'?{k,x,y,w:g,h:g,side:x>r.W/2?1:3,pos:10,len:70}:{k,x,y,w:g,h:g}))) return;
  drawEdit(`${PARTS[k]} 넣을 자리가 없어요. 다른 구조를 옮겨 보세요.`); });
on('eNeeds',({n})=>{ S.needs=flip(S.needs,n); drawEdit(); $('eNeeds').querySelector(`[data-n=${n}]`).focus(); });
$('eRot').onclick=()=>{ const k=+sel.slice(1), pts=outline(S.room); if(sel[0]==='w'){ const l=bend(pts,k); return l?reshape(l,null,()=>'벽을 꺾었어요. 길이표를 끌어서 깊이를 맞춰 주세요.'):drawEdit('이 벽은 짧아서 꺾을 수 없어요.'); } if(sel[0]==='v') return reshape(chop(pts,k),null,()=>'모서리를 깎았어요. 하얀 점을 끌어서 기울기를 맞춰 주세요.');
  change(r=>{ const p=part(r,sel); if(sel[0]==='f'){ p.r=(p.r+1)%4; const [w,h]=size(p); p.x=Math.min(p.x,r.W-w); p.y=Math.min(p.y,r.H-h); } else { p.side=(p.side+1)%4; p.pos=Math.max(0,Math.round(((p.side%2?p.h:p.w)-p.len)/2)); } }); };
const cutPart=()=>{ if($('eDel').disabled||$('eDel').hidden) return; const k=sel; if(k?.[0]==='v') return reshape(outline(S.room).filter((_,n)=>n!==+k.slice(1)),null,()=>'모서리를 없앴어요.'); if(!part(S.room,k)) return; sel=null; change(r=>bag(r,k[0]).splice(+k.slice(1),1),'뺐어요.'); }; $('eDel').onclick=cutPart;
const rewind=(from,to,msg)=>{ const v=turnTo(from,to,snapE); if(!v) return; S.room=JSON.parse(v.r); S.photo=v.p; S.pid=v.i; sel=null; drawEdit(msg); }; $('eUndo').onclick=()=>rewind(past,ahead,'한 단계 되돌렸어요.'); $('eRedo').onclick=()=>rewind(ahead,past,'되돌린 것을 다시 했어요.');
$('ePeek').onclick=()=>{ seePhoto=!seePhoto; drawEdit(seePhoto?'사진을 비춰서 벽과 문 자리를 맞춰 보세요.':'사진을 가렸어요.'); };
function dragShape(k,x,y){ const pts=outline(S.room), i=+k.slice(1), five=v=>Math.round(v/5)*5; let l, push=null;
  if(k[0]==='v'){ const n=pts.length, by=[pts[(i+n-1)%n],pts[(i+1)%n]], one=(v,c)=>by.map(p=>p[c]).filter(q=>Math.abs(q-v)<=9).sort((a,b)=>Math.abs(a-v)-Math.abs(b-v))[0]??five(v); l=pts.map((p,q)=>q===i?[one(x,0),one(y,1)]:p); }
  else { const w=edgesOf(pts)[i], m=along(w,w.len/2), c=Math.abs(w.n[0])>.5?0:1; let d=(x-m[0])*w.n[0]+(y-m[1])*w.n[1]; d=Math.abs(w.u[0]*w.u[1])<.001?(five(m[c]+d*w.n[c])-m[c])*w.n[c]:five(d); l=moveWall(pts,i,d); push={k:i,d:[w.n[0]*d,w.n[1]*d]}; }
  if(badShape(l)) return; next={l,push}; ghost=refit(S.room,l,push,true).room; sketch(); }
// 구조 하나를 (x, y)로 옮긴다. 문과 창문은 가장 가까운 벽, 콘센트는 벽면에 붙는다. '방 구조'와 '방 꾸미기'가 같이 쓴다
function slide(r,k,x,y,more=[]){ const p=part(r,k);
  if(k[0]==='p'){ const s=stick(r,{x,y}); if(s){ p.x=s.x; p.y=s.y; } }
  else if(k[0]==='o'){ let best=null; walls(r).forEach((w,side)=>{ const t=(x-w.a[0])*w.u[0]+(y-w.a[1])*w.u[1], [a,b]=along(w,Math.max(0,Math.min(w.len,t))), d=Math.hypot(a-x,b-y); if(w.len>=p.len&&(!best||d<best.d)) best={d,side,t,len:w.len}; }); if(best){ p.side=best.side; p.pos=Math.max(0,Math.min(Math.floor(best.len-p.len),Math.round((best.t-p.len/2)/5)*5)); } }
  else [p.x,p.y]=snap(rect(p),x,y,[...[...r.blocks,...r.fixed].filter(o=>o!==p).map(rect),...more],5); }
const nudge=(r,k,m)=>{ const p=part(r,k); if(k[0]==='o'){ const {u}=walls(r)[p.side]; p.pos+=Math.round(m[0]*u[0]+m[1]*u[1]); } else { p.x+=m[0]; p.y+=m[1]; } };
grab($('blue'),{ none(){ sel=null; drawEdit(); }, pick(k){ const r=S.room; if(k==='h') return grip(r,sel); sel=k; next=null; drawEdit(); if(k[0]==='v') return outline(r)[+k.slice(1)]; if(k[0]==='w'){ const w=edgesOf(outline(r))[+k.slice(1)]; return along(w,w.len/2); } const p=part(r,k); return k[0]==='o'?mid(r,p):[p.x,p.y]; },
  move(k,x,y){ if(wallKey(k)) return dragShape(k,x,y); ghost=clone(S.room); const r=ghost,p=part(r,k==='h'?sel:k), five=v=>Math.round(v/5)*5;
    if(k==='h'){ if(sel[0]==='o'){ const w=walls(r)[p.side], t=(x-w.a[0])*w.u[0]+(y-w.a[1])*w.u[1]; p.len=Math.max(p.k==='door'?60:20,Math.min(Math.floor(w.len),five(t))-p.pos); } else { const w=Math.max(5,Math.min(r.W,five(x))-p.x), h=Math.max(5,Math.min(r.H,five(y))-p.y), m=p.k==='bath'?90:p.k==='wall'?5:20; [p.w,p.h]=(p.r%2?[h,w]:[w,h]).map(v=>Math.max(m,v)); if(p.k==='bath') p.pos=Math.max(0,Math.min(p.pos,(p.side%2?p.h:p.w)-p.len)); } }
    else slide(r,k,x,y); sketch(); },
  end(k,moved){ const n=ghost, s=next; ghost=next=null; if(!moved||!n) return drawEdit(); if(s) return reshape(s.l,s.push,nowSize); change(r=>Object.assign(r,n),k==='h'?'크기를 바꿨어요.':'자리를 옮겼어요.'); } });
$('blue').onkeydown=e=>{ const m={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,-5],ArrowDown:[0,5]}[e.key], r=S.room, names=(l,c)=>l.map((_,k)=>c+k);
  if(e.key==='Enter'){ const all=[...(shaping?[...names(outline(r),'w'),...names(outline(r),'v')]:[]),...partKeys(r)]; sel=all[(all.indexOf(sel)+1)%all.length]; drawEdit(); }
  else if(m&&wallKey(sel)){ e.preventDefault(); const pts=outline(r), i=+sel.slice(1), w=edgesOf(pts)[i], p=sel[0]==='v'?pts[i]:along(w,w.len/2); next=null; if(sel[0]==='v') return reshape(pts.map((q,n)=>n===i?[q[0]+m[0],q[1]+m[1]]:q),null,nowSize); dragShape(sel,p[0]+m[0],p[1]+m[1]); ghost=null; if(next) reshape(next.l,next.push,nowSize); next=null; }
  else if(m&&part(r,sel)){ e.preventDefault(); change(n=>nudge(n,sel,m)); } else if(e.key==='Delete') cutPart(); };
$('eTitle').onchange=()=>{ S.name=$('eTitle').value.trim()||(S.kind==='real'?'진짜 내 방':'드림룸'); drawEdit('이름을 바꿨어요.'); }; $('eBack').onclick=()=>hub();

/* 평면도 사진: 벽과 방을 찾아 우리 그림으로 다시 그려 보여 준다. 집 전체나 방 하나를 골라 만들고, 못 찾으면 사진에 네 모서리를 직접 맞춘다 */
// mode one 집 전체를 만들기, mine 내 방만 고르기. whole 찾은 집 전체, pick 고른 방(-1은 아직), plan 지금 만들 것, things 싱크대·냉장고·세탁기, put 그림에 찍어 넣는 중인 것, hand 직접 맞추는 중, see 사진과 비교하는 중, s 사진 1칸이 몇 cm인지(가로, 세로), how 크기를 어떻게 알았는지
let fit=null, homeMode='one'; const INSIDE={bath:'욕실',sink:'싱크대',fridge:'냉장고',wash:'세탁기'};
// 주변보다 진하고 두껍고 긴 선을 벽으로 보고 처음 위치를 짐작한다. 치수선처럼 얇은 선은 뺀다. 못 찾으면 가장자리에서 조금 안쪽
function guess(cv){ const {width:w,height:h}=cv, d=cv.getContext('2d').getImageData(0,0,w,h).data, V=new Float32Array(w*h), I=new Float64Array((w+1)*(h+1)), q=Math.max(12,Math.max(w,h)/10|0);
  for(let y=0,k=0;y<h;y++) for(let x=0,sum=0;x<w;x++,k++){ V[k]=d[k*4]*.3+d[k*4+1]*.59+d[k*4+2]*.11; sum+=V[k]; I[(y+1)*(w+1)+x+1]=I[y*(w+1)+x+1]+sum; }
  const ink=new Uint8Array(w*h);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const a=Math.max(0,x-q),b=Math.min(w,x+q),c=Math.max(0,y-q),e=Math.min(h,y+q), m=(I[e*(w+1)+b]-I[c*(w+1)+b]-I[e*(w+1)+a]+I[c*(w+1)+a])/((b-a)*(e-c)); ink[y*w+x]=V[y*w+x]<m*.82?1:0; }
  const thick=map=>{ const o=new Uint8Array(w*h); for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++){ let ok=1; for(let j=-1;j<2&&ok;j++) for(let i=-1;i<2;i++) if(!map[(y+j)*w+x+i]){ ok=0; break; } o[y*w+x]=ok; } return o; };
  // 두 줄로 그린 벽은 사이를 메워서 한 벽으로 본다
  const fill=map=>{ const o=map.slice(), g=Math.max(w,h)*.02; for(const [n,m,at] of [[h,w,(a,b)=>a*w+b],[w,h,(a,b)=>b*w+a]]) for(let a=0;a<n;a++) for(let b=0,last=-1;b<m;b++) if(map[at(a,b)]){ if(last>=0&&b-last>1&&b-last<=g) for(let k=last+1;k<b;k++) o[at(a,k)]=1; last=b; } return o; };
  // 줄마다 길게 이어진 부분만 더한다. 문이나 창문에서 끊겨도 된다
  const long=(map,n,m,at)=>[...Array(n)].map((_,a)=>{ let sum=0,c=0; for(let b=0;b<=m;b++){ if(b<m&&map[at(a,b)]) c++; else { if(c>m*.05) sum+=c; c=0; } } return sum/m; });
  const edge=l=>{ const n=l.length, find=l=>{ const top=Math.max(...l), on=[]; if(top<.15) return null; l.forEach((v,k)=>{ if(v>=top*.45){ const z=on[on.length-1]; if(z&&k-z[1]<=2) z[1]=k; else on.push([k,k]); } }); const a=on[0][1]+1, b=on[on.length-1][0]; return on.length>1&&b-a>n*.25?[a,b]:null; };
    // 사진 둘레의 테두리는 안쪽에 진짜 벽이 따로 있을 때만 뺀다
    return find(l.map((v,k)=>k<n*.03||k>n*.97?0:v))||find(l); };
  for(const map of [()=>thick(ink),()=>thick(fill(ink)),()=>ink]){ const m=map(), X=edge(long(m,w,h,(a,b)=>b*w+a)), Y=edge(long(m,h,w,(a,b)=>a*w+b)); if(X&&Y) return {x:X[0],y:Y[0],w:X[1]-X[0],h:Y[1]-Y[0]}; }
  return {x:w*.08,y:h*.08,w:w*.84,h:h*.84}; }
const fitBox=()=>fit.plan?fit.plan.frame:fit.c, fitArea=()=>fit.plan?twice(fit.plan.poly)/2:fit.c.w*fit.c.h;
const cm=id=>{ const v=Number($(id).value); return Math.round(v>MOST?v/10:v); }; // MOST보다 크면 mm로 적은 것이다
// 가로, 세로, 평수 가운데 하나를 넣으면 나머지를 사진 비율로 채운다. 가로를 넣고 세로도 넣으면 따로 늘어난다
const wholeArea=()=>fit.whole&&!fit.hand?twice(fit.whole.poly)/2:fitArea(), need=()=>fit.mode==='mine'&&many()&&!fit.hand&&fit.pick<0; // need: 내 방을 아직 안 골랐다
function fitSize(from){ const b=fitBox(), v=Number($(from).value); if(!(v>0)){ if(from!=='fH'){ fit.s=null; fit.how='none'; fitFill(from); fitHow(); } return; } fit.how='typed';
  if(from==='fP'||from==='fA'){ const k=Math.sqrt(from==='fP'?v*33058/fitArea():v*1e4/wholeArea()); fit.free=false; fit.s=[k,k]; } else { const k=cm(from)/(from==='fW'?b.w:b.h); if(from==='fH'&&$('fW').value) fit.free=true; fit.s=fit.free&&fit.s?(from==='fW'?[k,fit.s[1]]:[fit.s[0],k]):[k,k]; } fitFill(from); fitHow(); }
function fitFill(from){ const b=fitBox(), s=fit.s, put=(id,v)=>{ if(id!==from) $(id).value=v; }; put('fW',s?Math.round(b.w*s[0]):''); put('fH',s?Math.round(b.h*s[1]):''); put('fP',s?(fitArea()*s[0]*s[1]/33058).toFixed(1):''); put('fA',s?(wholeArea()*s[0]*s[1]/1e4).toFixed(1):''); }
// 크기를 어떻게 알았는지 알려 준다. 사진에는 비율만 있고 실제 크기는 숫자가 하나라도 있어야 안다
function fitHow(warn){ const h=fit.how; $('fHow').textContent={num:'사진에 적힌 숫자로 계산',door:'문 폭으로 어림',typed:'적은 숫자로 계산',none:'아직 몰라요'}[h]; $('fHow').dataset.h=h;
  $('fSize').textContent=warn||{num:`사진에 적힌 숫자${fit.nums&&`(${fit.nums})`}를 읽었어요. 실제와 다르면 고쳐 주세요.`,door:'사진에 적힌 숫자가 없어서 문을 85cm로 보고 어림했어요. 아는 숫자 하나만 고치면 나머지는 사진 비율로 맞춰져요.',typed:'나머지는 사진 비율로 맞췄어요.',none:`사진만으로는 ${fit.hand?'빨간 네모의':'실제'} 크기를 알 수 없어요. 아는 숫자 하나만 적으면 나머지는 사진 비율로 계산해요.`}[h]; for(const id of ['fLW','fLH','fLP']) $(id).hidden=need(); $('fLA').hidden=fit.hand||!fit.whole; }
const TINT=['#f5dca6','#c9daee','#f3c9b6','#c8e2c9','#dccfec','#f2cfd9','#c9e5e8','#e4d8b8'], tint=k=>fit.names[k]==='욕실'?'#dfe8ec':TINT[k%TINT.length], many=()=>!!fit.whole&&fit.names.filter(t=>t!=='욕실').length>1, all=()=>fit.mode==='one'||!many()&&fit.pick<0;
// 욕실로 본 칸은 '욕실', 나머지는 넓은 순서로 번호를 붙인다
function roomNames(p,bath){ const big=p.rooms.map((r,k)=>[k,twice(r.poly)]).filter(([k])=>k!==bath?.room).sort((a,b)=>b[1]-a[1]).map(v=>v[0]); return p.rooms.map((_,k)=>k===bath?.room?'욕실':big.length>1?`방 ${big.indexOf(k)+1}`:'방'); }
// 찾은 구조를 실제로 만들어질 모습 그대로 그린다. 크기를 모르면 숫자 없이 어림잡아 그린다
function drawFound(){ const p=fit.whole, b=p.frame, k=fit.s; let W=k?Math.round(b.w*k[0]):0, H=k?Math.round(b.h*k[1]):0; const sure=num(W,150,MOST)&&num(H,150,MOST); if(!sure){ const z=900/Math.max(b.w,b.h); W=Math.round(b.w*z); H=Math.round(b.h*z); }
  const {room,nodoor}=planRoom({plan:p,bath:fit.bath,things:fit.mode==='one'?fit.things:[]},W,H); if(nodoor) room.opens=room.opens.filter(o=>o.k!=='door'); fit.made=room;
  const zones=p.rooms.map((r,n)=>{ const pts=r.poly.map(([x,y])=>[(x-b.x)/b.w*W,(y-b.y)/b.h*H]); return {pts,fill:tint(n),name:fit.names[n],size:sure?`${(twice(pts)/2/33058).toFixed(1)}평`:'',on:fit.pick===n,off:fit.pick>=0&&fit.pick!==n}; }); draw($('fPic'),room,{},{mode:'plan',bare:!sure,names:1,zones:many()||fit.pick>=0?zones:null}); }
// 사진 위에 찾은 벽을 겹쳐 보여 준다. 직접 맞출 때는 네 모서리를 끌 수 있다
function drawFit(){ if(fit.whole&&!fit.hand&&!fit.see) return drawFound(); const {iw,ih,c}=fit, p=fit.hand?null:fit.plan, m=Math.max(iw,ih), r=m/60, pts={tl:[c.x,c.y],tr:[c.x+c.w,c.y],bl:[c.x,c.y+c.h],br:[c.x+c.w,c.y+c.h]}, d=l=>'M'+l.map(q=>q.map(v=>+v.toFixed(1)).join(' ')).join('L')+'z'; let s='';
  if(p){ const tag=(x,y,t,col)=>box(x-r*(t.length*.62+.5),y-r*.9,r*(t.length*1.24+1),r*1.8,col,r*.5)+`<text x="${x}" y="${y+r*.42}" font-size="${r*1.2}" text-anchor="middle" fill="#fff" font-weight="700">${t}</text>`; if(fit.mode==='one') s+=fit.things.filter(t=>!t.std).map(t=>`<rect x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" fill="#fff3bf" fill-opacity=".5" stroke="${RED}" stroke-width="${r*.35}"/>`+tag(t.x+t.w/2,t.y+t.h/2,INSIDE[t.t],'#2b2622')).join(''); if(fit.pick<0) s+=fit.whole.rooms.map((q,k)=>`<path d="${d(q.poly)}" fill="${tint(k)}" fill-opacity=".45" stroke="#8a5a34" stroke-width="${r*.3}"/>`).join('');
    s+=`<path d="${d(p.poly)}" fill="none" stroke="${RED}" stroke-width="${r*.45}" stroke-linejoin="round"/>`; for(const o of p.opens){ const a=p.poly[o.side], q=p.poly[(o.side+1)%p.poly.length], z=Math.hypot(q[0]-a[0],q[1]-a[1]), on=t=>[a[0]+(q[0]-a[0])*t/z,a[1]+(q[1]-a[1])*t/z], win=o.is==='win', col=win?'#1a73d9':'#1d7f4e'; s+=`<path d="M${on(o.pos).join(' ')}L${on(o.pos+o.len).join(' ')}" stroke="${col}" stroke-width="${r*.9}" fill="none"/>`+tag(...on(o.pos+o.len/2),win?'창문':'문',col); } }
  else if(!fit.busy) s=`<path d="M0 0H${iw}V${ih}H0z${d([pts.tl,pts.bl,pts.br,pts.tr])}" fill="#2b2622" opacity=".5"/><rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" fill="none" stroke="${RED}" stroke-width="${r*.4}"/>`+Object.entries(pts).map(([k,[x,y]])=>`<g class="it" data-k="${k}"><circle cx="${x}" cy="${y}" r="${r*3}" fill="transparent"/><circle cx="${x}" cy="${y}" r="${r*1.2}" fill="#fff" stroke="${RED}" stroke-width="${r*.5}"/></g>`).join('');
  $('fPic').setAttribute('viewBox',`${-r*3} ${-r*3} ${iw+r*6} ${ih+r*6}`); putLayer($('fPic'),`<rect width="${iw}" height="${ih}" fill="#fff"/><image href="${photoURL(fit.src)}" width="${iw}" height="${ih}" ${fit.busy?'opacity=".45"':''}/>${s}`); }
// 부채꼴이 있으면 그것이 문이다. 없으면 문 폭에 가장 가까운 빈틈 하나만 문으로 본다
function nameOpens(p,s){ const arc=p.opens.some(o=>o.k==='door'), wide=s?90/s:Math.min(p.frame.w,p.frame.h)*.25, gap=arc?null:p.opens.filter(o=>o.k!=='win'&&o.len>wide*.6&&o.len<wide*1.6).sort((a,b)=>Math.abs(a.len-wide)-Math.abs(b.len-wide))[0]; for(const o of p.opens) o.is=o===gap?'door':o.k==='gap'&&!arc?'':o.k==='door'?'door':'win'; p.opens=p.opens.filter(o=>o.is); }
$('eFile').onchange=async()=>{ const f=$('eFile').files[0]; $('eFile').value=''; if(!f) return; const u=URL.createObjectURL(f), im=new Image(); im.src=u; try{ await im.decode(); }catch{ return drawEdit('이 사진은 열 수 없어요. JPG나 PNG 사진으로 다시 넣어 주세요.'); }
  // 긴 쪽을 1000칸으로 맞춘다. 작은 사진은 키워야 얇은 벽과 숫자가 보인다
  const z=Math.min(3,1000/Math.max(im.naturalWidth,im.naturalHeight)), w=Math.round(im.naturalWidth*z), h=Math.round(im.naturalHeight*z), cv=document.createElement('canvas'), x=cv.getContext('2d',{willReadFrequently:true}), put=deg=>{ cv.width=w; cv.height=h; x.imageSmoothingQuality='high'; x.fillStyle='#fff'; x.fillRect(0,0,w,h); x.translate(w/2,h/2); x.rotate(-deg*Math.PI/180); x.drawImage(im,-w/2,-h/2,w,h); x.setTransform(1,0,0,1,0,0); }; put(0); const tilt=tiltOf(x.getImageData(0,0,w,h)); if(tilt) put(tilt); URL.revokeObjectURL(u);
  let src=''; for(const q of [.7,.5,.3]){ src=cv.toDataURL('image/jpeg',q); if(src.length<6e5) break; } const now=fit={src,iw:w,ih:h,c:{x:0,y:0,w,h},s:null,free:false,busy:true,whole:null,plan:null,bath:null,names:[],things:[],put:null,pick:-1,mode:homeMode,how:'none',nums:'',hand:false,see:false}; for(const id of ['fW','fH','fP','fA']) $(id).value=''; $('fGo').disabled=true; for(const id of ['fBox','fPhoto','fKind','fRooms','fThings','fLW','fLH','fLP','fLA']) $(id).hidden=true; $('fHow').textContent=$('fSize').textContent=''; $('fSay').textContent='사진에서 벽과 방을 찾고 있어요. 몇 초만 기다려 주세요.'; show('fit'); drawFit();
  await new Promise(f=>setTimeout(f,60)); if(fit!==now) return; let p=null, seen=[]; try{ const im=x.getImageData(0,0,w,h); p=readPlan(im); if(p?.score<.3) p=null; /* 평면도가 아닌 사진 */ if(p?.poly) seen=findInside(im,p); }catch(e){ console.warn(e); } if(fit!==now) return; fit.busy=false; let s=p?.scale||p?.about||0; if(p?.poly&&!p.scale&&(twice(p.poly)/2*s*s/33058<p.rooms.length||Math.max(p.frame.w,p.frame.h)*s>MOST)) s=0; // 방 하나가 한 평도 안 되거나 집이 20m를 넘으면 문을 잘못 본 것이다
  if(p?.poly){ nameOpens(p,s); fit.bath=bathOf(p); for(const r of p.rooms) nameOpens(r,s); fit.whole=fit.plan=p; fit.things=seen; fit.names=roomNames(p,fit.bath); fit.c={...p.frame}; if(s) fit.s=[s,s]; fit.how=!s?'none':p.scale?'num':'door'; fit.nums=p.nums.filter(t=>t.replace(/\D/g,'').length>2).slice(0,3).join(', '); } else { fit.hand=true; fit.c=guess(cv); }
  aim(fit.mode); };
// 집 전체를 만들지, 내 방만 고를지. 방이 하나뿐인 사진이면 고를 것 없이 그 방이다
function aim(mode){ fit.mode=homeMode=mode; fit.put=null; const own=fit.names.flatMap((t,k)=>t==='욕실'?[]:[k]); choose(mode==='mine'&&!fit.hand&&own.length===1?own[0]:-1); }
function choose(k){ fit.pick=k; fit.plan=fit.hand?null:k<0?fit.whole:fit.whole.rooms[k]; fitFill(); drawFit(); fitText(); }
function fitText(){ const p=fit.whole, hand=fit.hand, one=fit.mode==='one', n=k=>fit.made.opens.filter(o=>o.k===k).length; $('fPhoto').hidden=!p||hand; $('fPhoto').textContent=fit.see?'찾은 구조':'사진 비교'; $('fPhoto').setAttribute('aria-pressed',fit.see); $('fBox').hidden=!p; $('fBox').textContent=hand?'찾은 구조':'직접 맞추기'; $('fBox').setAttribute('aria-pressed',hand); $('fGo').disabled=need();
  $('fKind').hidden=!p||hand; for(const b of $('fKind').children) b.setAttribute('aria-pressed',b.dataset.m===fit.mode); fitHow();
  $('fRooms').hidden=hand||one||!many(); $('fRooms').innerHTML=$('fRooms').hidden?'':fit.names.map((t,k)=>[t==='욕실'?999:+t.slice(2),`<button data-f="${k}" aria-pressed="${fit.pick===k}"><i style="background:${tint(k)}"></i>${t}</button>`]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]).join('');
  const has=k=>k==='bath'?!!fit.made?.blocks.some(b=>b.k==='bath'):!!fit.made?.fixed.some(f=>f.t===k); $('fThings').hidden=!p||hand||!one; $('fThings').innerHTML=$('fThings').hidden?'':Object.entries(INSIDE).map(([k,t])=>`<button data-t="${k}" aria-pressed="${has(k)}" ${fit.put===k?'class="now"':''}>${has(k)?'':'+ '}${t}</button>`).join('');
  if(hand){ $('fSay').textContent=p?'하얀 점 네 개를 끌어서 빨간 네모를 방 안쪽 벽에 맞춰 주세요.':'이 사진에서는 벽을 찾지 못했어요. 하얀 점 네 개를 끌어서 빨간 네모를 방 안쪽 벽에 맞춰 주세요.'; return; }
  if(fit.put){ $('fSay').textContent=`${INSIDE[fit.put]}${fit.put==='bath'?'이':'가'} 있는 자리를 그림에서 눌러 주세요.`; return; }
  if(need()){ $('fSay').textContent='내 방을 눌러 주세요.'; return; } if(!one){ $('fSay').textContent=many()?`${fit.names[fit.pick]}만 만들어요. 다른 방이면 그 방을 누르세요.`:'방이 하나라서 이 방을 만들어요.'; return; }
  const l=[many()?`방 ${fit.names.filter(t=>t!=='욕실').length}개`:'방 모양',...Object.keys(INSIDE).filter(has).map(k=>INSIDE[k]),n('door')&&`문 ${n('door')}개`,n('win')&&`창문 ${n('win')}개`].filter(Boolean), miss=Object.keys(INSIDE).filter(k=>!has(k));
  $('fSay').textContent=`${l.join(', ')} 찾았어요.${miss.length?` ${miss.map(k=>INSIDE[k]).join(', ')}도 있으면 아래에서 누르고 그림에 자리를 찍어 주세요.`:''}`; }
on('fKind',({m})=>aim(m)); on('fRooms',({f})=>{ choose(+f===fit.pick?-1:+f); $('fRooms').querySelector(`[data-f="${f}"]`)?.focus(); });
// 찾은 것을 누르면 빼고, 없는 것을 누르면 그림에 찍어 넣는다
on('fThings',({t})=>{ const b=$('fThings').querySelector(`[data-t="${t}"]`); if(b.getAttribute('aria-pressed')==='true'){ fit.put=null; if(t==='bath'){ fit.bath=null; fit.names=roomNames(fit.whole,null); } else fit.things=fit.things.filter(q=>q.t!==t); } else { fit.things=fit.things.filter(q=>q.t!==t); fit.put=fit.put===t?null:t; } drawFit(); fitText(); $('fThings').querySelector(`[data-t="${t}"]`)?.focus(); });
$('fPic').addEventListener('click',e=>{ if(!fit||fit.busy||fit.hand) return; if(fit.put){ const p=fit.whole, b=p.frame, m=$('fPic').getScreenCTM().inverse(); let x=m.a*e.clientX+m.e, y=m.d*e.clientY+m.f; if(!fit.see){ x=b.x+x/fit.made.W*b.w; y=b.y+y/fit.made.H*b.h; }
    const k=fit.put; if(k==='bath'){ fit.bath=bathAt(p,x,y); fit.names=roomNames(p,fit.bath); } else fit.things.push({t:k,x,y,std:1}); fit.put=null; if(fit.see) drawFound(); drawFit(); fitText(); if(!(k==='bath'?fit.made.blocks.some(q=>q.k==='bath'):fit.made.fixed.some(f=>f.t===k))){ if(k==='bath'){ fit.bath=null; fit.names=roomNames(p,null); } else fit.things=fit.things.filter(q=>q.t!==k); fit.put=k; drawFit(); fitText(); $('fSay').textContent=`거기에는 ${INSIDE[k]} 자리가 모자라요. 다른 곳을 눌러 주세요.`; } return; }
  const z=e.target.closest('[data-z]'); if(z&&fit.mode==='mine') choose(+z.dataset.z===fit.pick?-1:+z.dataset.z); });
// 막힌 칸 가운데 가장 욕실다운 것: 변기와 세면대 그림이 있고(wet), 크기가 알맞고, 바닥 색이 다르거나 그려진 것이 많고, 현관문이 없는 칸
function bathOf(p){ const area=twice(p.poly)/2, s=p.scale, big=b=>s?b.n*s*s/10000:b.n/area*20, mids=p.opens.filter(o=>o.is==='door').map(o=>{ const a=p.poly[o.side], b=p.poly[(o.side+1)%p.poly.length], z=Math.hypot(b[0]-a[0],b[1]-a[1]), t=(o.pos+o.len/2)/z; return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]; });
  const l=p.cells.filter(b=>b.full>.72&&big(b)>1&&big(b)<9&&Math.min(b.w,b.h)>Math.min(p.frame.w,p.frame.h)*.16&&!mids.some(([x,y])=>x>b.x-p.T&&x<b.x+b.w+p.T&&y>b.y-p.T&&y<b.y+b.h+p.T)).map(b=>({b,v:Math.min(1,b.tint/25)+Math.min(1,b.busy*9)+(b.doors.length?.7:big(b)>1.7&&big(b)<5?.6:0)-Math.abs(big(b)-3.2)*.12+((b.wet??.5)-.5)*3})).sort((a,b)=>b.v-a.v); return l[0]?.v>.5?l[0].b:null; }
// 누른 자리의 욕실. 막힌 칸이면 그 칸이 욕실이고, 트인 곳이면 가까운 구석에 150cm 칸을 만든다
function bathAt(p,x,y){ const k=p.rooms.findIndex(r=>inPoly(r.poly,x,y)), c=p.cells.find(c=>k>=0?c.room===k:c.room==null&&x>c.x&&x<c.x+c.w&&y>c.y&&y<c.y+c.h), top=Math.max(...p.rooms.map(r=>twice(r.poly))); if(c&&(k<0||p.rooms.length>1&&twice(p.rooms[k].poly)<top)) return c;
  const f=k>=0?p.rooms[k].frame:p.frame, z=fit.made.W/p.frame.w, n=150/z, side=(v,a,w)=>v-a<n*1.1?a:a+w-v<n*1.1?a+w-n:v-n/2; return {x:side(x,f.x,f.w),y:side(y,f.y,f.h),w:Math.min(n,f.w),h:Math.min(n,f.h),doors:[]}; }
grab($('fPic'),{ none(){}, pick(k){ return [k[1]==='l'?fit.c.x:fit.c.x+fit.c.w,k[0]==='t'?fit.c.y:fit.c.y+fit.c.h]; }, move(k,x,y){ const c=fit.c, m=Math.max(fit.iw,fit.ih)*.05, r=c.x+c.w, b=c.y+c.h; x=Math.max(0,Math.min(fit.iw,x)); y=Math.max(0,Math.min(fit.ih,y));
    if(k[1]==='l'){ c.x=Math.min(x,r-m); c.w=r-c.x; } else c.w=Math.max(m,x-c.x); if(k[0]==='t'){ c.y=Math.min(y,b-m); c.h=b-c.y; } else c.h=Math.max(m,y-c.y); drawFit(); }, end(){ if($('fW').value){ const {w,h}=fit.c, k=cm('fW')/w; fit.s=[k,fit.free?cm('fH')/h:k]; fitFill('fW'); } drawFit(); } });
for(const id of ['fW','fH','fP','fA']) $(id).oninput=()=>{ fitSize(id); if(!fit.hand&&!fit.see) drawFit(); }; $('fNo').onclick=()=>{ fit=null; edit(); };
$('fPhoto').onclick=()=>{ fit.see=!fit.see; fitText(); drawFit(); };
$('fBox').onclick=()=>{ fit.hand=!fit.hand; fit.see=false; aim(fit.mode); };
$('fGo').onclick=()=>{ const {w,h}=fitBox(), W=fit.s?Math.round(w*fit.s[0]):0, H=fit.s?Math.round(h*fit.s[1]):0; if(!num(W,150,MOST)||!num(H,150,MOST)){ fitHow(!fit.s?'가로, 세로, 넓이, 전용면적 가운데 아는 것 하나만 적어 주세요. 그래야 가구를 실제 크기로 놓을 수 있어요.':Math.max(W,H)>MOST?`한쪽이 ${MOST/100}m보다 길어요. 숫자를 확인해 주세요.`:'가로와 세로는 150cm보다 길어야 해요. 숫자를 확인해 주세요.'); $(W?'fH':'fW').focus(); return; }
  const {iw,ih,plan:p}=fit, c=fitBox(), whole=all(), rooms=whole&&many()?fit.names.filter(t=>t!=='욕실').length:0, was=snapE(), z=W/c.w, y=H/c.h, r=planRoom({plan:p,bath:fit.pick<0?fit.bath:null,things:fit.pick<0&&fit.mode==='one'?fit.things:[]},W,H); r.room.pic={x:-c.x*z,y:-c.y*y,w:iw*z,h:ih*y}; S.photo={src:fit.src}; S.pid=null; S.room=r.room; fit=null; const n=k=>S.room.opens.filter(o=>o.k===k).length, l=[rooms&&`방 ${rooms}개`,!r.nodoor&&`문 ${n('door')}개`,n('win')&&`창문 ${n('win')}개`,S.room.blocks.some(b=>b.k==='bath')&&'욕실',...S.room.fixed.map(label)].filter(Boolean);
  edit(p?`${whole?'사진대로':'내 방만 골라'} ${W}×${H}cm로 만들었어요${l.length?`(${l.join(', ')})`:''}. ${r.nodoor?'문은 못 찾아서 아무 데나 두었으니 끌어서 옮겨 주세요. ':''}틀린 곳은 누르고 끌어서 고치고, 콘센트는 '구조 더하기'에서 넣어 주세요.`:"네모난 방이 아니면 방 모양부터 맞춰 주세요. 위의 '사진 비춰 보기'를 켜면 사진을 보면서 문과 창문 자리를 맞출 수 있어요."); keep(was); $('eUndo').disabled=false; };
// 사진이 조금 비뚤어서 살짝 기운 벽은 반듯하게 펴고, 다시 W×H에 꽉 차게 맞춘다
function upright(l,W,H){ const o=l.map(p=>[...p]), n=o.length; for(let t=0;t<4;t++) for(let k=0;k<n;k++){ const a=o[k], b=o[(k+1)%n], dx=Math.abs(a[0]-b[0]), dy=Math.abs(a[1]-b[1]); if(dx<dy*.07) a[0]=b[0]=(a[0]+b[0])/2; else if(dy<dx*.07) a[1]=b[1]=(a[1]+b[1])/2; } const [[x,X],[y,Y]]=sizeOf(o); return o.map(p=>[(p[0]-x)/(X-x)*W,(p[1]-y)/(Y-y)*H]); }
// 20cm보다 짧은 턱은 규칙에 어긋나므로, 양옆 벽 가운데 짧은 쪽을 긴 쪽에 맞춰 없앤다
function smooth(l){ for(let t=0;t<40&&l.length>4;t++){ const E=edgesOf(l), n=l.length, k=E.reduce((m,e,i)=>e.len<E[m].len?i:m,0), p=E[(k+n-1)%n], q=E[(k+1)%n]; if(E[k].len>=20||Math.abs(p.u[0]*q.u[1]-p.u[1]*q.u[0])>.02) break; const o=l.map(v=>[...v]), [a,b,c,z]=[k,(k+1)%n,(k+2)%n,(k+n-1)%n], d=[l[b][0]-l[a][0],l[b][1]-l[a][1]]; if(q.len<p.len) for(const i of [b,c]) o[i]=[o[i][0]-d[0],o[i][1]-d[1]]; else for(const i of [z,a]) o[i]=[o[i][0]+d[0],o[i][1]+d[1]]; l=tidy(o);
    for(let i=0;i<l.length&&l.length>4;i++){ const [x,y,w]=[l[(i+l.length-1)%l.length],l[i],l[(i+1)%l.length]], f=[y[0]-x[0],y[1]-x[1]], g=[w[0]-y[0],w[1]-y[1]]; if(f[0]*g[1]===f[1]*g[0]&&f[0]*g[0]+f[1]*g[1]<0){ l=tidy(l.filter((_,j)=>j!==i)); i=-1; } } } return l; } // 뾰족하게 되돌아온 점은 뺀다
// 사진에서 읽은 것을 실제 크기의 방으로 바꾼다. 규칙에 어긋나는 것은 조금 줄여 보고 안 되면 뺀다
function planRoom({plan:p,bath,things},W,H){ const R={W,H,opens:[],blocks:[],fixed:[],outs:[]}, door=()=>{ const m=seat(R,{k:'door',len:90},[R.W/2,R.H])||seat(R,{k:'door',len:60},[R.W/2,R.H]); if(m) R.opens.push(m); }; if(!p){ door(); return {room:R}; }
  const f=p.frame, X=x=>(x-f.x)/f.w*W, Y=y=>(y-f.y)/f.h*H, box4=b=>({x:X(b.x),y:Y(b.y),w:b.w/f.w*W,h:b.h/f.h*H}), T=p.T/f.w*W; let l=smooth(tidy(upright(p.poly.map(q=>[X(q[0]),Y(q[1])]),W,H))); l=tidy(upright(l,W,H));
  if(!badShape(l)&&!(l.length===4&&edgesOf(l).every(e=>Math.abs(e.u[0]*e.u[1])<.001))) R.poly=l; const O=outline(R), out=(x,y)=>!inPoly(O,x,y);
  let b=null, tries=[]; if(bath){ const a=box4(bath), thick=(p.inner.length?Math.min(...p.inner.map(i=>Math.min(i.w,i.h)))/f.w*W:10), t=Math.max(5,Math.min(15,thick)), go=(x,y,dx,dy)=>{ for(let k=0;k<T*1.2+6;k++) if(out(x+dx*k,y+dy*k)) return k; return t; }, cx=a.x+a.w/2, cy=a.y+a.h/2, L=go(a.x+2,cy,-1,0)-2,r=go(a.x+a.w-2,cy,1,0)-2,u=go(cx,a.y+2,0,-1)-2,d=go(cx,a.y+a.h-2,0,1)-2, x=Math.max(0,Math.round(a.x-L)), y=Math.max(0,Math.round(a.y-u)); b={k:'bath',x,y,w:Math.min(W,Math.round(a.x+a.w+r))-x,h:Math.min(H,Math.round(a.y+a.h+d))-y,side:0,pos:0,len:70};
    const g=bath.doors.map(g=>g.v?{side:Math.abs(X(g.c)-b.x)<Math.abs(X(g.c)-b.x-b.w)?1:3,pos:Y(g.a)-b.y,len:Y(g.b)-Y(g.a)}:{side:Math.abs(Y(g.c)-b.y-b.h)<Math.abs(Y(g.c)-b.y)?0:2,pos:X(g.a)-b.x,len:X(g.b)-X(g.a)}).filter(g=>g.len>35&&g.len<140)[0], free=[[0,cx,b.y+b.h+8],[1,b.x-8,cy],[2,cx,b.y-8],[3,b.x+b.w+8,cy]].find(([,x,y])=>!out(x,y)); Object.assign(b,g||{side:free?.[0]??0,pos:((free?.[0]??0)%2?b.h:b.w)/2-35,len:70}); const z=b.side%2?b.h:b.w; b.len=Math.round(Math.max(50,Math.min(90,b.len,z))); b.pos=Math.round(Math.max(0,Math.min(z-b.len,b.pos)));
    // 벽 두께만큼 넓힌 칸이 방 밖이나 문에 걸리면, 걸리는 쪽만 원래 칸으로 줄여 본다
    const core=[Math.ceil(a.x),Math.ceil(a.y),Math.floor(a.x+a.w),Math.floor(a.y+a.h)], wide=[b.x,b.y,b.x+b.w,b.y+b.h], from=b.side%2?b.y+b.pos:b.x+b.pos, make=([x,y,X,Y])=>{ const n={...b,x,y,w:X-x,h:Y-y}, z=n.side%2?n.h:n.w; n.len=Math.min(n.len,z); n.pos=Math.max(0,Math.min(z-n.len,Math.round(from-(n.side%2?y:x)))); return n; }, ones=m=>(m&1)+(m>>1&1)+(m>>2&1)+(m>>3);
    tries=[...[...Array(16).keys()].sort((p,q)=>ones(p)-ones(q)||p-q).map(m=>make(wide.map((v,k)=>m>>k&1?core[k]:v))),...[4,8,14,20].map(c=>make([core[0]+c,core[1]+c,core[2]-c,core[3]-c]))]; b=tries.find(n=>!badRoom({...R,opens:[],blocks:[n]}))||null; }
  const spots=p.opens.map(o=>{ const a=p.poly[o.side], q=p.poly[(o.side+1)%p.poly.length], z=Math.hypot(q[0]-a[0],q[1]-a[1]), t=(o.pos+o.len/2)/z, dx=(q[0]-a[0])/z*o.len/f.w*W, dy=(q[1]-a[1])/z*o.len/f.h*H; return {k:o.is,len:Math.max(o.is==='door'?60:30,Math.round(Math.hypot(dx,dy)/5)*5),c:[X(a[0]+(q[0]-a[0])*t),Y(a[1]+(q[1]-a[1])*t)]}; }).sort((a,c)=>(a.k==='win')-(c.k==='win'));
  for(const o of spots){ if(b&&o.k==='win'&&o.c[0]>b.x-6&&o.c[0]<b.x+b.w+6&&o.c[1]>b.y-6&&o.c[1]<b.y+b.h+6) continue; const m=seat(R,{k:o.k,len:o.len},o.c); if(m&&Math.hypot(mid(R,m)[0]-o.c[0],mid(R,m)[1]-o.c[1])<40) R.opens.push(m); } const nodoor=!R.opens.some(o=>o.k==='door');
  const fits=b&&tries.find(n=>!badRoom({...R,blocks:[n]})); if(fits) R.blocks=[fits];
  if(nodoor) door(); // 욕실에 안 쓰인 안쪽 벽. 욕실 벽과 겹치고 남은 얇은 조각은 뺀다
  for(const i of p.inner.map(box4).sort((a,c)=>c.w*c.h-a.w*a.h)){ if(R.blocks.length>60) break; let a={x:Math.round(i.x),y:Math.round(i.y),w:Math.max(5,Math.round(i.w)),h:Math.max(5,Math.round(i.h))}; const t0=Math.min(a.w,a.h); for(const e of R.blocks) if(cross(a,e)) a=[{...a,w:e.x-a.x},{...a,x:e.x+e.w,w:a.x+a.w-e.x-e.w},{...a,h:e.y-a.y},{...a,y:e.y+e.h,h:a.y+a.h-e.y-e.h}].sort((p,q)=>Math.max(0,q.w)*Math.max(0,q.h)-Math.max(0,p.w)*Math.max(0,p.h))[0];
    const flat=a.w>a.h; for(let k=0;k<T*2.4&&!inside(R,a)&&Math.max(a.w,a.h)>30;k++){ const s=inside(R,{...a,[flat?'x':'y']:a[flat?'x':'y']+(flat?a.w:a.h)/2,[flat?'w':'h']:(flat?a.w:a.h)/2}); if(!s) flat?a.w--:a.h--; else { flat?(a.x++,a.w--):(a.y++,a.h--); } } if(Math.max(a.w,a.h)<30||Math.min(a.w,a.h)<Math.max(5,t0*.7)) continue; R.blocks.push({k:'wall',...a}); if(badRoom(R)) R.blocks.pop(); }
  for(const t of things||[]){ const d=ITEMS[t.t], a=t.std?null:box4(t), c=a?[a.x+a.w/2,a.y+a.h/2]:[X(t.x),Y(t.y)], five=v=>Math.max(30,Math.round(v/5)*5), it=a?against(R,t.t,c,[t.side],five(t.side%2?a.h:a.w),five(t.side%2?a.w:a.h),45):against(R,t.t,c,[0,1,2,3],d.w,d.h,130); if(it) R.fixed.push(it); }
  return {room:R,nodoor}; }
// 붙박이를 벽에 등을 대고 놓는다. 원하는 자리(c 가운데)가 막혔으면 가까운 빈자리를 찾고, 조금 넓으면 줄여 본다
function against(R,t,c,sides,w,h,far){ const solid=[...R.blocks,...R.fixed].map(rect), doors=R.opens.filter(o=>o.k==='door').map(o=>quad(R,o,5)), free=a=>inside(R,a)&&!solid.some(b=>cross(a,b))&&!doors.some(q=>hitQ(q,a)); let best=null;
  for(let cut=0;cut<=30&&!best;cut+=5) for(const r of sides){ const it={...fx(t,0,0,r,w-cut),h}, [p,q]=size(it), [bx,by]=[[0,-1],[1,0],[0,1],[-1,0]][r], x0=Math.round(c[0]-p/2), y0=Math.round(c[1]-q/2);
    for(let d=0;d<=far&&!(best&&d>=best.cost);d+=5) for(let a=-d;a<=d;a+=5) for(let b=-d;b<=d;b+=Math.abs(a)===d?5:2*d||5){ const m={x:x0+a,y:y0+b,w:p,h:q}; if(!free(m)) continue; let k=0; while(d+k<=far&&free({...m,x:m.x+bx*(k+1),y:m.y+by*(k+1)})) k++; const cost=d+k; if(cost>far||best&&cost>=best.cost) continue; best={cost,m:{...m,x:m.x+bx*k,y:m.y+by*k},it,r}; } }
  if(!best) return null; const {m,it,r}=best; for(const s of [1,-1]) for(let k=1;k<=6;k++){ const n={...m,[r%2?'y':'x']:m[r%2?'y':'x']+s*k}; if(!free(n)){ if(k>1) m[r%2?'y':'x']+=s*(k-1); return {...it,x:m.x,y:m.y}; } } return {...it,x:m.x,y:m.y}; }
for(const b of $('ePhoto').querySelectorAll('[data-m]')) b.onclick=()=>{ homeMode=b.dataset.m; $('eFile').click(); };
$('eNoPhoto').onclick=()=>{ keep(snapE()); S.room=clone(S.room); S.photo=S.pid=null; delete S.room.pic; seePhoto=false; drawEdit('사진을 뺐어요. 맞춰 둔 구조는 그대로예요.'); };
$('eDone').onclick=()=>{ const keep=[], lost=[]; for(const i of S.items){ const m=nearest(S.room,keep,i,-1,300); m?keep.push(m):lost.push(label(i)); } S.items=keep; play(lost.length?`바뀐 방에 들어가지 않아서 뺐어요: ${lost.join(', ')}`:keep.length?'바뀐 구조에 맞춰 가구를 옮겨 뒀어요.':'내 가구의 치수를 재서 추가하거나, 가구 목록에서 골라 보세요.'); };

/* 가구 놓기 */
const cash=()=>mine()?0:R().budget+S.bonus, judge=()=>evaluate(R(),S.items,S.needs,cash());
const tabs=()=>[...(mine()?['내 가구']:[]),...CATS,...(BOOTH?[]:['예쁜 가구']),'바닥·벽'];
function play(msg){ sel=-1; if(whose!==S) wipe(S); showFlow=showWire=false; if(!tabs().includes(tab)||page==='edit') tab=tabs()[0]; show('play'); render(msg); }
let temp=null, hold=null, showWire=false;
// 잡은 모서리의 위치와, 벽에서 먼 쪽 모서리
const spot=(i,h)=>{ const a=rect(i); return [h.right?a.x+a.w:a.x,h.low?a.y+a.h:a.y]; }, corner=i=>{ const a=rect(i), r=R(); return {right:r.W-a.x-a.w>=a.x,low:r.H-a.y-a.h>=a.y}; };
const MOUSE=matchMedia('(pointer:fine)');
function paint(cells){ const r=temp?.room||R(), items=temp?.to?S.items.map((i,k)=>k===sel?temp.to:i):S.items, it=items[sel]||(mine()&&part(r,sel)), kind=sel[0], art=db.view[M]==='art', still=!temp||hold;
  const cords=items.filter(i=>def(i).pw&&showWire&&!hold).map(i=>cord(r,i)).filter(Boolean);
  draw($('plan'),r,{...S,items},{mode:db.view[M],live:1,parts:mine(),sel,cells,cords,ghost:temp&&!temp.ok,pull:it&&still&&kind!=='o'&&kind!=='p'?{box:rect(it),one:(c=>c.right+2*c.low)(corner(it)),only:hold?.k,mouse:MOUSE.matches}:null,ends:it&&still&&kind==='o'?it:null,size:it&&kind!=='p'&&(hold||art&&!temp&&!showWire)?it:null}); }
/* 꾸미는 중에 구조(문, 창문, 욕실, 붙박이, 콘센트)를 바로 고친다. 이때 sel은 'o1' 같은 글자다 */
const held=()=>mine()&&part(S.room,sel)||null, swap=(q,k=sel)=>{ const r=clone(S.room); if(q.k==='bath') q={...q,pos:Math.max(0,Math.min(q.pos,(q.side%2?q.h:q.w)-q.len))}; bag(r,k[0])[+k.slice(1)]=q; return r; };
// 놓아 둔 가구와 새로 겹치면 안 된다. 원래부터 걸려 있던 가구는 따지지 않는다
const clash=r=>badRoom(r)||(S.items.some(i=>!canPlace(r,[],i)&&canPlace(S.room,[],i))?'놓아 둔 가구와 겹쳐요.':'');
// 창문을 같은 벽에서 밀면 달아 둔 커튼도 따라간다
function putPart(r,msg){ const p=held(), q=part(r,sel), d=p&&q&&p.k==='win'&&p.side===q.side&&p.len===q.len?q.pos-p.pos:0, was=S.room; mark(); r.outs=pin(r,r.outs); S.room=r;
  if(d){ const {u}=walls(r)[q.side]; S.items=S.items.map((i,k)=>{ if(!def(i).curtain||!hitQ(quad(was,p,8),rect(i))) return i; const to={...i,x:Math.round(i.x+u[0]*d),y:Math.round(i.y+u[1]*d)}; return canPlace(r,S.items,to,k)?to:i; }); } render(msg); }
function tryPart(q,msg,k=sel){ const r=swap(q,k), bad=clash(r); if(!bad){ sel=k; putPart(r,msg); } return bad; }
const partSize=(k,p)=>`${called(S.room,k)} 크기를 ${k[0]==='o'?p.len:`${p.w}×${p.h}`}cm로 바꿨어요.`;
// 문이나 창문의 한쪽 끝을 끌면 그쪽만 늘거나 준다
function stretchOpen(x,y){ const p=held(), w=walls(S.room)[p.side], t=Math.round(((x-w.a[0])*w.u[0]+(y-w.a[1])*w.u[1])/5)*5, least=p.k==='door'?60:20, end=p.pos+p.len, q=hold.k?{...p,len:Math.max(least,Math.min(Math.floor(w.len),t)-p.pos)}:(s=>({...p,pos:s,len:end-s}))(Math.max(0,Math.min(end-least,t))), room=swap(q); temp={q,room,ok:!clash(room)}; paint(); }
// 점이나 테두리를 끌면 크기가 바뀐다. 5cm씩 커지고 벽이나 옆 가구에 닿으면 멈춘다
function stretch(x,y){ if(hold.open) return stretchOpen(x,y); const h0=held(), i=h0||S.items[sel], a=rect(i), rich=mine()?0:cost(i)+judge().left; let stop='';
  const un=!h0&&!!def(i).under, obs=[...[...R().blocks,...R().fixed].filter(o=>o!==h0),...S.items.filter((o,n)=>h0||n!==sel&&!!def(o).under===un)].map(rect), by=obs.filter(o=>cross({x:Math.min(a.x,x)-8,y:Math.min(a.y,y)-8,w:Math.max(a.x+a.w,x)-Math.min(a.x,x)+16,h:Math.max(a.y+a.h,y)-Math.min(a.y,y)+16},o));
  const want=(v,k,p,q,far,lo,hi)=>{ const c=[...flats(k,lo,hi),...by.flatMap(o=>[o[p],o[p]+o[q]])].filter(e=>Math.abs(e-v)<=6).sort((m,n)=>Math.abs(m-v)-Math.abs(n-v))[0], len=far?(c??v)-a[p]:a[p]+a[q]-(c??v); return Math.max(5,Math.min(1000,c==null?Math.round(len/5)*5:Math.round(len))); };
  const make=(w,h)=>{ const [p,q]=i.r%2?[h,w]:[w,h]; return {...i,w:p,h:q,x:hold.right?a.x:a.x+a.w-w,y:hold.low?a.y:a.y+a.h-h}; }, run=(cur,to,f)=>{ while(cur!==to){ const n=cur<to?Math.min(to,cur+5):Math.max(to,cur-5); if(h0){ const bad=clash(swap(f(n))); if(bad){ stop=n>cur?'벽이나 옆 가구에 닿아서 여기까지만 커져요.':bad; break; } } else if(n>cur){ if(!canPlace(R(),S.items,f(n),sel)){ stop='벽이나 옆 가구에 닿아서 여기까지만 커져요.'; break; } if(!mine()&&cost(f(n))>rich){ stop='남은 돈으로는 여기까지만 키울 수 있어요.'; break; } } cur=n; } return cur; };
  const w=hold.axis==='y'?a.w:run(a.w,want(x,0,'x','w',hold.right,a.y,a.y+a.h),n=>make(n,a.h)), h=hold.axis==='x'?a.h:run(a.h,want(y,1,'y','h',hold.low,a.x,a.x+a.w),n=>make(w,n)); const to=make(w,h); temp=h0?{q:to,room:swap(to),ok:true,stop}:{to,ok:true,stop}; paint(); }
const pic=i=>db.view[M]==='plan'?symbol(i.t,i.w,i.h,'#fff'):`<g transform="scale(3)">${art(i.t,COLORS[i.c],i.w,i.h)}</g>`;
const thumb=i=>`<svg viewBox="-3 -3 ${i.w+6} ${i.h+6}" aria-hidden="true">${pic(i)}</svg>`;
const swatch=(list,cur,key,f)=>`<div class="dots">${list.map((v,k)=>{ const [c,n]=f(v,k); return `<button data-${key}="${k}" aria-pressed="${k===cur}" aria-label="${n}"><i style="background:${c}"></i></button>`; }).join('')}</div>`;
function render(msg){ const e=judge(), it=S.items[sel], p=held(), v=db.view[M];
  paint(showFlow?e.walk:null); $('roomName').textContent=mine()?S.name:R().name; $('money').textContent=mine()?`빈 바닥 ${e.free}%`:`남은 돈 ${e.left}만 원`; if(msg) $('say').textContent=msg;
  for(const b of $('views').children) b.setAttribute('aria-pressed',b.dataset.v===v);
  $('needs').innerHTML=S.needs.map(k=>`<li class="${e.meet[k]===1?'ok':''}">${NEEDS[k][0]} ${e.meet[k]===1?'완료':'필요'}</li>`).join('')+e.blocked.map(n=>`<li class="no">${esc(n)} 막힘</li>`).join('');
  $('tabs').innerHTML=tabs().map(c=>`<button data-c="${c}" aria-pressed="${c===tab}">${c}</button>`).join('');
  $('shop').className=tab==='바닥·벽'?'':'strip';
  $('shop').innerHTML= tab==='바닥·벽' ? '<h3>바닥</h3>'+swatch(FLOORS,S.floor,'floor',f=>[f[0],f[2]])+'<h3>벽</h3>'+swatch(WALLS,S.wall,'wall',f=>f)+(v==='plan'?'<p>색은 일러스트로 볼 때 나타나요.</p>':'')
    : tab==='예쁜 가구' ? '<button class="new" data-mart="1">가구점 가기</button>'+[...GOODS].sort((a,b)=>db.purse.got.includes(b[0])-db.purse.got.includes(a[0])).map(([t,d])=>{ const own=db.purse.got.includes(t); return `<button ${own?`data-t="${t}"`:'data-mart="1" class="lock"'}>${thumb({t,...d})}${d.n}<span>${own?`${d.w}×${d.h}cm`:WON(d.won)}</span></button>`; }).join('')
    : tab==='내 가구' ? '<button class="new" data-new="1">내 가구 추가하기</button>'+db.own.map((i,k)=>`<div class="own"><button data-own="${k}">${thumb(i)}${esc(i.n)}<span>${i.w}×${i.h}cm</span></button><button data-fix="${k}" aria-label="${esc(i.n)} 고치기">고치기</button></div>`).join('')+(db.own.length?'':'<p>지금 쓰는 가구나 사려는 가구의 가로, 깊이를 재서 넣어 보세요.</p>')
    : Object.entries(ITEMS).filter(([,d])=>d.cat===tab).map(([t,d])=>`<button data-t="${t}" ${!mine()&&d.p>e.left?'disabled':''}>${thumb({t,...d})}${d.n}<span>${d.w}×${d.h}cm</span>${mine()?'':`<span>${d.p}만 원</span>`}</button>`).join('');
  $('rot').disabled=!it&&!(p&&(sel[0]==='f'||p.k==='bath')); $('resize').disabled=!it&&!(p&&sel[0]!=='p'); $('del').disabled=!it&&!(p&&!lastDoor(S.room,sel)); $('undo').disabled=!past.length; $('redo').disabled=!ahead.length; $('tools').classList.toggle('on',!!(it||p)); $('done').disabled=!S.items.length; $('flow').setAttribute('aria-pressed',showFlow); $('wire').setAttribute('aria-pressed',showWire);
  $('dye').hidden=v==='plan'; $('dye').innerHTML=it&&v==='art'?COLORS.map((c,k)=>`<button data-k="${k}" aria-pressed="${k===it.c}" aria-label="${COLOR_NAMES[k]}"><i style="background:${c}"></i></button>`).join(''):'';
  $('quiz').hidden=mine(); $('struct').hidden=!mine(); $('done').textContent=mine()?'배치표':'완성';
  $('note').textContent=mine()?'목록에 있는 가구는 흔한 크기예요. 놓은 뒤 테두리나 하얀 점을 끌거나 크기 바꾸기에 숫자를 적어서 실제 치수에 맞출 수 있어요. 문, 창문, 냉장고, 싱크대도 같은 방법으로 고쳐요. '+(me?'이 방은 계정에도 저장돼요.':'이 방은 이 브라우저에만 저장돼요.'):'가격은 게임용 예시예요. 가구 크기를 바꾸면 값도 같이 바뀌어요.';
  if(!mine()){ const n=3-S.asked.length; $('quiz').disabled=!n; $('quiz').textContent=n?`퀴즈로 5만 원 받기 (${n}번)`:'광고로 더 받기는 앱에서 열려요'; } save(); }
const snapP=()=>JSON.stringify([S.items,S.room,S.floor,S.wall]), mark=()=>keep(snapP()), put=(m,msg)=>{ mark(); S.items[sel]=m; render(msg); };
function add(spec){ const r=R(), d=ITEMS[spec.t], name=spec.n||d.n; if(!mine()&&d.p>judge().left) return; const go=i=>{ mark(); S.items.push(i); sel=S.items.length-1; render(`${name} 도착! 끌어서 옮기고, 테두리나 하얀 점을 끌어서 크기를 맞춰 보세요.`); if($('plan').getBoundingClientRect().top<0) $('plan').scrollIntoView({block:'start'}); };
  if(spec.t==='chair') for(const k of S.items) if(def(k).desk&&k.t!=='bunk'){ const a=rect(k), t=(k.r+2)%4, i={...spec,r:t}, [w,h]=size(i); i.x=k.r===1?a.x-w:k.r===3?a.x+a.w:Math.round(a.x+(a.w-w)/2); i.y=k.r===0?a.y+a.h:k.r===2?a.y-h:Math.round(a.y+(a.h-h)/2); if(canPlace(r,S.items,i,-1)) return go(i); }
  if(d.curtain) return hangCurtain(spec,go,name);
  for(const clear of d.under?[1,0]:[0]) for(const q of spec.t==='chair'?[2]:[0,1]) for(let y=0;y<r.H;y+=10) for(let x=0;x<r.W;x+=10){ const i={...spec,x,y,r:q}; if(canPlace(r,S.items,i,-1)&&!(clear&&S.items.some(o=>hit(o,i)))) return go(i); }
  render(`${josa(name,'이','가')} 들어갈 자리가 없어요. 다른 가구를 옮기거나 빼 보세요.`); }
// 커튼은 창문 앞에 창문보다 조금 넓게 단다. 창가에 붙은 가구는 커튼 두께만큼 띄운다
function hangCurtain(spec,go,name){ const r=R(), wins=r.opens.filter(o=>o.k==='win'), bare=wins.filter(o=>!S.items.some(i=>def(i).curtain&&hitQ(quad(r,o,8),rect(i)))); if(!wins.length) return render('창문이 없어서 커튼을 달 곳이 없어요.'); if(!bare.length) return render('창문마다 커튼이 달려 있어요.'); let slant=0;
  for(const o of bare){ const w=walls(r)[o.side], n=w.n; if(Math.abs(n[0]*n[1])>.001){ slant++; continue; }
    for(const len of spec.n?[spec.w]:[o.len+20,o.len]){ const lo=Math.max(0,Math.min(w.len-len,o.pos+(o.len-len)/2)), hi=Math.min(w.len,lo+len), p=along(w,lo), q=along(w,hi,spec.h), i={...spec,w:Math.round(hi-lo),r:n[1]>0?0:n[1]<0?2:n[0]>0?3:1,x:Math.round(Math.min(p[0],q[0])),y:Math.round(Math.min(p[1],q[1]))}, l=giveWay(r,i,n);
      if(l){ const moved=l.some((m,k)=>m.x!==S.items[k].x||m.y!==S.items[k].y); mark(); S.items=[...l,i]; sel=S.items.length-1; return render(moved?`${name} 도착! 창가 가구를 커튼 두께 ${spec.h}cm만큼 띄웠어요.`:`${name} 도착! 창문에 맞춰 달았어요.`); } } }
  render(slant===bare.length?'비스듬한 벽의 창문에는 아직 커튼을 달 수 없어요.':`창문 앞에 커튼 자리 ${spec.h}cm가 필요해요. 창가의 가구를 조금 띄워 주세요.`); }
function giveWay(r,i,n){ const l=S.items.map(o=>({...o})), push=[i]; for(let k=0;k<push.length&&k<30;k++) l.forEach((o,m)=>{ const a=rect(o), b=rect(push[k]); if(o===push[k]||def(o).under||!cross(a,b)) return; o.x+=n[0]>0?b.x+b.w-a.x:n[0]<0?b.x-a.x-a.w:0; o.y+=n[1]>0?b.y+b.h-a.y:n[1]<0?b.y-a.y-a.h:0; push.push(o); }); return canPlace(r,l,i,-1)&&l.every((o,k)=>canPlace(r,l,o,k))?l:null; }
const fresh=t=>({t,c:ITEMS[t].c,w:ITEMS[t].w,h:ITEMS[t].h});
function rotate(){ const p=held(); if(p?.k==='bath'){ const side=(p.side+1)%4, bad=tryPart({...p,side,pos:Math.max(0,Math.round(((side%2?p.h:p.w)-p.len)/2))},'욕실 문 방향을 바꿨어요.'); return bad&&render(bad); }
  if(p&&sel[0]==='f'){ const [w,h]=size(p), m=nearest({...S.room,fixed:S.room.fixed.filter(o=>o!==p)},S.items,{...p,r:(p.r+1)%4,x:Math.round((p.x+(w-h)/2)/5)*5,y:Math.round((p.y+(h-w)/2)/5)*5},-1); if(!m||tryPart(m,`${josa(label(p),'을','를')} 돌렸어요.`)) render('돌릴 공간이 없어요. 넓은 곳으로 옮긴 뒤 돌려 보세요.'); return; }
  const i=S.items[sel]; if(!i) return; const [w,h]=size(i), m=nearest(R(),S.items,{...i,r:(i.r+1)%4,x:Math.round((i.x+(w-h)/2)/5)*5,y:Math.round((i.y+(h-w)/2)/5)*5},sel);
  m?put(m,def(i).any?'':'빨간 화살표가 가구의 앞쪽이에요. 앞을 비워 주세요.'):render('돌릴 공간이 없어요. 넓은 곳으로 옮긴 뒤 돌려 보세요.'); }
function remove(){ if(held()){ if(lastDoor(S.room,sel)) return render('방에 문은 하나 있어야 해요.'); const n=called(S.room,sel), r=clone(S.room); bag(r,sel[0]).splice(+sel.slice(1),1); mark(); r.outs=pin(r,r.outs); S.room=r; sel=-1; return render(`${josa(n,'을','를')} 뺐어요.`); }
  if(!S.items[sel]) return; mark(); const [i]=S.items.splice(sel,1); sel=-1; render(mine()||def(i).won?`${josa(label(i),'을','를')} 뺐어요.`:`${label(i)} 반품 완료. ${cost(i)}만 원을 돌려받았어요.`); }
grab($('plan'),{ none(x,y){ const f=R().fixed.find(i=>{ const a=rect(i); return x>a.x&&x<a.x+a.w&&y>a.y&&y<a.y+a.h; }); if(f||sel>=0){ sel=-1; render(f&&`${josa(label(f),'은','는')} 집에 딸린 거예요. 이 집에서는 그대로 써야 해요.`); } }, pick(k){ if(k[0]==='h'){ const n=+k[1], p=held(); if(p&&sel[0]==='o'){ hold={k:n&1,open:1}; return at(S.room,p,p.pos+(n&1?p.len:0)); } hold=n<4?{k:n,right:!!(n&1),low:!!(n&2)}:{k:n,right:n===5,low:n===7,axis:n<6?'x':'y'}; return spot(p||S.items[sel],hold); } sel=keyOf(k); render(); const p=held(); return p&&sel[0]==='o'?mid(S.room,p):[(p||S.items[sel]).x,(p||S.items[sel]).y]; },
  move(k,x,y){ if(hold) return stretch(x,y); if(held()){ const room=clone(S.room); slide(room,sel,x,y,S.items.map(rect)); temp={q:part(room,sel),room,ok:!clash(room)}; return paint(); } const i=S.items[sel], un=!!def(i).under, a=rect(i), obs=[...R().blocks,...R().fixed,...S.items.filter((o,n)=>n!==sel&&!!def(o).under===un)].map(rect), [X,Y]=snap(a,x,y,obs,mine()?5:10), to={...i,x:X,y:Y}; temp={to,ok:canPlace(R(),S.items,to,sel)}; paint(); },
  end(k,moved,e){ const t=temp,i=S.items[sel],big=hold; temp=hold=null;
    if(big&&!moved){ const g=document.elementsFromPoint(e.clientX,e.clientY).map(n=>n.closest('#plan .it')).find(g=>g&&g.dataset.k[0]!=='h'); if(g) sel=keyOf(g.dataset.k); return render(); } // 점 밑에 있는 가구를 누른 것
    const p=held(); if(p){ if(!moved||!t||JSON.stringify(t.q)===JSON.stringify(p)) return render(t?.stop||undefined); const bad=tryPart(t.q,big?partSize(sel,t.q)+(t.stop?' '+t.stop:''):`${josa(called(S.room,sel),'을','를')} 옮겼어요.`); return bad&&render(`${bad} 원래대로 되돌렸어요.`); }
    if(big) return t&&(t.to.w!==i.w||t.to.h!==i.h)?put(t.to,sized(t.to,i)+(t.stop&&' '+t.stop)):render(t?.stop||undefined); if(!moved||!t||(t.to.x===i.x&&t.to.y===i.y)) return render(); t.ok?put(t.to):render('다른 가구나 벽과 겹쳐서 원래 자리로 돌아왔어요.'); } });
const keyOf=k=>isNaN(+k)?k:+k, sized=(to,i)=>`${label(to)} 크기를 ${to.w}×${to.h}cm로 바꿨어요.`+(!mine()&&cost(to)!==cost(i)?` 값은 ${cost(to)}만 원이 됐어요.`:'');
$('plan').onkeydown=e=>{ const g=mine()?5:10, m={ArrowLeft:[-g,0],ArrowRight:[g,0],ArrowUp:[0,-g],ArrowDown:[0,g]}[e.key], i=S.items[sel], all=[...S.items.keys(),...(mine()?partKeys(S.room):[])];
  if(m&&held()){ e.preventDefault(); const r=clone(S.room); nudge(r,sel,m); const bad=tryPart(part(r,sel)); if(bad) render(bad); }
  else if(m&&i){ e.preventDefault(); const to={...i,x:i.x+m[0],y:i.y+m[1]}; canPlace(R(),S.items,to,sel)?put(to):render('그쪽은 막혀 있어요.'); }
  else if(e.key==='Enter'&&all.length){ sel=all[(all.indexOf(sel)+1)%all.length]; render(); } else if(e.code==='KeyR'&&!e.ctrlKey&&!e.metaKey) rotate(); else if(e.key==='Delete'||e.key==='Backspace'){ e.preventDefault(); remove(); } };
on('views',({v})=>{ db.view[M]=v; render(v==='plan'?'가구를 고르면 벽과 옆 가구까지의 거리(cm)가 나와요.':'색을 바꾸고 소품을 더해 꾸며 보세요.'); });
on('shop',d=>{ if(d.mart) mart(); else if(d.t) add(fresh(d.t)); else if(d.new) maker('new'); else if(d.own) add({...db.own[d.own]}); else if(d.fix) maker('own',+d.fix); else if(d.floor){ if(S.floor!==+d.floor) mark(); S.floor=+d.floor; render(); } else if(d.wall){ if(S.wall!==+d.wall) mark(); S.wall=+d.wall; render(); } });
on('tabs',d=>{ tab=d.c; render(); $('shop').scrollLeft=0; $('tabs').querySelector('[aria-pressed=true]').focus(); }); on('dye',d=>put({...S.items[sel],c:+d.k}));
$('rot').onclick=rotate; $('del').onclick=remove; $('resize').onclick=()=>maker(held()?'part':'item',sel);
const replay=(from,to,msg)=>{ const v=turnTo(from,to,snapP); if(!v) return; [S.items,S.room,S.floor,S.wall]=JSON.parse(v); sel=-1; render(msg); }; $('undo').onclick=()=>replay(past,ahead,'한 단계 되돌렸어요.'); $('redo').onclick=()=>replay(ahead,past,'되돌린 것을 다시 했어요.');
// 컴퓨터에서는 Ctrl+Z, Ctrl+Shift+Z(또는 Ctrl+Y)로도 된다
addEventListener('keydown',e=>{ if(!(e.ctrlKey||e.metaKey)||e.altKey||!['KeyZ','KeyY'].includes(e.code)||!calm()||document.activeElement?.matches('input,select')) return; const again=e.code==='KeyY'||e.shiftKey, b=$({play:again?'redo':'undo',edit:again?'eRedo':'eUndo'}[page]); if(b){ e.preventDefault(); b.click(); } });
$('flow').onclick=()=>{ showFlow=!showFlow; render(showFlow?'파란 곳은 현관에서 60cm 폭으로 걸어갈 수 있는 바닥이에요.':'가구를 끌어서 옮겨 보세요.'); };
$('wire').onclick=()=>{ showWire=!showWire; const pw=S.items.some(i=>def(i).pw); render(!showWire?'가구를 끌어서 옮겨 보세요.':!R().outs?.length?'콘센트가 아직 없어요. 구조 바꾸기에서 콘센트 자리를 넣어 주세요.':!pw?'책상, TV장, 조명처럼 전기를 쓰는 가구를 놓으면 콘센트까지 전선 길이가 나와요.':`콘센트까지 벽을 돌아가는 전선 길이예요. ${CORD}cm가 넘으면 빨간 점선으로 나와요.`); };

/* 내 가구 만들기, 크기 바꾸기 */
let job=null; const KINDS=Object.entries(ITEMS).filter(([,d])=>!d.fix).sort((a,b)=>(b[0]==='box')-(a[0]==='box')), HELP=$('mMsg').textContent;
function maker(kind,k){ job={kind,k}; const p=kind==='part'?part(S.room,k):null; for(const id of ['mName','mKind','mZ']) $(id).parentElement.hidden=!mine()||!!p; $('mH').parentElement.hidden=!!p&&k[0]==='o'; $('mPic').style.display=p&&!p.t?'none':'';
  if(p){ $('mHead').textContent=`${called(S.room,k)} 크기 바꾸기`; $('mOk').textContent='저장하기'; $('mDel').hidden=true; $('mW').value=Math.round(k[0]==='o'?p.len:p.w); $('mH').value=k[0]==='o'?'':Math.round(p.h); hint(); return $('maker').showModal(); }
  const src=kind==='new'?{...fresh('desk'),n:'',z:ITEMS.desk.z}:kind==='own'?db.own[k]:S.items[k];
  $('mKind').innerHTML=KINDS.filter(([t,d])=>!d.won||t===src.t||db.purse.got.includes(t)).map(([t,d])=>`<option value="${t}">${d.n}</option>`).join('');
  $('mHead').textContent={new:'내 가구 추가',own:'내 가구 고치기',item:'크기 바꾸기'}[kind]; $('mOk').textContent=kind==='new'?'방에 놓기':'저장하기'; $('mDel').hidden=kind!=='own';
  $('mName').value=src.n||(kind==='item'?def(src).n:''); $('mKind').value=src.t; $('mW').value=src.w; $('mH').value=src.h; $('mZ').value=src.z||def(src).z; hint(); $('maker').showModal(); }
function hint(bad){ const p=job.kind==='part'?part(S.room,job.k):null; $('mMsg').textContent=bad||(p&&!p.t?(job.k[0]==='o'?'벽을 따라 잰 실제 길이를 적어 주세요.':'가로는 그림에서 좌우, 깊이는 위아래 길이예요.'):mine()?HELP:'크기를 바꾸면 가구값도 같이 바뀌어요.'); $('mMsg').className=bad?'no':''; const w=val('mW'),h=val('mH'); if(!num(w,5,1000)||!num(h,5,1000)||p&&!p.t){ $('mPic').innerHTML=''; return; } const z=Math.max(w,h*2)/9;
  $('mPic').setAttribute('viewBox',`${-z*4} ${-z*2.2} ${w+z*8} ${h+z*4.4}`); $('mPic').innerHTML=symbol(p?p.t:$('mKind').value,w,h,'#fff')+ruler(0,-z,w,-z,w,z)+ruler(-z*1.6,0,-z*1.6,h,h,z)+`<text x="${w/2}" y="${h+z*1.4}" font-size="${z}" ${HALO}>앞쪽</text>`; }
$('mKind').onchange=()=>{ if(job.kind==='new'){ const d=ITEMS[$('mKind').value]; $('mW').value=d.w; $('mH').value=d.h; $('mZ').value=d.z; } hint(); }; for(const id of ['mW','mH','mZ']) $(id).oninput=()=>hint();
$('mNo').onclick=()=>$('maker').close();
$('mDel').onclick=()=>{ const [o]=db.own.splice(job.k,1); $('maker').close(); render(`${josa(o.n,'을','를')} 목록에서 지웠어요. 방에 놓은 것은 그대로 있어요.`); };
// 구조의 크기를 숫자로 바꾼다. 커질 때는 네 모서리 가운데 되는 쪽을 붙박아 둔다
function sizePart(){ const k=job.k, p=part(S.room,k), open=k[0]==='o', w=val('mW'), h=open?w:val('mH'); if(!num(w,5,1000)||!num(h,5,1000)) return hint('크기는 5cm에서 1000cm 사이로 넣어 주세요.');
  let l=[]; if(open){ const len=Math.floor(walls(S.room)[p.side].len); l=[p.pos,p.pos+p.len-w,Math.round(p.pos+(p.len-w)/2)].map(v=>({...p,len:w,pos:Math.max(0,Math.min(len-w,v))})); } else { const a=rect(p), b=rect({...p,w,h}); l=[a.y,a.y+a.h-b.h].flatMap(y=>[a.x,a.x+a.w-b.w].map(x=>({...p,w,h,x,y}))); }
  let bad=''; for(const q of l){ const b=tryPart(q,partSize(k,q),k); if(!b) return $('maker').close(); bad||=b; } hint(bad); }
$('mForm').onsubmit=e=>{ e.preventDefault(); if(job.kind==='part') return sizePart(); const t=$('mKind').value, w=val('mW'),h=val('mH'),z=val('mZ'), n=$('mName').value.trim()||ITEMS[t].n;
  if(!num(w,5,1000)||!num(h,5,1000)) return hint('가로와 깊이는 5cm에서 1000cm 사이로 넣어 주세요.'); if(!num(z,1,300)) return hint('높이는 1cm에서 300cm 사이로 넣어 주세요.');
  const spec=mine()?{t,n,w,h,z}:{w,h}, old=job.kind==='item'?S.items[job.k]:null;
  if(old&&!mine()){ const to={...old,w,h}; if(cost(to)-cost(old)>judge().left) return hint(`이 크기는 ${cost(to)}만 원이라 남은 돈이 모자라요.`); }
  if(old){ const m=nearest(R(),S.items,{...old,...spec},job.k); if(!m) return hint('이 크기로는 지금 자리 근처에 들어가지 않아요. 가구를 옮긴 뒤 다시 바꿔 주세요.'); $('maker').close(); sel=job.k; return put(m,sized(m,old)); }
  if(job.kind==='own'){ Object.assign(db.own[job.k],spec); $('maker').close(); return render(`${josa(n,'을','를')} 고쳤어요. 새로 놓는 것부터 적용돼요.`); }
  const own={...spec,c:ITEMS[t].c,x:0,y:0,r:0}; db.own.push(own); $('maker').close(); add({...own}); };

/* 퀴즈. seen은 이미 푼 문제, win은 맞혔을 때 받을 것을 주고 설명을 돌려준다 */
let after=()=>{};
function ask(seen,win,done){ if(seen.length>=QUIZ.length) seen.length=0; const rest=QUIZ.map((_,k)=>k).filter(k=>!seen.includes(k)), k=rest[Math.random()*rest.length|0],[q,o,why]=QUIZ[k]; seen.push(k); after=done; save();
  const mix=o.map((t,n)=>[Math.random(),t,n]).sort((a,b)=>a[0]-b[0]); $('q').textContent=q; $('why').textContent=''; $('shut').hidden=true; $('opts').innerHTML=mix.map(([,t,n])=>`<button data-n="${n}">${t}</button>`).join('');
  $('opts').onclick=e=>{ const b=e.target.closest('button'); if(!b||b.disabled) return; const ok=b.dataset.n==='0'; for(const x of $('opts').children){ x.disabled=true; if(x.dataset.n==='0') x.className='right'; } if(!ok) b.className='wrong';
    $('why').textContent=(ok?`정답! ${win()} `:'아쉬워요. ')+why; $('shut').hidden=false; $('shut').focus(); done(ok); }; $('ask').showModal(); }
$('quiz').onclick=()=>{ if(S.asked.length<3) ask(S.asked,()=>{ S.bonus+=5; return '5만 원을 받았어요.'; },ok=>render(ok==null?'':ok?'예산이 5만 원 늘었어요.':'다음 문제에 다시 도전해 보세요.')); };
$('ask').addEventListener('close',()=>after()); $('shut').onclick=()=>$('ask').close();

/* 가구점과 나의 예산. 광고와 결제는 앱을 만들 때 붙인다 */
function mart(msg){ const p=db.purse; $('martWon').textContent=`내 예산 ${WON(p.won)}`; $('martBack').hidden=!S; $('martSay').textContent=typeof msg==='string'?msg:'디자인이 특별한 가구예요. 한 번 사면 어느 방에나 놓을 수 있어요.';
  $('goods').innerHTML=GOODS.map(([k,d])=>{ const own=p.got.includes(k), w=d.w,h=d.h; return `<div class="good"><svg viewBox="${-w*.2-6} ${-h*.2-6} ${w*1.4+12} ${h*1.4+12}" aria-hidden="true"><g transform="scale(3)">${art(k,COLORS[d.c],w,h)}</g></svg><b>${d.n}</b><span>${w}×${h}cm</span><button data-buy="${k}" ${own?'disabled':''}>${own?'샀어요':WON(d.won)}</button></div>`; }).join(''); if(page!=='mart') show('mart'); }
on('goods',({buy})=>{ const d=ITEMS[buy], p=db.purse; if(!d) return; if(d.won>p.won) return sure('예산이 모자라요',`${josa(d.n,'은','는')} ${WON(d.won)}이에요. ${WON(d.won-p.won)}을 더 모으면 살 수 있어요.`,'예산 모으기',()=>purse(),'닫기');
  sure(`${josa(d.n,'을','를')} 살까요?`,`${WON(d.won)}을 쓰고 ${WON(p.won-d.won)}이 남아요. 한 번 사면 여러 방에 놓을 수 있어요.`,'사기',()=>{ if(p.won<d.won||p.got.includes(buy)) return; p.won-=d.won; p.got.push(buy); save(); mart(`${josa(d.n,'을','를')} 샀어요! 방 꾸미기의 '예쁜 가구'에서 놓아 보세요.`); }); });
function purse(msg){ const p=db.purse, t=today(); if(p.qday!==t){ p.qday=t; p.q=0; } if(page!=='purse') came=page; $('won').textContent=WON(p.won); $('wonSay').textContent=typeof msg==='string'?msg:'';
  const left=DAILY-p.q, row=(k,name,text,go,off)=>`<li><div><b>${name}</b><span>${text}</span></div><button data-earn="${k}" class="main" ${off?'disabled':''}>${go}</button></li>`;
  $('earn').innerHTML=row('day','출석 체크',`하루에 한 번 ${WON(DAY)}`,p.day===t?'오늘 받았어요':`${WON(DAY)} 받기`,p.day===t)+row('quiz','퀴즈',`맞히면 ${WON(RIGHT)}, 하루 ${DAILY}번`,left?`퀴즈 풀기 (${left}번)`:'오늘은 다 풀었어요',!left)+row('ad','광고 보기',`볼 때마다 ${WON(AD)}, 하루 ${DAILY}번`,'앱에서 열려요',true); save(); if(page!=='purse') show('purse'); }
const attend=()=>{ const p=db.purse; if(p.day!==today()){ p.day=today(); p.won+=DAY; save(); } return `출석 체크 완료! ${WON(DAY)}을 받았어요. 내일 또 만나요.`; };
on('earn',({earn})=>{ const p=db.purse; if(earn==='day'&&p.day!==today()) purse(attend()); else if(earn==='quiz'&&p.q<DAILY){ p.q++; ask(p.seen,()=>{ p.won+=RIGHT; return `${WON(RIGHT)}을 받았어요.`; },()=>purse()); } });
const pay=()=>show('pay'); $('goDay').onclick=()=>start(attend()); $('goPay').onclick=pay; $('toMart').onclick=()=>{ S=null; mart(); }; for(const id of ['goWon','martWon','goPurse','payPurse']) $(id).onclick=()=>purse();

/* 결과와 배치표 */
function finish(){ const e=judge(); sel=-1; if(mine()) return sheet(e); save();
  draw($('shot'),R(),S,{mode:db.view[M]}); $('rRoom').textContent=`${BOOTH?db.nick+'님의 ':''}${R().name}, 가구에 쓴 돈 ${e.spent}만 원`; $('rType').textContent=e.type[0]; $('rDesc').textContent=e.type[1];
  const list=(id,box,l)=>{ $(id).innerHTML=l.map(t=>`<li>${esc(t)}</li>`).join(''); $(box).hidden=!l.length; }; list('good','goodBox',e.good); list('tips','tipBox',e.tips);
  // 같은 사람이 고쳐서 다시 완성하면 새로 거는 대신 바꿔 건다
  if(BOOTH){ hang([{id:db.id,nick:db.nick,type:e.type,room:S.room,flip:S.flip,items:S.items,floor:S.floor,wall:S.wall},...shown().filter(g=>g.id!==db.id)]); $('rHung').textContent='오늘의 방에 걸렸어요. 고쳐서 다시 완성하면 새 모습으로 바뀌어요.'; }
  show('result'); }
const rows=()=>S.items.map(i=>[label(i),`${i.w}×${i.h}`,`${i.x}cm`,`${i.y}cm`]);
function sheet(e){ draw($('sShot'),R(),S,{mode:db.view[M]}); $('sName').textContent=S.name; const lack=S.needs.filter(k=>e.meet[k]<1); $('sInfo').textContent=`${R().W}×${R().H}cm, ${pc(R())}. 가구 ${S.items.length}개를 놓고 바닥이 ${e.free}% 남았어요.`;
  const list=[[!e.blocked.length,e.blocked.length?`${e.blocked.join(', ')} 앞 통로가 60cm보다 좁아요.`:'현관에서 모든 가구까지 60cm 통로로 갈 수 있어요.'],...(e.wins?[[!e.shaded,e.shaded?'키 큰 가구가 창문을 가려요.':'창문을 가리는 가구가 없어요.']]:[]),
    ...(lack.length?lack.map(k=>[false,NEEDS[k][1]]):[[true,`필요하다고 고른 것(${S.needs.map(k=>NEEDS[k][0]).join(', ')})을 다 갖췄어요.`]]),[e.floor.a>0,e.floor.a?`가장 넓은 빈 바닥은 ${e.floor.w}×${e.floor.h}cm예요.`:'가로세로 80cm 넘게 비어 있는 바닥이 없어요.']];
  if(e.short) list.push([false,e.short]);
  if(e.plugs) list.push([!e.far.length,e.far.length?`${e.far.join(', ')}에서 콘센트까지 ${CORD}cm가 넘어요. 멀티탭을 준비해 주세요.`:'전기 쓰는 가구가 모두 콘센트 가까이에 있어요.']);
  $('checks').innerHTML=list.map(([ok,t])=>`<li class="${ok?'':'no'}"><b>${ok?'좋음':'확인'}</b><span>${esc(t)}</span></li>`).join(''); $('sRows').innerHTML=rows().map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join(''); $('sCopy').textContent='배치표 복사'; save(); show('sheet'); }
$('sCopy').onclick=async()=>{ try{ await navigator.clipboard.writeText(`${S.name} 배치표 (${R().W}×${R().H}cm)\n`+rows().map(r=>`${r[0]}: ${r[1]}cm, 왼쪽 벽에서 ${r[2]}, 위쪽 벽에서 ${r[3]}`).join('\n')); $('sCopy').textContent='복사했어요'; }catch{ $('sCopy').textContent='복사할 수 없어요'; } };

$('goPrac').onclick=$('other').onclick=pick; $('goMine').onclick=$('toMine').onclick=()=>hub(); $('home').onclick=()=>mine()?hub():pick(); $('heroMine').onclick=()=>{ const r=db.rooms.find(r=>r.id===db.last)||db.rooms[0]; enter(r); play(`${r.name}, 이어서 꾸며 보세요.`); };
on('bar',({go})=>{ if(go!=='mart') S=null; ({start,hub,mart,my})[go](); }); $('goMart').hidden=$('goMy').hidden=BOOTH; $('martBack').onclick=()=>{ if(!S) return start(); play('이어서 꾸며 보세요.'); tab='예쁜 가구'; render(); };
$('resume').onclick=()=>{ M='prac'; S=db.prac; play('지난번에 연습하던 방이에요.'); }; $('struct').onclick=()=>edit(); $('done').onclick=finish; $('again').onclick=()=>play('마음에 들 때까지 고쳐 보세요.'); $('sBack').onclick=()=>play('이어서 꾸며 보세요.'); $('rBack').onclick=()=>play('마음에 들 때까지 고쳐 보세요.');

addEventListener('hashchange',()=>{ if(/^#booth/.test(location.hash)||BOOTH) location.reload(); });
/* 이미지로 저장: 지금 보기 방식 그대로 그려서 그림 파일로 만든다 */
let shotFile=null; const BG='#ece4d8';
async function shoot(){ const e=judge(), svg=document.createElementNS('http://www.w3.org/2000/svg','svg'); svg.id='shotx'; draw(svg,R(),S,{mode:db.view[M]}); const [,,w,h]=svg.getAttribute('viewBox').split(' ').map(Number), z=Math.min(960/w,1010/h), title=mine()?S.name:e.type[0], under=mine()?`${R().W}×${R().H}cm, ${pc(R())}`:R().name;
  for(const [k,v] of [['width',w*z],['height',h*z],['font-family',"'IBM Plex Sans KR','Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR','Noto Sans CJK KR',sans-serif"],['font-weight',600]]) svg.setAttribute(k,v);
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg).replaceAll('var(--bg)',BG).replaceAll('var(--on)',INK)],{type:'image/svg+xml'})), im=new Image(); im.src=url; await im.decode(); try{ await Promise.all([document.fonts.load('700 66px "IBM Plex Sans KR"',title+'나의 자취방'),document.fonts.load('500 33px "IBM Plex Sans KR"',under)]); }catch{}
  const cv=document.createElement('canvas'); cv.width=1080; cv.height=1350; const c=cv.getContext('2d'); c.fillStyle=BG; c.fillRect(0,0,1080,1350);
  c.drawImage(im,(1080-w*z)/2,50+(1010-h*z)/2,w*z,h*z); URL.revokeObjectURL(url); c.textAlign='center'; const say=(t,y,px,b,col)=>{ c.font=`${b} ${px}px "IBM Plex Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif`; c.fillStyle=col; c.fillText(t,540,y,1000); }; say(title,1165,66,700,INK); say(under,1222,33,500,INK); say('나의 자취방',1302,28,700,'#8a5a34');
  const blob=await new Promise(f=>cv.toBlob(f,'image/png')); shotFile=new File([blob],`${title.replace(/[\\/:*?"<>|]/g,'')}.png`,{type:'image/png'}); if($('snPic').src) URL.revokeObjectURL($('snPic').src); $('snPic').src=URL.createObjectURL(shotFile); $('snap').showModal(); }
document.querySelectorAll('.shoot').forEach(b=>b.onclick=async()=>{ b.disabled=true; try{ await shoot(); }catch{ b.textContent='그림을 만들지 못했어요'; } b.disabled=false; });
$('snNo').onclick=()=>$('snap').close(); $('snGo').onclick=async()=>{ if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[shotFile]})){ try{ await navigator.share({files:[shotFile]}); return; }catch(e){ if(e.name==='AbortError') return; } } const a=document.createElement('a'); a.href=$('snPic').src; a.download=shotFile.name; a.click(); };

const boot=d=>{ if(d?.db) take(d.db); if(BOOTH&&(ADMIN||!db.nick)) return booth(); start(); if(!d) return; const go={mart,pick,hub,my,purse,pay}[d.page]; if(go) return go(); if(!['edit','play','result','sheet'].includes(d.page)) return; M=d.M==='mine'?'mine':'prac'; S=mine()?db.rooms.find(r=>r.id===d.sid):db.prac; if(!S) return; if(d.page==='edit'&&mine()) edit(); else if(d.page==='play') play('이어서 꾸며 보세요.'); else finish(); };
window.claude?.hot?.snapshot?.(()=>({db,M,page,sid:S?.id}));
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data); if(me) sync();
}
