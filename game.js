{
const $=id=>document.getElementById(id), ADMIN=location.hash==='#booth-admin', BOOTH=ADMIN||location.hash==='#booth', KEY=BOOTH?'firstroom.booth':'firstroom.v2', WALL='firstroom.booth.rooms', OLD='firstroom.v1', clone=o=>JSON.parse(JSON.stringify(o));
const tpl=id=>ROOMS.find(r=>r.id===id), pc=R=>`${pyeong(R)}평`;
const setup=r=>clone({W:r.W,H:r.H,opens:r.opens,blocks:r.blocks,fixed:r.fixed});
const blank=()=>({prac:null,rooms:[],own:[],needs:['sleep','study','cloth'],view:{prac:'art',mine:'art'}});
let db=blank();
let S=null, M='prac', sel=-1, tab='', showFlow=false, past=[], page='start';
const geo=(m=>s=>{ const r=tpl(s.room); if(!s.flip) return r; if(!m.has(r)) m.set(r,mirror(r)); return m.get(r); })(new Map());
const R=()=>M==='mine'?S.room:geo(S), mine=()=>M==='mine';

/* 저장: 이 브라우저에만 남는다. 읽을 때는 모양이 맞는 것만 받는다 */
const LIMIT={real:1,dream:2}; // 드림룸을 더 만드는 건 나중에 앱에서 유료로 연다
const num=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b, arr=(a,f)=>Array.isArray(a)&&a.every(f);
const okItem=i=>i&&Object.hasOwn(ITEMS,i.t)&&num(i.x,0,1000)&&num(i.y,0,1000)&&num(i.w,5,1000)&&num(i.h,5,1000)&&[0,1,2,3].includes(i.r)&&!!COLORS[i.c]&&(i.z==null||num(i.z,1,400))&&(i.n==null||(typeof i.n==='string'&&i.n.length<=14));
const okNeeds=a=>arr(a,k=>Object.hasOwn(NEEDS,k))&&a.length>0;
const okRoom=r=>r&&num(r.W,150,1000)&&num(r.H,150,1000)&&arr(r.opens,o=>['door','win'].includes(o.k)&&num(o.side,0,3)&&num(o.pos,0,1000)&&num(o.len,20,1000))&&arr(r.fixed,okItem)
  &&arr(r.blocks,b=>['bath','wall'].includes(b.k)&&[b.x,b.y].every(v=>num(v,0,1000))&&[b.w,b.h].every(v=>num(v,5,1000))&&(b.k==='wall'||(num(b.side,0,3)&&num(b.pos,0,1000)&&num(b.len,20,300))));
const okBase=s=>s&&arr(s.items,okItem)&&okNeeds(s.needs)&&!!FLOORS[s.floor]&&!!WALLS[s.wall];
const okPrac=s=>okBase(s)&&!!tpl(s.room)&&num(s.bonus,0,15)&&arr(s.asked,Number.isInteger), okPhoto=p=>p==null||(typeof p.src==='string'&&p.src.length<9e5&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.src)&&num(p.x,0,1)&&num(p.y,0,1)&&num(p.w,.02,1)&&num(p.h,.02,1)), okMine=s=>okBase(s)&&okRoom(s.room)&&Number.isInteger(s.id)&&s.kind in LIMIT&&typeof s.name==='string'&&s.name.length<=14&&okPhoto(s.photo);
function take(d){ if(!d) return; if(BOOTH&&typeof d.nick==='string'&&d.nick.length<=8) { db.nick=d.nick; db.id=d.id; } if(okPrac(d.prac)) db.prac=d.prac; const old=d.mine&&{...d.mine,id:1,kind:'real',name:'진짜 내 방'}; for(const r of [...(Array.isArray(d.rooms)?d.rooms:[]),...(old?[old]:[])]) if(okMine(r)&&db.rooms.filter(q=>q.kind===r.kind).length<LIMIT[r.kind]) db.rooms.push(r); if(arr(d.own,okItem)) db.own=d.own; if(okNeeds(d.needs)) db.needs=d.needs;
  for(const m of ['prac','mine']) if(['art','plan'].includes(d.view?.[m])) db.view[m]=d.view[m]; }
try{ const raw=localStorage.getItem(KEY); if(raw) take(JSON.parse(raw));
  else if(!BOOTH) { const o=JSON.parse(localStorage.getItem(OLD)); if(o) take({prac:o.cur&&{...o.cur,wall:0,needs:['sleep','study','cloth','eat'],items:o.cur.items.map(i=>({t:i.t,x:i.x*30,y:i.y*30,r:i.r,c:i.c,w:ITEMS[i.t].w,h:ITEMS[i.t].h}))}}); }
}catch{}
function save(){ if(S&&M==='prac') db.prac=S; else if(S){ const k=db.rooms.findIndex(r=>r.id===S.id); k<0?db.rooms.push(S):db.rooms[k]=S; }
  try{ localStorage.setItem(KEY,JSON.stringify(db)); }catch{ try{ localStorage.setItem(KEY,JSON.stringify({...db,rooms:db.rooms.map(r=>({...r,photo:null}))})); }catch{} } } // 자리가 모자라면 사진만 빼고 저장

function show(v){ page=v; for(const n of ['booth','start','pick','hub','fit','edit','play','result','sheet']) $(n).hidden=n!==v; scrollTo(0,0); }
const chips=(el,list)=>{ el.innerHTML=Object.entries(NEEDS).map(([k,[n]])=>`<button type="button" data-n="${k}" aria-pressed="${list.includes(k)}">${n}</button>`).join(''); };
const flip=(list,k)=>list.includes(k)?(list.length>1?list.filter(v=>v!==k):list):Object.keys(NEEDS).filter(v=>v===k||list.includes(v));
const josa=(n,a,b)=>{ const c=n.charCodeAt(n.length-1)-0xAC00; return n+(c>=0&&c<11172?(c%28?a:b):`${a}(${b})`); };
const on=(id,f)=>{ $(id).onclick=e=>{ const b=e.target.closest('button'); if(b) f(b.dataset,b); }; };

