// 방 모양 계산. 방은 네모(W×H)가 기본이고, poly가 있으면 그 꼭짓점(시계 방향, cm)이 방 안쪽 벽이다
const MOST=2000; // 가로세로 한계(cm). 이보다 크면 동선 계산이 휴대폰에서 버벅인다
const outline=R=>R.poly||[[0,0],[R.W,0],[R.W,R.H],[0,R.H]];
const edgesOf=(m=>pts=>{ if(!m.has(pts)) m.set(pts,pts.map((a,k)=>{ const b=pts[(k+1)%pts.length], len=Math.hypot(b[0]-a[0],b[1]-a[1])||1, u=[(b[0]-a[0])/len,(b[1]-a[1])/len]; return {a,b,len,u,n:[-u[1],u[0]]}; })); return m.get(pts); })(new WeakMap());
// 문과 창문의 side가 가리키는 벽. u는 벽을 따라가는 방향, n은 방 안쪽 방향
function walls(R){ if(R.poly) return edgesOf(R.poly); const {W,H}=R;
  return [[[0,H],[W,H],[0,-1],W],[[0,0],[0,H],[1,0],H],[[0,0],[W,0],[0,1],W],[[W,0],[W,H],[-1,0],H]].map(([a,b,n,len])=>({a,b,len,n,u:[(b[0]-a[0])/len,(b[1]-a[1])/len]})); }
const along=(w,t,d=0)=>[w.a[0]+w.u[0]*t+w.n[0]*d,w.a[1]+w.u[1]*t+w.n[1]*d], at=(R,o,t,d)=>along(walls(R)[o.side],t,d), mid=(R,o)=>at(R,o,o.pos+o.len/2);
const quad=(R,o,d)=>[at(R,o,o.pos),at(R,o,o.pos+o.len),at(R,o,o.pos+o.len,d),at(R,o,o.pos,d)];
// 기울어진 네모(q)와 가구 네모(r)가 겹치는지
function hitQ(q,r){ const c=[[r.x,r.y],[r.x+r.w,r.y],[r.x+r.w,r.y+r.h],[r.x,r.y+r.h]], ax=[[1,0],[0,1],[q[1][0]-q[0][0],q[1][1]-q[0][1]],[q[3][0]-q[0][0],q[3][1]-q[0][1]]];
  return ax.every(([x,y])=>{ const l=Math.hypot(x,y)||1, f=p=>(p[0]*x+p[1]*y)/l, a=q.map(f), b=c.map(f); return Math.min(...a)<Math.max(...b)-.01&&Math.min(...b)<Math.max(...a)-.01; }); }
const twice=pts=>pts.reduce((s,p,k)=>{ const q=pts[(k+1)%pts.length]; return s+p[0]*q[1]-q[0]*p[1]; },0), floorArea=R=>twice(outline(R))/2;
const inPoly=(pts,x,y)=>{ let on=false; for(let i=0,j=pts.length-1;i<pts.length;j=i++){ const [a,b]=pts[i],[c,d]=pts[j]; if(b>y!==d>y&&x<(c-a)*(y-b)/(d-b)+a) on=!on; } return on; };
// 네모 안을 지나가는 벽이 없고 한가운데가 방 안이면 통째로 방 안에 있다
function inside(R,r){ if(!R.poly) return r.x>=0&&r.y>=0&&r.x+r.w<=R.W&&r.y+r.h<=R.H; const e=.02, L=r.x+e,T=r.y+e,X=r.x+r.w-e,Y=r.y+r.h-e;
  for(const {a,b} of edgesOf(R.poly)){ let lo=0,hi=1; const dx=b[0]-a[0],dy=b[1]-a[1]; for(const [p,q] of [[-dx,a[0]-L],[dx,X-a[0]],[-dy,a[1]-T],[dy,Y-a[1]]]){ if(!p){ if(q<0) hi=-1; } else if(p<0) lo=Math.max(lo,q/p); else hi=Math.min(hi,q/p); } if(lo<hi) return false; }
  return inPoly(R.poly,r.x+r.w/2,r.y+r.h/2); }

