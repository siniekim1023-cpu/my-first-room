// 화면과 무관한 계산: 자리 판정, 동선(폭 60cm로 걸어갈 수 있는 곳), 방 점검
const def=i=>ITEMS[i.t], label=i=>i.n||def(i).n, tall=i=>(i.z||def(i).z)>=120&&!def(i).thin;
const size=i=>i.r%2?[i.h,i.w]:[i.w,i.h];
const rect=i=>{ const [w,h]=i.t?size(i):[i.w,i.h]; return {x:i.x,y:i.y,w,h}; };
const cross=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;
const hit=(a,b)=>cross(rect(a),rect(b));
const pyeong=R=>((floorArea(R)-R.blocks.filter(b=>b.k==='wall').reduce((a,b)=>a+b.w*b.h,0))/33058).toFixed(1);

for(const r of ROOMS){ Object.assign(r,carve({...r,outs:r.outs.map(([x,y])=>({x,y}))})); r.outs=pin(r,r.outs); r.name=`${pyeong(r)}평 ${r.n}`; }
// 좌우를 뒤집은 같은 구조. 랜덤으로 나올 때 두 배로 다양해진다
const mirror=r=>({...r,...(r.poly&&{poly:[...r.poly].reverse().map(([x,y])=>[r.W-x,y])}),outs:r.outs.map(p=>({...p,x:r.W-p.x})),opens:r.opens.map(o=>r.poly?{...o,side:(2*r.poly.length-2-o.side)%r.poly.length,pos:Math.round(walls(r)[o.side].len-o.pos-o.len)}:o.side%2?{...o,side:4-o.side}:{...o,pos:r.W-o.pos-o.len}),
  blocks:r.blocks.map(b=>({...b,x:r.W-b.x-b.w,...(b.k!=='bath'?{}:b.side%2?{side:4-b.side}:{pos:b.w-b.pos-b.len})})),fixed:r.fixed.map(f=>({...f,x:r.W-f.x-rect(f).w,r:f.r%2?4-f.r:f.r}))});