/* 처음 화면과 방 고르기 */
const I=(t,x,y,r,c)=>({t,x,y,r,c,w:ITEMS[t].w,h:ITEMS[t].h});
const HERO=[I('rug',130,150,0,1),I('bed',0,0,0,2),I('desk',150,0,0,0),I('chair',180,60,2,1),I('plant',120,0,0,3),I('night',0,215,0,9),I('ward',300,120,1,0),I('draw',0,280,3,4),I('rtable',165,170,0,4)];
function start(){ S=null;
  draw($('heroA'),ROOMS[1],{items:HERO},{mode:'art',pad:18}); draw($('heroB'),ROOMS[1],{items:HERO},{mode:'plan',pad:18});
  $('mineNote').textContent=db.rooms.length?`만든 방: ${db.rooms.map(r=>r.name).join(', ')}`:'평면도 사진과 실제 치수로 진짜 내 방과 드림룸을 만들어요.';
  $('resume').hidden=!db.prac?.items.length; show('start'); }
/* 부스 전용(주소 끝에 #booth): 닉네임으로 시작하고, 끝나면 다음 사람에게 넘긴다. 완성한 방은 이 컴퓨터의 '오늘의 방'에 걸린다 (#booth-admin 에서 내리기) */
const okShow=g=>g&&typeof g.nick==='string'&&g.nick.length<=8&&arr(g.type,t=>typeof t==='string'&&t.length<90)&&g.type.length===2&&!!tpl(g.room)&&arr(g.items,okItem)&&!!FLOORS[g.floor]&&!!WALLS[g.wall];
const shown=()=>{ try{ const l=JSON.parse(localStorage.getItem(WALL)); return Array.isArray(l)?l.filter(okShow):[]; }catch{ return []; } }, hang=l=>{ try{ localStorage.setItem(WALL,JSON.stringify(l.slice(0,40))); }catch{} };
function booth(){ S=null; const l=shown(); $('bPic').toggleAttribute('hidden',!!l.length); $('wallBox').hidden=!l.length; $('allDown').hidden=!ADMIN; if(!l.length) draw($('bPic'),ROOMS[1],{items:HERO},{mode:'art'});
  $('gallery').innerHTML=l.map((g,k)=>`<div><button data-g="${k}"><svg id="g-${k}" aria-hidden="true"></svg><b>${esc(g.nick)}님의 방</b><span>${esc(g.type[0])}</span></button>${ADMIN?`<button class="down" data-down="${k}">내리기</button>`:''}</div>`).join(''); l.forEach((g,k)=>draw($('g-'+k),geo(g),g,{mode:'art'}));
  $('nick').value=''; show('booth'); $('nick').focus({preventScroll:true}); }
on('gallery',d=>{ const l=shown(); if(d.down) return sure('이 방을 내릴까요?',`${l[d.down].nick}님의 방이 전시에서 사라져요.`,'내리기',()=>{ l.splice(+d.down,1); hang(l); booth(); });
  const g=l[d.g]; draw($('lPic'),geo(g),g,{mode:'art'}); $('lName').textContent=`${g.nick}님의 ${g.type[0]} 방`; $('lType').textContent=`${tpl(g.room).name}. ${g.type[1]}`; $('look').showModal(); });
$('lNo').onclick=()=>$('look').close(); $('allDown').onclick=()=>sure('모든 방을 내릴까요?','이 컴퓨터에 전시된 방이 모두 사라져요.','모두 내리기',()=>{ hang([]); booth(); });
$('bForm').onsubmit=e=>{ e.preventDefault(); const n=$('nick').value.trim(); if(!n){ $('nick').value=''; return; } db=blank(); db.nick=n; db.id=Date.now(); M='prac'; tab=''; past=[]; save(); start(); };
let yes=null; const sure=(head,text,ok,f)=>{ $('cHead').textContent=head; $('cText').textContent=text; $('cYes').textContent=ok; yes=f; $('clear').showModal(); };
$('cNo').onclick=()=>$('clear').close(); $('cYes').onclick=()=>{ $('clear').close(); yes(); };
document.querySelectorAll('.next').forEach(b=>{ b.hidden=!BOOTH; b.onclick=()=>sure('다음 사람에게 넘길까요?',`${db.nick}님이 꾸미던 내용은 지워지고 닉네임 화면으로 돌아가요. 배치 연습에서 완성한 방은 오늘의 방에 남아요.`,'넘기기',()=>{ S=null; db=blank(); try{ localStorage.removeItem(KEY); }catch{} booth(); }); });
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
const enter=s=>{ M='mine'; S=s; };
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
  svg.addEventListener('pointerdown',e=>{ if(d||e.button) return; const g=e.target.closest('.it'); if(!g) return h.none(); const k=g.dataset.k,[x,y]=at(e);
    svg.querySelector('g.layer').classList.add('held'); d={id:e.pointerId,k,x,y,o:h.pick(k),far:false}; svg.setPointerCapture(e.pointerId); svg.focus({preventScroll:true}); });
  svg.addEventListener('pointermove',e=>{ if(!d||e.pointerId!==d.id) return; const [x,y]=at(e); if(!d.far&&Math.hypot(x-d.x,y-d.y)<4) return; d.far=true; d.now=[x,y];
    d.raf??=requestAnimationFrame(()=>{ if(!d) return; d.raf=null; h.move(d.k,d.o[0]+d.now[0]-d.x,d.o[1]+d.now[1]-d.y); }); });
  const end=(e,stop)=>{ if(!d||e.pointerId!==d.id) return; const t=d; if(t.raf){ cancelAnimationFrame(t.raf); if(!stop) h.move(t.k,t.o[0]+t.now[0]-t.x,t.o[1]+t.now[1]-t.y); } d=null; svg.querySelectorAll('.held').forEach(n=>n.remove()); h.end(t.k,t.far&&!stop); };
  svg.addEventListener('pointerup',e=>end(e)); svg.addEventListener('pointercancel',e=>end(e,true)); }
// 벽과 옆 가구에 6cm 안으로 가까워지면 딱 붙인다
function snap(a,x,y,obs,step){ const g={x:x-8,y:y-8,w:a.w+16,h:a.h+16}, by=obs.filter(o=>cross(g,o)), one=(v,len,max,p,q)=>{ const c=[0,max-len,...by.flatMap(o=>[o[p]-len,o[p]+o[q],o[p],o[p]+o[q]-len])].filter(c=>Math.abs(c-v)<=6).sort((m,n)=>Math.abs(m-v)-Math.abs(n-v))[0]; return Math.max(0,Math.min(max-len,c??Math.round(v/step)*step)); };
  return [one(x,a.w,R().W,'x','w'),one(y,a.h,R().H,'y','h')]; }