/* 모양 바꾸기 */
const sizeOf=pts=>[0,1].map(k=>{ const v=pts.map(p=>p[k]); return [Math.min(...v),Math.max(...v)]; });
function badShape(pts){ const E=edgesOf(pts), [X,Y]=sizeOf(pts), n=pts.length;
  if([X,Y].some(([a,b])=>!(b-a>=150&&b-a<=MOST))) return `방 크기는 150cm에서 ${MOST}cm 사이로 넣어 주세요.`;
  if(E.some(e=>e.len<19.5)) return '벽 하나는 20cm보다 길어야 해요.'; if(E.some((e,k)=>{ const f=E[(k+1)%n]; return e.u[0]*f.u[0]+e.u[1]*f.u[1]<-.96; })) return '모서리가 너무 뾰족해요.';
  const side=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
  const on=(p,q,r)=>!side(p,q,r)&&Math.min(p[0],q[0])<=r[0]&&r[0]<=Math.max(p[0],q[0])&&Math.min(p[1],q[1])<=r[1]&&r[1]<=Math.max(p[1],q[1]);
  for(let i=0;i<n;i++) for(let j=i+2;j<n;j++) if(!(i===0&&j===n-1)){ const {a,b}=E[i],{a:c,b:d}=E[j]; if(side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b)) return '벽끼리 엇갈려요.'; }
  return twice(pts)/2<20000?'방이 너무 좁아져요.':''; }
// 겹친 점과 일직선 위의 점을 없애고 시계 방향으로 맞춘다
function tidy(pts){ let l=pts.map(p=>p.map(Math.round)); if(twice(l)<0) l.reverse(); for(let again=true;again&&l.length>3;){ again=false; for(let k=0;k<l.length;k++){ const a=l[(k+l.length-1)%l.length],b=l[k],c=l[(k+1)%l.length], p=[b[0]-a[0],b[1]-a[1]],q=[c[0]-b[0],c[1]-b[1]], s=Math.hypot(...p)*Math.hypot(...q); if(!s||Math.abs(p[0]*q[1]-p[1]*q[0])/s<.012&&p[0]*q[0]+p[1]*q[1]>0){ l.splice(k,1); again=true; break; } } } return l; }
// 벽을 나란히 d만큼 민다. 양 끝은 옆 벽을 따라 미끄러진다
function moveWall(pts,k,d){ const E=edgesOf(pts), n=pts.length, w=E[k], go=(p,v)=>{ const s=v[0]*w.n[0]+v[1]*w.n[1]; return Math.abs(s)<.2?[p[0]+w.n[0]*d,p[1]+w.n[1]*d]:[p[0]+v[0]*d/s,p[1]+v[1]*d/s]; };
  return pts.map((p,i)=>i===k?go(p,E[(k+n-1)%n].u):i===(k+1)%n?go(p,E[(k+1)%n].u):p); }
const wallLength=(pts,k,v)=>{ const E=edgesOf(pts), m=(k+1)%pts.length, w=E[k]; return moveWall(pts,m,(v-w.len)*(w.u[0]*E[m].n[0]+w.u[1]*E[m].n[1])); };
// 벽 가운데를 꺾어서 뒤쪽 절반을 안(또는 밖)으로 민다
function bend(pts,k){ const w=edgesOf(pts)[k]; for(const d of [60,-60,30,-30]){ const m=along(w,w.len/2), l=moveWall(pts,k,d), b=l[(k+1)%pts.length], n=[...pts]; n[(k+1)%pts.length]=b; n.splice(k+1,0,m,along(w,w.len/2,d)); if(!badShape(tidy(n))) return tidy(n); } return null; }
function chop(pts,k){ const E=edgesOf(pts), n=pts.length, a=E[(k+n-1)%n], b=E[k], d=Math.min(60,a.len*.45,b.len*.45); return pts.flatMap((p,i)=>i===k?[along(a,a.len-d),along(b,d)]:[p]); }
const SHAPES={ box:['네모',[[0,0],[1,0],[1,1],[0,1]]], ell:['ㄱ자',[[.4,0],[1,0],[1,1],[0,1],[0,.35],[.4,.35]]], tee:['볼록',[[.25,0],[.75,0],[.75,.3],[1,.3],[1,1],[0,1],[0,.3],[.25,.3]]], cup:['오목',[[0,0],[.35,0],[.35,.3],[.65,.3],[.65,0],[1,0],[1,1],[0,1]]], cut:['사선',[[0,0],[.6,0],[1,.35],[1,1],[0,1]]] };
const shapeOf=(key,turn,W,H)=>{ let l=SHAPES[key][1]; for(let k=0;k<turn%4;k++) l=l.map(([x,y])=>[1-y,x]); return l.map(p=>p.map((v,k)=>{ const s=[W,H][k]; return v===0?0:v===1?s:Math.round(v*s/5)*5; })); };