function canPlace(R,items,it,skip){
  const a=rect(it), under=!!def(it).under;
  if(!inside(R,a)) return false;
  if(R.blocks.some(b=>cross(a,rect(b)))||R.fixed.some(f=>cross(a,rect(f)))) return false;
  return !items.some((o,k)=>k!==skip&&!!def(o).under===under&&cross(a,rect(o)));
}
// 원하는 자리에서 가장 가까운 빈자리
function nearest(R,items,it,skip,far=120){
  const [w,h]=size(it), fit=(x,y)=>({...it,x:Math.max(0,Math.min(R.W-w,x)),y:Math.max(0,Math.min(R.H-h,y))});
  for(let q=0;q<=far;q+=10) for(let a=-q;a<=q;a+=10) for(let b=-q;b<=q;b+=Math.abs(a)===q?10:2*q||10){ const m=fit(it.x+a,it.y+b); if(canPlace(R,items,m,skip)) return m; }
  return null;
}
const G=5, BODY=60/G, cell=v=>Math.round(v/G);
const cells=i=>{ const a=rect(i); return [cell(a.x),cell(a.y),cell(a.x+a.w),cell(a.y+a.h)]; };
function walk(R,items){
  const nx=cell(R.W), ny=cell(R.H), solid=outCells(R,nx,ny), away=solid.reduce((a,v)=>a+v,0), N=nx+1;
  for(const i of [...R.blocks,...R.fixed,...items.filter(i=>!def(i).under)]){ const [a,b,c,d]=cells(i); for(let y=b;y<Math.min(d,ny);y++) solid.fill(1,y*nx+a,y*nx+Math.min(c,nx)); }
  const sum=new Int32Array(N*(ny+1));
  for(let y=0;y<ny;y++) for(let x=0;x<nx;x++) sum[(y+1)*N+x+1]=solid[y*nx+x]+sum[y*N+x+1]+sum[(y+1)*N+x]-sum[y*N+x];
  const fit=(x,y)=>x>=0&&y>=0&&x+BODY<=nx&&y+BODY<=ny&&!(sum[(y+BODY)*N+x+BODY]-sum[y*N+x+BODY]-sum[(y+BODY)*N+x]+sum[y*N+x]);
  const seen=new Uint8Array(nx*ny), q=[], add=(x,y)=>{ if(fit(x,y)&&!seen[y*nx+x]){ seen[y*nx+x]=1; q.push(x,y); } };
  // 문 안쪽에 바짝 선 자리에서 출발한다
  for(const o of R.opens) if(o.k==='door'){ const w=walls(R)[o.side], flat=Math.abs(w.u[0]*w.u[1])<.001, half=30*(Math.abs(w.u[0])+Math.abs(w.u[1])), edge=Math.min(half,o.len/2)-(flat?2.5:8); for(let y=0;y<=ny-BODY;y++) for(let x=0;x<=nx-BODY;x++){ const X=x*G+30-w.a[0],Y=y*G+30-w.a[1], d=X*w.n[0]+Y*w.n[1]-half, t=X*w.u[0]+Y*w.u[1]; if(Math.abs(d)<(flat?2.5:8)&&t>o.pos+edge&&t<o.pos+o.len-edge) add(x,y); } }
  while(q.length){ const y=q.pop(),x=q.pop(); add(x+1,y);add(x-1,y);add(x,y+1);add(x,y-1); }
  const D=new Int32Array(N*(ny+1)), go=new Uint8Array(nx*ny);
  for(let y=0;y<ny;y++) for(let x=0;x<nx;x++) if(seen[y*nx+x]){ D[y*N+x]++;D[y*N+x+BODY]--;D[(y+BODY)*N+x]--;D[(y+BODY)*N+x+BODY]++; }
  for(let y=0;y<ny;y++) for(let x=0;x<nx;x++){ D[y*N+x]+=(x?D[y*N+x-1]:0)+(y?D[(y-1)*N+x]:0)-(x&&y?D[(y-1)*N+x-1]:0); go[y*nx+x]=D[y*N+x]>0; }
  return {nx,ny,solid,go,away};
}
function openFloor({nx,ny,solid}){ // 가장 넓은 빈 직사각형. 줄마다 위로 비어 있는 높이를 재고, 낮아질 때마다 그 높이의 네모를 잰다
  const col=new Int32Array(nx+1), at=new Int32Array(nx+1), up=new Int32Array(nx+1); let best={a:0,x:0,w:0,h:0};
  for(let y=0;y<ny;y++){ let n=0, row={a:0,x:0,w:0,h:0}; for(let x=0;x<nx;x++) col[x]=solid[y*nx+x]?0:col[x]+1;
    for(let x=0;x<=nx;x++){ let from=x; while(n&&up[n-1]>=col[x]){ n--; from=at[n]; const w=x-from, h=up[n]; if(w>=16&&h>=16&&(w*h>row.a||w*h===row.a&&(from<row.x||from===row.x&&w<row.w))) row={a:w*h,x:from,w,h}; } at[n]=from; up[n++]=col[x]; }
    if(row.a>best.a) best=row; }
  return {a:best.a,w:best.w*G,h:best.h*G};
}
const CORD=150; // 가전 전선 길이를 150cm쯤으로 본다
// 연습용 집의 가구값(만 원). 크기를 바꾸면 넓이만큼 값도 바뀐다. 커튼은 창문에 맞춰 달리므로 그대로
const cost=i=>{ const d=def(i); return !d.p?0:d.curtain?d.p:Math.max(1,Math.round(d.p*i.w*i.h/(d.w*d.h))); };
function evaluate(R,items,needs,budget=0){
  const W=walk(R,items), {nx,ny,solid,go}=W, on=(x,y)=>x>=0&&y>=0&&x<nx&&y<ny&&!!go[y*nx+x];
  const reach=([a,b,c,d],s)=>{ let n=0; if(s%2) for(let y=b;y<d;y++) n+=on(s===1?a-1:c,y); else for(let x=a;x<c;x++) n+=on(x,s===0?d:b-1); return n>=Math.min(BODY,s%2?d-b:c-a)-2; };
  const sides=i=>def(i).any?[0,1,2,3]:[i.r], usable=i=>sides(i).some(s=>reach(cells(i),s));
  const all=[...items,...R.fixed.filter(i=>def(i).cloth)], has=k=>all.filter(i=>def(i)[k]), sum=k=>all.reduce((a,i)=>a+(def(i)[k]||0),0);
  const zone=(i,s,d)=>{ const a=rect(i); return s===0?{...a,y:a.y+a.h,h:d}:s===2?{...a,y:a.y-d,h:d}:s===1?{...a,x:a.x-d,w:d}:{...a,x:a.x+a.w,w:d}; };
  const chairs=has('seat').filter(i=>i.t==='chair'&&usable(i)), linked=d=>chairs.some(c=>sides(d).some(s=>cross(zone(d,s,30),rect(c))));
  const desks=has('desk'), study=desks.some(linked), wins=R.opens.filter(o=>o.k==='win');
  const near=(o,d,r)=>hitQ(quad(R,o,d),r);

  const targets=R.fixed.map(i=>[label(i),usable(i),2]);
  for(const b of R.blocks) if(b.k==='bath'){ const s=b.side%2, z=s?{x:b.side===1?b.x:b.x+b.w,y:b.y+b.pos,w:0,h:b.len}:{x:b.x+b.pos,y:b.side===2?b.y:b.y+b.h,w:b.len,h:0};
    targets.push(['욕실 문',reach([cell(z.x),cell(z.y),cell(z.x+z.w),cell(z.y+z.h)],b.side),2]); }
  for(const i of items) if(!def(i).under&&!def(i).decor) targets.push([label(i),usable(i)||(def(i).desk&&linked(i)),1]);
  const blocked=go.includes(1)?[...new Set(targets.filter(t=>!t[1]).map(t=>t[0]))]:['현관'];
  const weight=targets.reduce((a,t)=>a+t[2],0), flowRate=weight?targets.reduce((a,t)=>a+(t[1]?t[2]:0),0)/weight:1;

  const bathArea=R.blocks.reduce((a,b)=>a+b.w*b.h,0)/G/G, total=nx*ny-W.away-bathArea, used=solid.reduce((a,v)=>a+v,0)-W.away-bathArea;
  const floor=openFloor(W), open=floor.a/total, store=sum('store'), seats=sum('seat');
  const area=floorArea(R)/1e4, want=Math.round(area/3*(needs.includes('pack')?1.3:needs.includes('cloth')||needs.includes('cook')?1:.5));
  const sinks=R.fixed.filter(i=>i.t==='sink');
  const meet={ sleep:has('sleep').length?1:0, study:study?1:desks.length?.5:0, cloth:has('cloth').length?1:0, eat:has('eat').length?1:desks.length?.5:0,
    cook:(has('cook').length?.5:0)+(sinks.some(usable)?.5:0), rest:has('rest').length?1:0, guest:Math.min(1,seats/2), pack:Math.min(1,store/want) };
  const rate=needs.reduce((a,k)=>a+meet[k],0)/needs.length;
  const shaded=wins.filter(o=>items.some(i=>tall(i)&&near(o,20,rect(i)))).length, light=wins.length?1-shaded/wins.length:0;
  const bright=desks.some(d=>wins.some(o=>near(o,120,rect(d)))), decor=new Set(has('decor').map(i=>i.t)).size;

  const plugs=R.outs?.length?items.filter(i=>def(i).pw).map(i=>[label(i),cord(R,i)]).filter(p=>p[1]):[], far=[...new Set(plugs.filter(p=>p[1].len>CORD).map(p=>p[0]))];

  const spent=items.reduce((a,i)=>a+cost(i),0), left=budget-spent, wantStudy=needs.includes('study');
  const wide=open>=.2, spare=budget>0&&left/budget>=.1, done=needs.filter(k=>meet[k]===1).map(k=>NEEDS[k][0]);
  const short=items.some(i=>def(i).sleep&&Math.max(i.w,i.h)<190), BED='침대 길이가 190cm보다 짧아요. 어른이 누우면 발이 나올 수 있어요.';
  const good=[
    done.length&&(done.length===needs.length?`나에게 필요한 것을 다 갖췄어요: ${done.join(', ')}`:`필요한 것 중에 챙긴 것: ${done.join(', ')}`),
    items.length&&!blocked.length&&'현관에서 모든 가구까지 60cm 통로로 편하게 갈 수 있어요.',
    wantStudy&&study&&bright&&'창가 책상이라 햇빛을 받으며 공부할 수 있어요.',
    light===1&&'창문을 가리는 가구가 없어서 방이 밝아요.',
    decor>=3&&'소품이 어우러져서 분위기가 살아 있어요.',
    plugs.length&&!far.length&&'전기 쓰는 가구가 모두 콘센트 가까이에 있어요.',
    wide&&`${floor.w}×${floor.h}cm의 넓은 빈 바닥이 있어요.`,
    spare&&`${left}만 원을 비상금으로 남겼어요.`,
  ].filter(Boolean).slice(0,4);
  // 앞의 숫자가 클수록 먼저 알려 준다
  const tips=[
    ...needs.map(k=>[meet[k]<1?(k==='sleep'?20:10-meet[k]):0,k==='study'&&desks.length?'의자를 책상 앞쪽에 붙이면 공부할 자리가 완성돼요.':NEEDS[k][1]]),
    [blocked.length?12:0,`${blocked.join(', ')} 앞이 좁아요. 60cm 통로를 남겨 주세요.`],
    [short?8:0,BED],
    [shaded?6:0,'키 큰 가구가 창문을 가려요. 옆으로 옮기면 방이 밝아져요.'],
    [far.length?5:0,`${far.join(', ')}에서 콘센트까지 멀어요. 옮기거나 멀티탭을 준비해 주세요.`],
    [wantStudy&&study&&!bright?4:0,'책상을 창가로 옮기면 햇빛을 받으며 공부할 수 있어요.'],
    [wide?0:4,'가구를 벽 쪽으로 모으면 넓은 빈 바닥이 생겨요.'],
    [budget&&!spare?3:0,'예산의 10%는 비상금으로 남겨 두는 게 좋아요.'],
    [needs.includes('pack')||store>=want?0:3,'수납이 조금 부족해요. 서랍장이나 책장을 벽 쪽에 더해 보세요.'],
    [decor?0:2,'조명, 화분, 러그 중 하나만 더해도 분위기가 달라져요.'],
  ].filter(t=>t[0]).sort((a,b)=>b[0]-a[0]).slice(0,3).map(t=>t[1]);

  const type = needs.includes('sleep')&&!meet.sleep ? ['아직 이사 중형','짐은 왔는데 잘 곳이 없어요. 오늘은 친구 집 신세를 져야겠네요.']
    : rate<.6 ? ['일단 살아보는형','부족한 건 살면서 채우는 스타일. 조금만 고치면 확 달라질 방이에요.']
    : blocked.length ? ['틈새 곡예형','옆으로 걸어야 하는 곳이 있어요. 유연성은 확실히 늘겠네요.']
    : needs.includes('guest')&&meet.guest===1 ? ['우리 집에 모여형','앉을 자리가 넉넉해서 친구들이 먼저 찾아올 방이에요.']
    : store>=want+3 ? ['수납 천재형','물건마다 제자리가 있어요. 어지를 틈이 없는 방이에요.']
    : needs.includes('cook')&&meet.cook===1 ? ['집밥 장인형','요리하고 먹는 길이 잘 이어져요. 배달 앱이 서운해하겠네요.']
    : decor>=3 ? ['홈카페 감성형','조명과 소품까지 챙겨서 오래 머물고 싶은 방이에요.']
    : needs.length<=2&&rate===1 ? ['꿀잠 전용형','필요한 것만 딱 놓았어요. 눕기까지 열 걸음도 안 걸려요.']
    : wantStudy&&study&&bright ? ['창가 작업실형','햇빛 드는 책상이 이 방의 주인공이에요.']
    : left/budget>=.3 ? ['현실 절약형','꼭 필요한 것만 골랐네요. 남은 돈으로 치킨이 몇 마리인가요.']
    : ['균형 생활형','나에게 필요한 것을 고르게 챙긴 방이에요.'];
  return {good,tips,type,blocked,walk:W,left,spent,meet,shaded,wins:wins.length,floor,plugs:plugs.length,far,short:short&&BED,free:Math.round((1-used/total)*100)};
}