/* 내 방 구조 */
const part=(r,k)=>k&&{o:r.opens,b:r.blocks,f:r.fixed}[k[0]][+k.slice(1)], KIND={door:'문',win:'창문',bath:'욕실',wall:'벽·기둥'};
const span=(r,s)=>s%2?r.H:r.W, lip=(r,o)=>o.side%2?{x:o.side===1?0:r.W-5,y:o.pos,w:5,h:o.len}:{x:o.pos,y:o.side===2?0:r.H-5,w:o.len,h:5};
function badRoom(r){ const solid=[...r.blocks,...r.fixed].map(rect);
  if(!num(r.W,150,1000)||!num(r.H,150,1000)) return '방 크기는 150cm에서 1000cm 사이로 넣어 주세요.';
  for(const o of r.opens){ if(o.len<(o.k==='door'?60:20)) return o.k==='door'?'문 폭은 60cm 이상이어야 해요.':'창문 길이는 20cm 이상이어야 해요.'; if(o.pos<0||o.pos+o.len>span(r,o.side)) return `${KIND[o.k]}이 벽보다 길거나 벽 밖으로 나가요.`; }
  if(r.opens.some((o,k)=>r.opens.some((p,n)=>n>k&&p.side===o.side&&o.pos<p.pos+p.len&&p.pos<o.pos+o.len))) return '문이나 창문끼리 겹쳐요.';
  for(const b of r.blocks) if(b.k==='bath'){ if(b.w<90||b.h<90) return '욕실은 가로세로 90cm 이상으로 넣어 주세요.'; if(b.pos<0||b.pos+b.len>(b.side%2?b.h:b.w)) return '욕실 문이 욕실 벽보다 길어요.'; }
  if(solid.some(a=>a.w<5||a.h<5||a.x<0||a.y<0||a.x+a.w>r.W||a.y+a.h>r.H)) return '방 밖으로 나가는 구조가 있어요.';
  if(solid.some((a,k)=>solid.some((b,n)=>n>k&&cross(a,b)))) return '다른 구조와 겹쳐요.';
  if(r.opens.some(o=>r.blocks.some(b=>cross(lip(r,o),rect(b)))||(o.k==='door'&&r.fixed.some(f=>cross(lip(r,o),rect(f)))))) return '문이나 창문 앞을 막아요.'; return ''; }
let ghost=null;
function edit(msg){ sel=null; past=[]; if(page!=='edit') show('edit'); drawEdit(msg||'고칠 부분을 누르거나 끌어서 옮겨 보세요.'); }
// 고른 구조의 오른쪽 아래 점을 끌면 크기가 바뀐다
const grip=(r,k)=>{ const p=part(r,k); if(!p) return null; if(k[0]!=='o'){ const a=rect(p); return [a.x+a.w,a.y+a.h]; } const e=p.pos+p.len; return p.side%2?[p.side===1?0:r.W,e]:[e,p.side===2?0:r.H]; };
function sketch(){ const r=ghost||S.room; draw($('blue'),r,{photo:S.photo},{mode:'plan',edit:1,sel,grip:grip(r,sel)}); }
function drawEdit(msg){ const r=S.room, p=part(r,sel), t=sel?.[0]; sketch(); if(msg) $('eSay').textContent=msg;
  $('eArea').textContent=pc(r); $('eTitle').value=S.name; $('ePhoto').firstElementChild.textContent=S.photo?'다른 사진으로 바꾸기':'평면도 사진 넣기'; $('eNoPhoto').hidden=!S.photo; $('eW').value=r.W; $('eH').value=r.H; $('eBase').value=''; $('eUndo').disabled=!past.length; chips($('eNeeds'),S.needs); $('eSel').hidden=!p;
  if(p){ const set=(l,i,name,v)=>{ $(l).hidden=name==null; if(name!=null){ $(l).firstElementChild.textContent=name+' (cm)'; $(i).value=v; } }, side=p.side%2;
    $('eName').textContent=t==='f'?label(p):KIND[p.k];
    if(t==='o'){ set('lw','ew',p.k==='door'?'폭':'길이',p.len); set('lh'); set('lx','ex',side?'위쪽 벽 끝에서':'왼쪽 벽 끝에서',p.pos); set('ly'); }
    else { set('lw','ew','가로',p.w); set('lh','eh',t==='f'?'깊이':'세로',p.h); set('lx','ex','왼쪽 벽에서',p.x); set('ly','ey','위쪽 벽에서',p.y); }
    $('eRot').hidden=t==='o'||p.k==='wall'; $('eRot').textContent=t==='f'?'돌리기':'욕실 문 방향 바꾸기'; $('eDel').disabled=p.k==='door'&&r.opens.filter(o=>o.k==='door').length<2; }
  save(); }
function change(fn,ok){ const n=clone(S.room); fn(n); const bad=badRoom(n); if(bad){ drawEdit(bad); return false; } past.push(JSON.stringify(S.room)); if(past.length>50) past.shift(); S.room=n; drawEdit(ok||'바꿨어요.'); return true; }
const val=id=>Math.round(Number($(id).value));
for(const [id,k,p,q,s] of [['eW','W','x','w',0],['eH','H','y','h',1]]) $(id).onchange=()=>change(r=>{ const was=r[k], v=val(id); r[k]=v; if(!num(v,150,1000)) return;
  for(const a of [...r.blocks,...r.fixed]){ const len=rect(a)[q]; a[p]=a[p]+len===was?v-len:Math.max(0,Math.min(v-len,a[p])); } for(const o of r.opens) if(o.side%2===s) o.pos=Math.max(0,Math.min(v-o.len,o.pos)); },'방 크기를 바꿨어요.');