// 문이나 창문을 점 c에서 가장 가까운 벽에 단다
function seat(R,o,c){ const least=o.k==='door'?60:20, ok=q=>!R.opens.some(p=>p.side===q.side&&q.pos<p.pos+p.len&&p.pos<q.pos+q.len)&&!R.blocks.some(b=>hitQ(quad(R,q,5),rect(b)))&&!(o.k==='door'&&R.fixed.some(f=>hitQ(quad(R,q,5),rect(f))));
  const near=walls(R).map((w,side)=>{ const t=(c[0]-w.a[0])*w.u[0]+(c[1]-w.a[1])*w.u[1], p=along(w,Math.max(0,Math.min(w.len,t))); return {w,side,t,d:Math.hypot(p[0]-c[0],p[1]-c[1])}; }).sort((a,b)=>a.d-b.d);
  for(const {w,side,t} of near) for(const len of new Set([o.len,90,60,40])){ if(len>o.len||len<least||len>w.len) continue; for(let q=0;q<=w.len;q+=10) for(const s of q?[q,-q]:[0]){ const pos=Math.round(t-len/2+s), m={...o,side,len,pos:Math.max(0,Math.min(Math.floor(w.len-len),pos))}; if(ok(m)) return m; } } return null; }
// 콘센트를 가장 가까운 벽면(욕실 벽과 기둥도)에 붙인다. 문 자리와 가려진 면은 피한다
function stick(R,p){ const solid=R.blocks.map(rect), pts=outline(R); let best=null;
  const sides=[...walls(R).map((w,k)=>({...w,doors:R.opens.filter(o=>o.k==='door'&&o.side===k)})),...solid.flatMap(b=>edgesOf([[b.x,b.y],[b.x,b.y+b.h],[b.x+b.w,b.y+b.h],[b.x+b.w,b.y]]).map(w=>({...w,doors:[]})))];
  for(const w of sides){ if(w.len<10) continue; const t=Math.round(((p.x-w.a[0])*w.u[0]+(p.y-w.a[1])*w.u[1])/5)*5; for(let q=0;q<=200;q+=5){ let hit=false; for(const s of q?[t+q,t-q]:[t]){ const v=Math.max(5,Math.min(w.len-5,s)), [x,y]=along(w,v), [a,b]=along(w,v,4), d=Math.hypot(x-p.x,y-p.y);
      if(best&&d>=best.d-.01||!inPoly(pts,a,b)||solid.some(r=>a>r.x&&a<r.x+r.w&&b>r.y&&b<r.y+r.h)||w.doors.some(o=>v>o.pos-5&&v<o.pos+o.len+5)) continue; best={d,x:Math.round(x),y:Math.round(y),n:w.n}; hit=true; } if(hit) break; } }
  return best&&{x:best.x,y:best.y,n:best.n}; }
const pin=(R,l)=>l.map(p=>stick(R,p)).filter(Boolean).map(({x,y})=>({x,y}));

// 모양이 바뀐 방에 문, 창문, 욕실, 붙박이, 콘센트를 다시 앉힌다. push={k,d}: 그 벽에 붙어 있던 것은 벽을 따라 움직인다
function refit(was,pts,push,raw){ const lost=[], w=push&&edgesOf(outline(was))[push.k], next=raw?pts:tidy(pts), [[sx,X],[sy,Y]]=raw?[[0,was.W],[0,was.H]]:sizeOf(next), poly=next.map(p=>[p[0]-sx,p[1]-sy]);
  const reach=(x,y)=>[(x-w.a[0])*w.n[0]+(y-w.a[1])*w.n[1],(x-w.a[0])*w.u[0]+(y-w.a[1])*w.u[1]], move=(x,y)=>[x+(push?.d[0]||0)-sx,y+(push?.d[1]||0)-sy], stay=(x,y)=>[x-sx,y-sy];
  const onWall=(x,y)=>{ if(!w) return false; const [d,t]=reach(x,y); return Math.abs(d)<1.5&&t>-1&&t<w.len+1; }, leans=a=>{ if(!w) return false; const c=[[a.x,a.y],[a.x+a.w,a.y],[a.x,a.y+a.h],[a.x+a.w,a.y+a.h]].map(p=>reach(...p)); return Math.abs(Math.min(...c.map(v=>v[0])))<1.5&&Math.min(...c.map(v=>v[1]))<w.len-1&&Math.max(...c.map(v=>v[1]))>1; };
  const R={W:X-sx,H:Y-sy,poly,opens:[],blocks:[],fixed:[],outs:[]}; if(!raw&&poly.length===4&&edgesOf(poly).every(e=>Math.abs(e.u[0]*e.u[1])<.001)) delete R.poly;
  for(const o of was.opens){ const c=mid(was,o), m=seat(R,o,(onWall(...c)?move:stay)(...c)); m?R.opens.push(m):lost.push(o.k==='door'?'문':'창문'); }
  if(!R.opens.some(o=>o.k==='door')){ const m=seat(R,{k:'door',len:90},[R.W/2,R.H]); if(m) R.opens.push(m); }
  const ok=a=>inside(R,a)&&![...R.blocks,...R.fixed].some(b=>cross(a,rect(b)))&&!R.opens.some(o=>hitQ(quad(R,o,5),a));
  for(const [key,l] of [['blocks',was.blocks],['fixed',was.fixed]]) for(const b of l){ const a=rect(b), [x,y]=(leans(a)?move:stay)(b.x,b.y); let hit=null; for(let q=0;q<=300&&!hit;q+=5) for(let i=-q;i<=q&&!hit;i+=5) for(let j=-q;j<=q;j+=Math.abs(i)===q?5:2*q||5) if(ok({...a,x:Math.round(x)+i,y:Math.round(y)+j})){ hit={...b,x:Math.round(x)+i,y:Math.round(y)+j}; break; } hit?R[key].push(hit):lost.push(b.t?ITEMS[b.t].n:b.k==='bath'?'욕실':'벽·기둥'); }
  R.outs=pin(R,(was.outs||[]).map(p=>{ const [x,y]=(onWall(p.x,p.y)?move:stay)(p.x,p.y); return {x,y}; })); if(was.pic) R.pic={...was.pic,x:was.pic.x-sx,y:was.pic.y-sy}; return {room:R,lost}; }

// 예전 방식(구석을 큰 벽 덩어리로 덮은 ㄱ자 방)을 진짜 모양으로 바꾼다
function carve(r){ if(r.poly) return r; const {W,H}=r, big=r.blocks.filter(b=>b.k==='wall'&&b.w>=60&&b.h>=60&&(b.x===0||b.x+b.w===W)&&(b.y===0||b.y+b.h===H)); if(!big.length) return r;
  const of=(x,y)=>big.find(b=>(x?b.x+b.w===W:b.x===0)&&(y?b.y+b.h===H:b.y===0)), pts=[]; for(const [x,y] of [[0,0],[1,0],[1,1],[0,1]]){ const b=of(x,y), X=x*W,Y=y*H; if(!b){ pts.push([X,Y]); continue; } const p=[x?b.x:b.w,Y], q=[X,y?b.y:b.h], m=[p[0],q[1]]; pts.push(...(x===y?[q,m,p]:[p,m,q])); }
  if(badShape(pts)) return r; return {...r,...refit({...r,blocks:r.blocks.filter(b=>!big.includes(b))},pts).room}; }

/* 전선: 콘센트에서 벽을 뚫지 않고 바닥을 따라간 거리. 5cm 칸으로 잰다 */
const cordMap=(m=>R=>{ if(!m.has(R)) m.set(R,spread(R)); return m.get(R); })(new WeakMap());
function spread(R){ const nx=cell(R.W),ny=cell(R.H), dist=new Int32Array(nx*ny).fill(-1), shut=outCells(R,nx,ny), q=[]; for(const b of R.blocks){ const [a,t,c,d]=cells(b); for(let y=t;y<d;y++) for(let x=a;x<c;x++) shut[y*nx+x]=1; }
  for(const p of R.outs||[]){ const s=stick(R,p); if(!s) continue; const x=Math.floor((s.x+s.n[0]*2.5)/G),y=Math.floor((s.y+s.n[1]*2.5)/G); if(x>=0&&y>=0&&x<nx&&y<ny&&dist[y*nx+x]<0){ dist[y*nx+x]=0; q.push(x,y); } }
  for(let k=0;k<q.length;k+=2){ const x=q[k],y=q[k+1]; for(const [a,b] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]) if(a>=0&&b>=0&&a<nx&&b<ny&&!shut[b*nx+a]&&dist[b*nx+a]<0){ dist[b*nx+a]=dist[y*nx+x]+1; q.push(a,b); } } return {nx,ny,dist}; }
function outCells(R,nx,ny){ const o=new Uint8Array(nx*ny); if(R.poly) for(let y=0;y<ny;y++) for(let x=0;x<nx;x++) if(!inPoly(R.poly,(x+.5)*G,(y+.5)*G)) o[y*nx+x]=1; return o; }
function cord(R,i){ const {nx,ny,dist}=cordMap(R), [a,b,c,d]=cells(i), D=(x,y)=>x>=0&&y>=0&&x<nx&&y<ny?dist[y*nx+x]:-1; let m=1e9,x=0,y=0; for(let v=b;v<d;v++) for(let u=a;u<c;u++){ const k=D(u,v); if(k>=0&&k<m){ m=k; x=u; y=v; } } if(m===1e9) return null;
  const path=[[x,y]]; for(let k=m,last=0;k>0;k--){ const l=[[1,0],[-1,0],[0,1],[0,-1]], go=[l[last],...l].find(([p,q])=>D(x+p,y+q)===k-1); last=l.findIndex(v=>v[0]===go[0]&&v[1]===go[1]); x+=go[0]; y+=go[1]; path.push([x,y]); } return {len:m*G,path:path.map(p=>p.map(v=>(v+.5)*G))}; }