$('ew').onchange=()=>change(r=>{ const p=part(r,sel),v=val('ew'); if(sel[0]==='o') p.len=v; else { p.w=v; if(p.k==='bath'&&!(p.side%2)) p.pos=Math.max(0,Math.min(p.pos,v-p.len)); } });
$('eh').onchange=()=>change(r=>{ const p=part(r,sel); p.h=val('eh'); if(p.k==='bath'&&p.side%2) p.pos=Math.max(0,Math.min(p.pos,p.h-p.len)); });
$('ex').onchange=()=>change(r=>{ const p=part(r,sel); p[sel[0]==='o'?'pos':'x']=val('ex'); }); $('ey').onchange=()=>change(r=>{ part(r,sel).y=val('ey'); });
$('eBase').innerHTML='<option value="">고르세요</option>'+ROOMS.map(r=>`<option value="${r.id}">${r.name}</option>`).join('');
$('eBase').onchange=()=>{ const r=tpl($('eBase').value); if(r){ past.push(JSON.stringify(S.room)); S.room=setup(r); sel=null; drawEdit(`${r.name} 구조를 가져왔어요. 치수를 내 방에 맞게 고쳐 주세요.`); } };
const PARTS={door:'문',win:'창문',bath:'욕실',wall:'벽·기둥',sink:'싱크대',fridge:'냉장고',wash:'세탁기',closet:'붙박이장'};
$('eAdd').innerHTML=Object.entries(PARTS).map(([k,n])=>`<button data-k="${k}">+ ${n}</button>`).join('');
on('eAdd',({k})=>{ const r=S.room, tryIt=(key,o)=>{ const n=clone(r); n[key].push(o); if(badRoom(n)) return false; sel=key[0]+(n[key].length-1); return change(m=>m[key].push(o),`${PARTS[k]} 추가 완료. 끌어서 자리를 맞춰 주세요.`); };
  if(k==='door'||k==='win'){ for(const len of k==='door'?[90,80,70,60]:[120,80,40]) for(const side of [2,3,1,0]) for(let pos=0;pos+len<=span(r,side);pos+=10) if(tryIt('opens',{k,side,pos,len})) return; }
  else for(const g of k==='bath'?[150,120,90]:k==='wall'?[40,20,10]:[0]) for(let y=0;y<r.H;y+=10) for(let x=0;x<r.W;x+=10) for(const q of k in ITEMS?[0,3,1,2]:[0]) if(k in ITEMS?tryIt('fixed',fx(k,x,y,q)):tryIt('blocks',k==='bath'?{k,x,y,w:g,h:g,side:x>r.W/2?1:3,pos:10,len:70}:{k,x,y,w:g,h:g})) return;
  drawEdit(`${PARTS[k]} 넣을 자리가 없어요. 다른 구조를 옮겨 보세요.`); });
on('eNeeds',({n})=>{ S.needs=flip(S.needs,n); drawEdit(); $('eNeeds').querySelector(`[data-n=${n}]`).focus(); });
$('eRot').onclick=()=>change(r=>{ const p=part(r,sel); if(sel[0]==='f'){ p.r=(p.r+1)%4; const [w,h]=size(p); p.x=Math.min(p.x,r.W-w); p.y=Math.min(p.y,r.H-h); } else { p.side=(p.side+1)%4; p.pos=Math.max(0,Math.round(((p.side%2?p.h:p.w)-p.len)/2)); } });
const cutPart=()=>{ if(!part(S.room,sel)||$('eDel').disabled) return; const k=sel; sel=null; change(r=>({o:r.opens,b:r.blocks,f:r.fixed})[k[0]].splice(+k.slice(1),1),'뺐어요.'); }; $('eDel').onclick=cutPart;
$('eUndo').onclick=()=>{ if(past.length){ S.room=JSON.parse(past.pop()); sel=null; drawEdit('한 단계 되돌렸어요.'); } };
grab($('blue'),{ none(){ sel=null; drawEdit(); }, pick(k){ if(k==='h') return grip(S.room,sel); sel=k; drawEdit(); const p=part(S.room,k); if(k[0]!=='o') return [p.x,p.y]; const a=lip(S.room,p); return [a.x+a.w/2,a.y+a.h/2]; },
  move(k,x,y){ ghost=clone(S.room); const r=ghost,p=part(r,k==='h'?sel:k), five=v=>Math.round(v/5)*5;
    if(k==='h'){ if(sel[0]==='o') p.len=Math.max(p.k==='door'?60:20,Math.min(span(r,p.side),five(p.side%2?y:x))-p.pos); else { const w=Math.max(5,Math.min(r.W,five(x))-p.x), h=Math.max(5,Math.min(r.H,five(y))-p.y), m=p.k==='bath'?90:p.k==='wall'?5:20; [p.w,p.h]=(p.r%2?[h,w]:[w,h]).map(v=>Math.max(m,v)); if(p.k==='bath') p.pos=Math.max(0,Math.min(p.pos,(p.side%2?p.h:p.w)-p.len)); } }
    else if(k[0]==='o'){ const d=[r.H-y,x,y,r.W-x], s=d.indexOf(Math.min(...d)); p.side=s; p.pos=Math.max(0,Math.min(span(r,s)-p.len,Math.round(((s%2?y:x)-p.len/2)/5)*5)); }
    else [p.x,p.y]=snap(rect(p),x,y,[...r.blocks,...r.fixed].filter(o=>o!==p).map(rect),5); sketch(); },
  end(k,moved){ const n=ghost; ghost=null; if(moved&&n) change(r=>Object.assign(r,n),k==='h'?'크기를 바꿨어요.':'자리를 옮겼어요.'); else drawEdit(); } });
$('blue').onkeydown=e=>{ const m={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,-5],ArrowDown:[0,5]}[e.key], r=S.room;
  if(e.key==='Enter'){ const all=[...r.opens.map((_,k)=>'o'+k),...r.blocks.map((_,k)=>'b'+k),...r.fixed.map((_,k)=>'f'+k)]; sel=all[(all.indexOf(sel)+1)%all.length]; drawEdit(); }
  else if(m&&part(r,sel)){ e.preventDefault(); change(n=>{ const p=part(n,sel); if(sel[0]==='o') p.pos+=m[p.side%2]; else { p.x+=m[0]; p.y+=m[1]; } }); } else if(e.key==='Delete') cutPart(); };
$('eTitle').onchange=()=>{ S.name=$('eTitle').value.trim()||(S.kind==='real'?'진짜 내 방':'드림룸'); drawEdit('이름을 바꿨어요.'); }; $('eBack').onclick=hub;

/* 평면도 사진: 방 안쪽 벽에 네 모서리를 맞추고 실제 가로를 넣으면 크기와 비율이 정해진다. 그 뒤 사진 위에서 구조를 따라 놓는다 */
let fit=null; const RATIO=()=>Math.round(val('fW')*fit.c.h/fit.c.w);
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
function drawFit(){ const {iw,ih,c}=fit, m=Math.max(iw,ih), r=m/60, pts={tl:[c.x,c.y],tr:[c.x+c.w,c.y],bl:[c.x,c.y+c.h],br:[c.x+c.w,c.y+c.h]};
  $('fPic').setAttribute('viewBox',`${-r*3} ${-r*3} ${iw+r*6} ${ih+r*6}`); putLayer($('fPic'),`<rect width="${iw}" height="${ih}" fill="#fff"/><image href="${photoURL(fit.src)}" width="${iw}" height="${ih}"/><path d="M0 0H${iw}V${ih}H0zM${c.x} ${c.y}V${c.y+c.h}H${c.x+c.w}V${c.y}z" fill="#14204d" opacity=".5"/><rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" fill="none" stroke="${RED}" stroke-width="${r*.4}"/>`+Object.entries(pts).map(([k,[x,y]])=>`<g class="it" data-k="${k}"><circle cx="${x}" cy="${y}" r="${r*3}" fill="transparent"/><circle cx="${x}" cy="${y}" r="${r*1.2}" fill="#fff" stroke="${RED}" stroke-width="${r*.5}"/></g>`).join('')); }
$('eFile').onchange=async()=>{ const f=$('eFile').files[0]; $('eFile').value=''; if(!f) return; const u=URL.createObjectURL(f), im=new Image(); im.src=u; try{ await im.decode(); }catch{ return drawEdit('이 사진은 열 수 없어요. JPG나 PNG 사진으로 다시 넣어 주세요.'); }
  const z=Math.min(1,1000/Math.max(im.naturalWidth,im.naturalHeight)), cv=document.createElement('canvas'); cv.width=Math.round(im.naturalWidth*z); cv.height=Math.round(im.naturalHeight*z); const x=cv.getContext('2d',{willReadFrequently:true}); x.fillStyle='#fff'; x.fillRect(0,0,cv.width,cv.height); x.drawImage(im,0,0,cv.width,cv.height); URL.revokeObjectURL(u);
  let src=''; for(const q of [.7,.5,.3]){ src=cv.toDataURL('image/jpeg',q); if(src.length<6e5) break; } fit={src,iw:cv.width,ih:cv.height,c:guess(cv),free:false}; $('fW').value=S.room.W; $('fH').value=RATIO(); $('fSay').textContent='하얀 점 네 개를 끌어서 빨간 네모를 방 안쪽 벽에 맞춰 주세요.'; show('fit'); drawFit(); };
grab($('fPic'),{ none(){}, pick(k){ return [k[1]==='l'?fit.c.x:fit.c.x+fit.c.w,k[0]==='t'?fit.c.y:fit.c.y+fit.c.h]; }, move(k,x,y){ const c=fit.c, m=Math.max(fit.iw,fit.ih)*.05, r=c.x+c.w, b=c.y+c.h; x=Math.max(0,Math.min(fit.iw,x)); y=Math.max(0,Math.min(fit.ih,y));
    if(k[1]==='l'){ c.x=Math.min(x,r-m); c.w=r-c.x; } else c.w=Math.max(m,x-c.x); if(k[0]==='t'){ c.y=Math.min(y,b-m); c.h=b-c.y; } else c.h=Math.max(m,y-c.y); drawFit(); }, end(){ if(!fit.free) $('fH').value=RATIO(); drawFit(); } });
$('fW').oninput=()=>{ if(!fit.free) $('fH').value=RATIO(); }; $('fH').oninput=()=>{ fit.free=true; }; $('fNo').onclick=()=>{ fit=null; edit(); };
$('fGo').onclick=()=>{ const W=val('fW'), H=val('fH'); if(!num(W,150,1000)||!num(H,150,1000)){ $('fSay').textContent='방 가로와 세로는 150cm에서 1000cm 사이여야 해요. 숫자나 빨간 네모를 확인해 주세요.'; return; }
  const {iw,ih,c}=fit, was=S.room, now={...clone(was),W,H}, first=JSON.stringify(was)===JSON.stringify(setup(tpl('m'))); S.photo={src:fit.src,x:c.x/iw,y:c.y/ih,w:c.w/iw,h:c.h/ih}; fit=null;
  S.room=first||badRoom(now)?{W,H,opens:[door(0,Math.round((W-90)/2))],blocks:[],fixed:[]}:now; edit('사진 위에 구조를 따라 놓아 보세요. 문을 끌어 맞추고, 창문과 욕실은 아래에서 더하면 돼요. 꺾인 곳은 벽·기둥으로 덮어 주세요.'); };
$('eNoPhoto').onclick=()=>{ S.photo=null; drawEdit('사진을 뺐어요. 맞춰 둔 구조는 그대로예요.'); };
$('eDone').onclick=()=>{ const keep=[], lost=[]; for(const i of S.items){ const m=nearest(S.room,keep,i,-1,300); m?keep.push(m):lost.push(label(i)); } S.items=keep; play(lost.length?`바뀐 방에 들어가지 않아서 뺐어요: ${lost.join(', ')}`:keep.length?'바뀐 구조에 맞춰 가구를 옮겨 뒀어요.':'내 가구의 치수를 재서 추가하거나, 가구 목록에서 골라 보세요.'); };

/* 가구 놓기 */
const cash=()=>mine()?0:R().budget+S.bonus, judge=()=>evaluate(R(),S.items,S.needs,cash());
const tabs=()=>[...(mine()?['내 가구']:[]),...CATS,'바닥·벽'];
function play(msg){ sel=-1; past=[]; showFlow=false; if(!tabs().includes(tab)||page==='edit') tab=tabs()[0]; show('play'); render(msg); }
let temp=null;
function paint(cells){ const items=temp?S.items.map((i,k)=>k===sel?temp.to:i):S.items; draw($('plan'),R(),{...S,items},{mode:db.view[M],live:1,sel,cells,ghost:temp&&!temp.ok}); }
const pic=i=>db.view[M]==='plan'?symbol(i.t,i.w,i.h,'#fff'):`<g transform="scale(3)">${art(i.t,COLORS[i.c],i.w,i.h)}</g>`;
const thumb=i=>`<svg viewBox="-3 -3 ${i.w+6} ${i.h+6}" aria-hidden="true">${pic(i)}</svg>`;
const swatch=(list,cur,key,f)=>`<div class="dots">${list.map((v,k)=>{ const [c,n]=f(v,k); return `<button data-${key}="${k}" aria-pressed="${k===cur}" aria-label="${n}"><i style="background:${c}"></i></button>`; }).join('')}</div>`;
function render(msg){ const e=judge(), it=S.items[sel], v=db.view[M];
  paint(showFlow?e.walk:null); $('roomName').textContent=mine()?S.name:R().name; $('money').textContent=mine()?`빈 바닥 ${e.free}%`:`남은 돈 ${e.left}만 원`; if(msg) $('say').textContent=msg;
  for(const b of $('views').children) b.setAttribute('aria-pressed',b.dataset.v===v);
  $('needs').innerHTML=S.needs.map(k=>`<li class="${e.meet[k]===1?'ok':''}">${NEEDS[k][0]} ${e.meet[k]===1?'완료':'필요'}</li>`).join('')+e.blocked.map(n=>`<li class="no">${esc(n)} 막힘</li>`).join('');
  $('tabs').innerHTML=tabs().map(c=>`<button data-c="${c}" aria-pressed="${c===tab}">${c}</button>`).join('');
  $('shop').className=tab==='바닥·벽'?'':'strip';
  $('shop').innerHTML= tab==='바닥·벽' ? '<h3>바닥</h3>'+swatch(FLOORS,S.floor,'floor',f=>[f[0],f[2]])+'<h3>벽</h3>'+swatch(WALLS,S.wall,'wall',f=>f)+(v==='plan'?'<p>색은 일러스트로 볼 때 나타나요.</p>':'')
    : tab==='내 가구' ? '<button class="new" data-new="1">내 가구 추가하기</button>'+db.own.map((i,k)=>`<div class="own"><button data-own="${k}">${thumb(i)}${esc(i.n)}<span>${i.w}×${i.h}cm</span></button><button data-fix="${k}" aria-label="${esc(i.n)} 고치기">고치기</button></div>`).join('')+(db.own.length?'':'<p>지금 쓰는 가구나 사려는 가구의 가로, 깊이를 재서 넣어 보세요.</p>')
    : Object.entries(ITEMS).filter(([,d])=>d.cat===tab).map(([t,d])=>`<button data-t="${t}" ${!mine()&&d.p>e.left?'disabled':''}>${thumb({t,...d})}${d.n}<span>${d.w}×${d.h}cm</span>${mine()?'':`<span>${d.p}만 원</span>`}</button>`).join('');
  for(const b of ['rot','del','resize']) $(b).disabled=!it; $('resize').hidden=!mine(); $('undo').disabled=!past.length; $('done').disabled=!S.items.length; $('flow').setAttribute('aria-pressed',showFlow);
  $('dye').hidden=v==='plan'; $('dye').innerHTML=it&&v==='art'?COLORS.map((c,k)=>`<button data-k="${k}" aria-pressed="${k===it.c}" aria-label="${COLOR_NAMES[k]}"><i style="background:${c}"></i></button>`).join(''):'';
  $('quiz').hidden=mine(); $('struct').hidden=!mine(); $('done').textContent=mine()?'배치표 보기':'방 완성하기';
  $('note').textContent=mine()?'목록에 있는 가구는 흔한 크기예요. 놓은 뒤 크기 바꾸기로 실제 치수에 맞출 수 있어요. 이 방은 이 브라우저에만 저장돼요.':'가격은 게임용 예시예요.';
  if(!mine()){ const n=3-S.asked.length; $('quiz').disabled=!n; $('quiz').textContent=n?`퀴즈로 5만 원 받기 (${n}번)`:'퀴즈를 다 풀었어요'; } save(); }
const mark=()=>{ past.push(JSON.stringify(S.items)); if(past.length>50) past.shift(); }, put=(m,msg)=>{ mark(); S.items[sel]=m; render(msg); };
function add(spec){ const r=R(), d=ITEMS[spec.t], name=spec.n||d.n; if(!mine()&&d.p>judge().left) return; const go=i=>{ mark(); S.items.push(i); sel=S.items.length-1; render(`${name} 도착! 끌어서 자리를 잡아 주세요.`); if($('plan').getBoundingClientRect().top<0) $('plan').scrollIntoView({block:'start'}); };
  if(spec.t==='chair') for(const k of S.items) if(def(k).desk&&k.t!=='bunk'){ const a=rect(k), t=(k.r+2)%4, i={...spec,r:t}, [w,h]=size(i); i.x=k.r===1?a.x-w:k.r===3?a.x+a.w:Math.round(a.x+(a.w-w)/2); i.y=k.r===0?a.y+a.h:k.r===2?a.y-h:Math.round(a.y+(a.h-h)/2); if(canPlace(r,S.items,i,-1)) return go(i); }
  for(const clear of d.under?[1,0]:[0]) for(const q of spec.t==='chair'?[2]:[0,1]) for(let y=0;y<r.H;y+=10) for(let x=0;x<r.W;x+=10){ const i={...spec,x,y,r:q}; if(canPlace(r,S.items,i,-1)&&!(clear&&S.items.some(o=>hit(o,i)))) return go(i); }
  render(`${josa(name,'이','가')} 들어갈 자리가 없어요. 다른 가구를 옮기거나 빼 보세요.`); }
const fresh=t=>({t,c:ITEMS[t].c,w:ITEMS[t].w,h:ITEMS[t].h});
function rotate(){ const i=S.items[sel]; if(!i) return; const [w,h]=size(i), m=nearest(R(),S.items,{...i,r:(i.r+1)%4,x:Math.round((i.x+(w-h)/2)/5)*5,y:Math.round((i.y+(h-w)/2)/5)*5},sel);
  m?put(m,def(i).any?'':'빨간 화살표가 가구의 앞쪽이에요. 앞을 비워 주세요.'):render('돌릴 공간이 없어요. 넓은 곳으로 옮긴 뒤 돌려 보세요.'); }
function remove(){ if(!S.items[sel]) return; mark(); const [i]=S.items.splice(sel,1); sel=-1; render(mine()?`${josa(label(i),'을','를')} 뺐어요.`:`${label(i)} 반품 완료. ${def(i).p}만 원을 돌려받았어요.`); }
grab($('plan'),{ none(){ if(sel>=0){ sel=-1; render(); } }, pick(k){ sel=+k; render(); return [S.items[sel].x,S.items[sel].y]; },
  move(k,x,y){ const i=S.items[sel], un=!!def(i).under, a=rect(i), obs=[...R().blocks,...R().fixed,...S.items.filter((o,n)=>n!==sel&&!!def(o).under===un)].map(rect), [X,Y]=snap(a,x,y,obs,mine()?5:10), to={...i,x:X,y:Y}; temp={to,ok:canPlace(R(),S.items,to,sel)}; paint(); },
  end(k,moved){ const t=temp,i=S.items[sel]; temp=null; if(!moved||!t||(t.to.x===i.x&&t.to.y===i.y)) return render(); t.ok?put(t.to):render('다른 가구나 벽과 겹쳐서 원래 자리로 돌아왔어요.'); } });
$('plan').onkeydown=e=>{ const g=mine()?5:10, m={ArrowLeft:[-g,0],ArrowRight:[g,0],ArrowUp:[0,-g],ArrowDown:[0,g]}[e.key], i=S.items[sel];
  if(m&&i){ e.preventDefault(); const to={...i,x:i.x+m[0],y:i.y+m[1]}; canPlace(R(),S.items,to,sel)?put(to):render('그쪽은 막혀 있어요.'); }
  else if(e.key==='Enter'&&S.items.length){ sel=(sel+1)%S.items.length; render(); } else if(e.code==='KeyR'&&!e.ctrlKey&&!e.metaKey) rotate(); else if(e.key==='Delete'||e.key==='Backspace'){ e.preventDefault(); remove(); } };
on('views',({v})=>{ db.view[M]=v; render(v==='plan'?'가구를 고르면 벽과 옆 가구까지의 거리(cm)가 나와요.':'색을 바꾸고 소품을 더해 꾸며 보세요.'); });
on('shop',d=>{ if(d.t) add(fresh(d.t)); else if(d.new) maker('new'); else if(d.own) add({...db.own[d.own]}); else if(d.fix) maker('own',+d.fix); else if(d.floor){ S.floor=+d.floor; render(); } else if(d.wall){ S.wall=+d.wall; render(); } });
on('tabs',d=>{ tab=d.c; render(); $('shop').scrollLeft=0; $('tabs').querySelector('[aria-pressed=true]').focus(); }); on('dye',d=>put({...S.items[sel],c:+d.k}));
$('rot').onclick=rotate; $('del').onclick=remove; $('resize').onclick=()=>maker('item',sel);
$('undo').onclick=()=>{ if(past.length){ S.items=JSON.parse(past.pop()); sel=-1; render('한 단계 되돌렸어요.'); } };
$('flow').onclick=()=>{ showFlow=!showFlow; render(showFlow?'파란 곳은 현관에서 60cm 폭으로 걸어갈 수 있는 바닥이에요.':'가구를 끌어서 옮겨 보세요.'); };

/* 내 가구 만들기, 크기 바꾸기 */
let job=null; const KINDS=Object.entries(ITEMS).filter(([,d])=>!d.fix), HELP=$('mMsg').textContent;
$('mKind').innerHTML=[...KINDS.filter(([t])=>t==='box'),...KINDS.filter(([t])=>t!=='box')].map(([t,d])=>`<option value="${t}">${d.n}</option>`).join('');
function maker(kind,k){ job={kind,k}; const src=kind==='new'?{...fresh('desk'),n:'',z:ITEMS.desk.z}:kind==='own'?db.own[k]:S.items[k];
  $('mHead').textContent={new:'내 가구 추가',own:'내 가구 고치기',item:'크기 바꾸기'}[kind]; $('mOk').textContent=kind==='new'?'방에 놓기':'저장하기'; $('mDel').hidden=kind!=='own';
  $('mName').value=src.n||(kind==='item'?def(src).n:''); $('mKind').value=src.t; $('mW').value=src.w; $('mH').value=src.h; $('mZ').value=src.z||def(src).z; hint(); $('maker').showModal(); }
function hint(bad){ $('mMsg').textContent=bad||HELP; $('mMsg').className=bad?'no':''; const w=val('mW'),h=val('mH'); if(!num(w,5,400)||!num(h,5,400)){ $('mPic').innerHTML=''; return; } const z=Math.max(w,h*2)/9;
  $('mPic').setAttribute('viewBox',`${-z*4} ${-z*2.2} ${w+z*8} ${h+z*4.4}`); $('mPic').innerHTML=symbol($('mKind').value,w,h,'#fff')+ruler(0,-z,w,-z,w,z)+ruler(-z*1.6,0,-z*1.6,h,h,z)+`<text x="${w/2}" y="${h+z*1.4}" font-size="${z}" ${HALO}>앞쪽</text>`; }
$('mKind').onchange=()=>{ if(job.kind==='new'){ const d=ITEMS[$('mKind').value]; $('mW').value=d.w; $('mH').value=d.h; $('mZ').value=d.z; } hint(); }; for(const id of ['mW','mH','mZ']) $(id).oninput=()=>hint();
$('mNo').onclick=()=>$('maker').close();
$('mDel').onclick=()=>{ const [o]=db.own.splice(job.k,1); $('maker').close(); render(`${josa(o.n,'을','를')} 목록에서 지웠어요. 방에 놓은 것은 그대로 있어요.`); };
$('mForm').onsubmit=e=>{ e.preventDefault(); const t=$('mKind').value, w=val('mW'),h=val('mH'),z=val('mZ'), n=$('mName').value.trim()||ITEMS[t].n;
  if(!num(w,5,400)||!num(h,5,400)) return hint('가로와 깊이는 5cm에서 400cm 사이로 넣어 주세요.'); if(!num(z,1,300)) return hint('높이는 1cm에서 300cm 사이로 넣어 주세요.');
  const spec={t,n,w,h,z}, old=job.kind==='item'?S.items[job.k]:null;
  if(old){ const m=nearest(R(),S.items,{...old,...spec},job.k); if(!m) return hint('이 크기로는 지금 자리 근처에 들어가지 않아요. 가구를 옮긴 뒤 다시 바꿔 주세요.'); $('maker').close(); sel=job.k; return put(m,`${n} 크기를 ${w}×${h}cm로 바꿨어요.`); }
  if(job.kind==='own'){ Object.assign(db.own[job.k],spec); $('maker').close(); return render(`${josa(n,'을','를')} 고쳤어요. 새로 놓는 것부터 적용돼요.`); }
  const own={...spec,c:ITEMS[t].c,x:0,y:0,r:0}; db.own.push(own); $('maker').close(); add({...own}); };

/* 퀴즈 */
$('quiz').onclick=()=>{ if(S.asked.length>=3) return; const rest=QUIZ.map((_,k)=>k).filter(k=>!S.asked.includes(k)), k=rest[Math.random()*rest.length|0],[q,o,why]=QUIZ[k]; S.asked.push(k); save();
  const mix=o.map((t,n)=>[Math.random(),t,n]).sort((a,b)=>a[0]-b[0]); $('q').textContent=q; $('why').textContent=''; $('shut').hidden=true; $('opts').innerHTML=mix.map(([,t,n])=>`<button data-n="${n}">${t}</button>`).join('');
  $('opts').onclick=e=>{ const b=e.target.closest('button'); if(!b||b.disabled) return; const ok=b.dataset.n==='0'; for(const x of $('opts').children){ x.disabled=true; if(x.dataset.n==='0') x.className='right'; } if(ok) S.bonus+=5; else b.className='wrong';
    $('why').textContent=(ok?'정답! 5만 원을 받았어요. ':'아쉬워요. ')+why; $('shut').hidden=false; $('shut').focus(); render(ok?'예산이 5만 원 늘었어요.':'다음 문제에 다시 도전해 보세요.'); }; $('ask').showModal(); };
$('ask').addEventListener('close',()=>render()); $('shut').onclick=()=>$('ask').close();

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
  $('checks').innerHTML=list.map(([ok,t])=>`<li class="${ok?'':'no'}"><b>${ok?'좋음':'확인'}</b><span>${esc(t)}</span></li>`).join(''); $('sRows').innerHTML=rows().map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join(''); $('sCopy').textContent='배치표 복사'; save(); show('sheet'); }
$('sCopy').onclick=async()=>{ try{ await navigator.clipboard.writeText(`${S.name} 배치표 (${R().W}×${R().H}cm)\n`+rows().map(r=>`${r[0]}: ${r[1]}cm, 왼쪽 벽에서 ${r[2]}, 위쪽 벽에서 ${r[3]}`).join('\n')); $('sCopy').textContent='복사했어요'; }catch{ $('sCopy').textContent='복사할 수 없어요'; } };

$('goPrac').onclick=$('other').onclick=pick; $('goMine').onclick=$('toMine').onclick=hub; $('home').onclick=()=>mine()?hub():pick(); document.querySelectorAll('.back').forEach(b=>b.onclick=start);
$('resume').onclick=()=>{ M='prac'; S=db.prac; play('지난번에 연습하던 방이에요.'); }; $('struct').onclick=()=>edit(); $('done').onclick=finish; $('again').onclick=()=>play('마음에 들 때까지 고쳐 보세요.'); $('sBack').onclick=()=>play('이어서 꾸며 보세요.');

addEventListener('hashchange',()=>{ if(/^#booth/.test(location.hash)||BOOTH) location.reload(); });
/* 이미지로 저장: 지금 보기 방식 그대로 그려서 그림 파일로 만든다 */
let shotFile=null;
async function shoot(){ const e=judge(), svg=document.createElementNS('http://www.w3.org/2000/svg','svg'); svg.id='shotx'; draw(svg,R(),S,{mode:db.view[M]}); const [,,w,h]=svg.getAttribute('viewBox').split(' ').map(Number), z=Math.min(960/w,1010/h), title=mine()?S.name:e.type[0], under=mine()?`${R().W}×${R().H}cm, ${pc(R())}`:R().name;
  for(const [k,v] of [['width',w*z],['height',h*z],['font-family',"'IBM Plex Sans KR','Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR','Noto Sans CJK KR',sans-serif"],['font-weight',600]]) svg.setAttribute(k,v);
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg).replaceAll('var(--bg)','#2447b8')],{type:'image/svg+xml'})), im=new Image(); im.src=url; await im.decode(); try{ await Promise.all([document.fonts.load('76px "Do Hyeon"',title+'나의 자취방'),document.fonts.load('34px "IBM Plex Sans KR"',under)]); }catch{}
  const cv=document.createElement('canvas'); cv.width=1080; cv.height=1350; const c=cv.getContext('2d'); c.fillStyle='#2447b8'; c.fillRect(0,0,1080,1350); c.fillStyle='#3557c4'; for(let k=0;k<1350;k+=54){ c.fillRect(0,k,1080,2); c.fillRect(k,0,2,1350); }
  c.drawImage(im,(1080-w*z)/2,50+(1010-h*z)/2,w*z,h*z); URL.revokeObjectURL(url); c.textAlign='center'; const say=(t,y,px,f,col)=>{ c.font=`${px}px ${f}`; c.fillStyle=col; c.fillText(t,540,y,1000); }; say(title,1165,76,'"Do Hyeon","IBM Plex Sans KR",sans-serif','#ffd43b'); say(under,1222,34,'"IBM Plex Sans KR",sans-serif','#fff'); say('나의 자취방',1305,30,'"Do Hyeon","IBM Plex Sans KR",sans-serif','#cfdcff');
  const blob=await new Promise(f=>cv.toBlob(f,'image/png')); shotFile=new File([blob],`${title.replace(/[\\/:*?"<>|]/g,'')}.png`,{type:'image/png'}); if($('snPic').src) URL.revokeObjectURL($('snPic').src); $('snPic').src=URL.createObjectURL(shotFile); $('snap').showModal(); }
document.querySelectorAll('.shoot').forEach(b=>b.onclick=async()=>{ b.disabled=true; try{ await shoot(); }catch{ b.textContent='그림을 만들지 못했어요'; } b.disabled=false; });
$('snNo').onclick=()=>$('snap').close(); $('snGo').onclick=async()=>{ if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[shotFile]})){ try{ await navigator.share({files:[shotFile]}); return; }catch(e){ if(e.name==='AbortError') return; } } const a=document.createElement('a'); a.href=$('snPic').src; a.download=shotFile.name; a.click(); };

const boot=d=>{ if(d?.db) take(d.db); if(BOOTH&&(ADMIN||!db.nick)) return booth(); start(); if(!d||!['pick','hub','edit','play','result','sheet'].includes(d.page)) return; if(d.page==='pick') return pick(); if(d.page==='hub') return hub(); M=d.M==='mine'?'mine':'prac'; S=mine()?db.rooms.find(r=>r.id===d.sid):db.prac; if(!S) return; if(d.page==='edit'&&mine()) edit(); else if(d.page==='play') play('이어서 꾸며 보세요.'); else finish(); };
window.claude?.hot?.snapshot?.(()=>({db,M,page,sid:S?.id}));
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data);
}
