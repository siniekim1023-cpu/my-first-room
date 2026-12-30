// 방 그리기: 일러스트(art)와 평면도(plan). 좌표는 cm, 일러스트 가구만 1/3 크기로 그려 3배로 키운다
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const box=(x,y,w,h,f,r=1.5,more='')=>`<rect x="${x}" y="${y}" width="${Math.max(0,w)}" height="${Math.max(0,h)}" rx="${r}" fill="${f}" ${more}/>`;
const circ=(x,y,r,f,more='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${more}/>`;
const reps=(n,f)=>[...Array(Math.max(0,n|0))].map((_,k)=>f(k)).join('');
const WOOD='#c98d4f', DARK='#8f5f30', INK='#2b2622', RED='#e5383b';

const HEART='M.5 .97C.12 .66 0 .47 0 .28C0 .11 .13 .02 .26 .02C.37 .02 .46 .09 .5 .19C.54 .09 .63 .02 .74 .02C.87 .02 1 .11 1 .28C1 .47 .88 .66 .5 .97z';
function art(t,c,W,H){
  const w=W/3,h=H/3,sh='#2b262222',base=(f,r=2)=>box(.6,.6,w-1.2,h-1.2,f,r);
  const doors=n=>reps(n-1,k=>box(w*(k+1)/n-.3,1,.6,h-2,sh,0))+reps(n,k=>box(w*(k+.5)/n-2,h-2.2,4,1.2,DARK,.6));
  const pillows=(y,ph)=>w>46?box(4,y,w/2-6,ph,'#e8ecf7',3)+box(w/2+2,y,w/2-6,ph,'#e8ecf7',3):box(4,y,w-8,ph,'#e8ecf7',3);
  const plate=(x,y,f)=>circ(x,y,4.4,'#fff')+circ(x,y,2.6,f);
  switch(t){
    case 'bed': case 'queen': return base(WOOD)+box(2,3,w-4,h-5,'#fff')+pillows(5,11)+box(2,20,w-4,h-22,c)+box(2,20,w-4,6,'#ffffff66',1)+box(w/2-.4,28,.8,h-31,sh,0);
    case 'mat': return base('#fff',3)+pillows(3,10)+box(.6,17,w-1.2,h-17.6,c,3)+box(1,h*.5,w-2,.8,sh,0)+box(1,h*.75,w-2,.8,sh,0);
    case 'bunk': return base(DARK)+box(3,3,w-6,h-6,c)+box(5,5,w-10,11,'#fff',3)+box(3,22,w-6,h-25,'#6f9ceb')+reps(4,k=>box(w-5,30+k*8,5,2,WOOD,.5));
    case 'night': return base(c)+box(2.2,2.2,w-4.4,h-5.6,'#ffffff33',1.2)+box(w/2-2,h-2.2,4,1.2,DARK,.6);
    case 'desk': case 'sdesk': return base(WOOD)+box(2,2,w-4,h-4,c)+box(w/2-7,3,14,3,INK,.8)+box(w/2-6,h/2,12,4,'#aeb8d8',1);
    case 'vanity': return base(c)+box(w/2-7,1.4,14,3,'#cfe6f7',1)+box(w/2-2,h-2.2,4,1.2,DARK,.6);
    case 'chair': return box(w*.15,h*.2,w*.7,h*.7,c,5)+box(w*.17,h*.07,w*.66,h*.25,c,2.5)+box(w*.17,h*.07,w*.66,h*.25,'#2b262233',2.5);
    case 'table': return base(c,3)+box(2.4,2.4,w-4.8,h-4.8,'#ffffff33',2)+box(w/2-.4,1,.8,h-2,sh,0);
    case 'rtable': return `<ellipse cx="${w/2}" cy="${h/2}" rx="${w/2-.6}" ry="${h/2-.6}" fill="${c}"/><ellipse cx="${w/2}" cy="${h/2}" rx="${w/2-3}" ry="${h/2-3}" fill="#ffffff33"/>`;
    case 'sofa': return base(c,5)+box(2,2,w-4,8,sh,3)+box(2,8,6,h-11,sh,3)+box(w-8,8,6,h-11,sh,3)+box(w/2-.4,10,.8,h-13,sh,0);
    case 'bean': return `<path d="M${w*.5} 1C${w*.85} 1 ${w-1} ${h*.35} ${w-1.5} ${h*.65}S${w*.75} ${h-1} ${w*.5} ${h-1}S1 ${h*.95} 1.5 ${h*.62}S${w*.15} 1 ${w*.5} 1z" fill="${c}"/><ellipse cx="${w/2}" cy="${h*.62}" rx="${w*.27}" ry="${h*.22}" fill="${sh}"/>`;
    case 'tv': return base(c)+box(w*.12,h*.25,w*.76,2.6,INK,.8)+box(w*.12,h*.25+2.6,w*.76,1,'#6f9ceb',.4);
    case 'dry': return reps(5,k=>box(2,2+k*(h-4)/4.6,w-4,.8,'#6b7699',0))+box(1,1,1.4,h-2,'#6b7699')+box(w-2.4,1,1.4,h-2,'#6b7699')+box(5,3,8,h*.6,'#fff',1)+box(16,3,9,h*.5,'#6f9ceb',1);
    case 'ward': case 'closet': return base(c)+doors(Math.max(2,Math.round(w/18)));
    case 'draw': return base(c)+doors(3);
    case 'book': return base(WOOD)+reps((w-3)/2.4,k=>box(2+k*2.4,2,1.9,h*.6,COLORS[(k*2+1)%6],.3))+box(.6,h-1.7,w-1.2,1.1,c,.5);
    case 'rack': return base(c)+box(3,2.5,9,h-6,INK,1)+box(4,3.5,5.5,h-8,'#6b7699',.6)+box(w/2-.3,1,.6,h-2,sh,0);
    case 'hang': return box(1,h/2-.6,w-2,1.2,INK)+reps((w-5)/3.7,k=>box(4+k*3.7,1.2,2.6,h-2.4,k%3?COLORS[(k+1)%6]:c,1));
    case 'rug': return base(c,2)+box(3,3,w-6,h-6,'#ffffff33',1);
    case 'rrug': return [[.5,c,1],[.44,'#ffffff',.2]].map(([r,f,o])=>`<ellipse cx="${w/2}" cy="${h/2}" rx="${w*r}" ry="${h*r}" fill="${f}" opacity="${o}"/>`).join('');
    case 'lamp': return circ(w/2,h/2,Math.min(w,h)*.9,'#ffe99a55')+circ(w/2,h/2,Math.min(w,h)*.4,c)+circ(w/2,h/2,Math.min(w,h)*.16,'#fff');
    case 'plant': return `<g transform="scale(${w/10} ${h/10})">`+circ(5,5,3,'#ef7f5a')+reps(6,k=>`<ellipse cx="5" cy="2.2" rx="1.7" ry="2.9" fill="${k%2?'#4f9d6c':'#7cc09a'}" transform="rotate(${k*60} 5 5)"/>`)+'</g>';
    case 'mirror': return box(.6,h*.2,w-1.2,h*.5,WOOD)+box(2,h*.34,w-4,h*.24,'#cfe6f7',1);
    case 'curtain': case 'lace': { const m=Math.max(2,Math.round(w*.3/3)), q=w*.3/m, fold=x=>reps(m,k=>box(x+k*q,.2+(k%2)*.7,q+.3,h-.9,c,Math.min(q/2,1.4))+(t==='lace'?circ(x+(k+.5)*q,h-.6+(k%2)*.3,.75,'#fff'):box(x+k*q+q*.6,.4+(k%2)*.7,q*.25,h-1.3,sh,.3))); return box(0,h/2-.4,w,.8,DARK,.4)+circ(.6,h/2,.9,DARK)+circ(w-.6,h/2,.9,DARK)+fold(.8)+fold(w*.7-.8); }
    case 'cat': return `<g transform="scale(${w/16} ${h/16})">`+circ(8,8,7.6,c)+circ(8,8,5.8,'#ffffff80')+`<path d="M4.2 8.6a4 3.6 0 1 1 7.6 1.4c-.8 1.9-3.4 2.4-5.4 1.7" fill="#ef9f5a"/><path d="M11.8 10c-.8 2.4-4.6 3-6.6 1.2" fill="none" stroke="#d97f3a" stroke-width="1.5" stroke-linecap="round"/><path d="M4 7.2l-.5-2.9 2 1.1zM7.2 5.6l1-2.5 1.2 2.1z" fill="#ef9f5a"/>`+circ(6,7.4,2.6,'#f5b06e')+`<path d="M4.6 7.3q.5.6 1 0M6.7 7.3q.5.6 1 0" stroke="${INK}" stroke-width=".4" fill="none"/>`+'</g>';
    case 'moon': return circ(w/2,h/2,Math.min(w,h)*.85,'#ffe99a55')+`<g transform="scale(${w/13} ${h/13})">`+circ(6.5,6.5,5.6,INK)+`<path d="M8.6 2.2a4.6 4.6 0 1 0 2 6.6a3.9 3.9 0 0 1-2-6.6z" fill="${c}"/>`+circ(9.4,4.8,.55,'#fff')+circ(10.4,6.6,.35,'#fff')+'</g>';
    case 'heart': return `<g transform="scale(${w} ${h})"><path d="${HEART}" fill="${c}"/><g transform="translate(.12 .11) scale(.76)"><path d="${HEART}" fill="none" stroke="#ffffffb0" stroke-width=".035"/></g></g>`;
    case 'wave': return `<path d="M1 ${h*.5}${reps(5,k=>`q${(w-2)/10} ${k%2?h*.42:-h*.42} ${(w-2)/5} 0`)}V${h*.75}H1z" fill="${c}"/>`+box(w*.12,h*.5,w*.76,h*.18,'#cfe6f7',.8);
    case 'petal': return `<g transform="scale(${w/26} ${h/26})">`+reps(6,k=>`<ellipse cx="13" cy="6" rx="5.6" ry="6" fill="${c}" transform="rotate(${k*60} 13 13)"/>`)+circ(13,13,6.6,'#ffffff66')+circ(13,13,2.4,'#f2c14e')+plate(8,10.5,'#7cc09a')+'</g>';
    case 'shell': return `<path d="M${w/2} ${h-1.5}C${w*.2} ${h-2} -.5 ${h*.62} 1 ${h*.34}C2 ${h*.08} ${w*.25} 0 ${w/2} 1C${w*.75} 0 ${w-2} ${h*.08} ${w-1} ${h*.34}C${w+.5} ${h*.62} ${w*.8} ${h-2} ${w/2} ${h-1.5}z" fill="${c}"/>`+reps(5,k=>`<path d="M${w/2} ${h-3}L${w*(.14+k*.18)} ${h*[.22,.1,.07,.1,.22][k]}" stroke="${sh}" stroke-width="1.1"/>`)+`<ellipse cx="${w/2}" cy="${h*.66}" rx="${w*.27}" ry="${h*.2}" fill="#ffffff88"/>`;
    case 'lp': return base(c)+circ(w*.34,h/2,Math.min(w*.3,h*.42),INK)+circ(w*.34,h/2,Math.min(w,h)*.16,'#ef7f5a')+circ(w*.34,h/2,.5,'#fff')+`<path d="M${w*.68} 2.4V${h*.55}L${w*.5} ${h*.7}" fill="none" stroke="#dfe3ee" stroke-width="1"/>`+box(w*.78,h*.25,w*.16,1.6,'#f2c14e',.6)+box(w*.78,h*.5,w*.16,1.6,'#7cc09a',.6);
    case 'cloud': return reps(5,k=>circ(w*(.12+k*.19),k%2?5.4:7,k%2?6.2:5.4,'#fff'))+box(.8,5,w-1.6,h-6,'#fff',6)+pillows(8,10)+box(2,22,w-4,h-24.4,c,5)+reps(3,k=>`<g transform="translate(${w*[.18,.56,.26][k]} ${h*[.46,.62,.8][k]})" fill="#ffffffb8"><circle cx="2" cy="2.4" r="2"/><circle cx="4.8" cy="1.6" r="2.6"/><circle cx="7.6" cy="2.5" r="1.9"/></g>`);
    case 'sink': return base('#dfe3ee')+box(4,4,Math.min(13,w*.36),h-9,'#9aa6c4')+circ(4+Math.min(13,w*.36)/2,h/2-.5,1.4,INK)+circ(w-13,h*.36,3,INK)+circ(w-6,h*.62,3,INK);
    case 'fridge': return base('#f7f8fc')+box(1,h-4.5,w-2,.8,'#9aa6c4',0)+box(3,h-3,5,1.3,'#6b7699',.6);
    case 'wash': return base('#f7f8fc')+circ(w/2,h/2,Math.min(w,h)*.32,'#9aa6c4')+circ(w/2,h/2,Math.min(w,h)*.24,'#cfe6f7')+box(3,h-2.8,5,1.2,'#6b7699',.6);
    default: return base(c)+box(2.4,2.4,w-4.8,h-4.8,'#ffffff33');
  }
}
// 평면도 기호. 앞쪽은 아래(+y)
function symbol(t,w,h,fill){
  const s=`stroke="${INK}" stroke-width="2"`, n=`fill="none" ${s}`, thin=`fill="none" stroke="${INK}" stroke-width="1.2"`, R=(x,y,a,b,r=0,k=n)=>`<rect x="${x}" y="${y}" width="${Math.max(0,a)}" height="${Math.max(0,b)}" rx="${r}" ${k}/>`;
  const base=(r=0)=>R(1,1,w-2,h-2,r,`fill="${fill}" ${s}`), L=d=>`<path d="${d}" ${thin}/>`, oval=(x,y,a,b,k=thin)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" ${k}/>`;
  switch(t){
    case 'bed': case 'queen': case 'mat': case 'bunk': return base(3)+(w>140?R(12,10,w/2-18,34,8,thin)+R(w/2+6,10,w/2-18,34,8,thin):R(14,10,w-28,34,8,thin))+L(`M1 58H${w-1}M${w-1} 58L${w*.62} 92H1`)+(t==='bunk'?L(`M${w-14} 100V${h-30}M${w-14} 115h13M${w-14} 135h13M${w-14} 155h13`):'');
    case 'chair': return R(w*.14,h*.2,w*.72,h*.7,8,`fill="${fill}" ${s}`)+R(w*.14,h*.06,w*.72,h*.16,5,`fill="${fill}" ${s}`);
    case 'desk': case 'sdesk': return base()+R(w/2-20,8,40,6,0,thin);
    case 'vanity': return base()+L(`M${w/2-20} 7H${w/2+20}`);
    case 'table': return base(10); case 'rtable': return oval(w/2,h/2,w/2-1,h/2-1,`fill="${fill}" ${s}`);
    case 'bean': return oval(w/2,h/2,w/2-1,h/2-1,`fill="${fill}" ${s}`)+oval(w/2,h*.6,w*.25,h*.2);
    case 'sofa': return base(8)+L(`M1 24H${w-1}M18 24V${h-1}M${w-18} 24V${h-1}M${w/2} 24V${h-1}`);
    case 'tv': return base()+R(w*.12,h*.3,w*.76,7,0,`fill="${INK}"`);
    case 'dry': return base()+L(reps(4,k=>`M1 ${h*(k+1)/5}H${w-1}`));
    case 'ward': case 'closet': case 'hang': return base()+L(`M1 ${h/2}H${w-1}`)+L(reps(w/13-1,k=>`M${13*(k+1)} ${h*.2}l3 ${h*.6}`));
    case 'draw': case 'book': case 'rack': return base()+L(`M1 1L${w-1} ${h-1}`);
    case 'rug': return R(1,1,w-2,h-2,4,`fill="${fill}" ${s} stroke-dasharray="7 5"`); case 'rrug': return oval(w/2,h/2,w/2-1,h/2-1,`fill="${fill}" ${s} stroke-dasharray="7 5"`);
    case 'lamp': return oval(w/2,h/2,w/2-2,h/2-2,`fill="${fill}" ${s}`)+L(`M${w/2} 2V${h-2}M2 ${h/2}H${w-2}`);
    case 'plant': return oval(w/2,h/2,w/2-2,h/2-2,`fill="${fill}" ${s}`)+L(reps(6,k=>`M${w/2} ${h/2}l${(w/2-3)*Math.cos(k*1.047)} ${(h/2-3)*Math.sin(k*1.047)}`));
    case 'mirror': return R(1,h*.35,w-2,h*.25,0,`fill="${fill}" ${s}`);
    case 'curtain': case 'lace': { const m=Math.max(2,Math.round(w/16)); return `<rect width="${w}" height="${h}" fill="${fill}"/><path d="M0 ${h/2}${reps(m,k=>`q${w/m/2} ${k%2?h*.9:-h*.9} ${w/m} 0`)}" ${n}/>`; }
    case 'cat': return oval(w/2,h/2,w/2-1,h/2-1,`fill="${fill}" ${s}`)+oval(w/2,h/2,w*.32,h*.32);
    case 'moon': return oval(w/2,h/2,w/2-2,h/2-2,`fill="${fill}" ${s}`)+L(`M${w*.62} ${h*.2}A${w*.33} ${h*.33} 0 1 0 ${w*.8} ${h*.62}A${w*.28} ${h*.28} 0 0 1 ${w*.62} ${h*.2}z`);
    case 'heart': return `<path transform="scale(${w} ${h})" d="${HEART}" fill="${fill}" stroke="${INK}" stroke-width="${2/w}" stroke-dasharray="${7/w} ${5/w}"/>`;
    case 'wave': return `<path d="M1 ${h*.5}${reps(5,k=>`q${(w-2)/10} ${k%2?h*.42:-h*.42} ${(w-2)/5} 0`)}V${h*.75}H1z" fill="${fill}" ${s}/>`;
    case 'petal': return reps(6,k=>`<ellipse cx="${w/2}" cy="${h*.24}" rx="${w*.21}" ry="${h*.22}" fill="${fill}" ${s} transform="rotate(${k*60} ${w/2} ${h/2})"/>`)+oval(w/2,h/2,w*.24,h*.24,`fill="${fill}" stroke="none"`);
    case 'shell': return `<path d="M${w/2} ${h-2}C${w*.2} ${h-4} 1 ${h*.62} 3 ${h*.34}C6 ${h*.08} ${w*.25} 2 ${w/2} 3C${w*.75} 2 ${w-6} ${h*.08} ${w-3} ${h*.34}C${w-1} ${h*.62} ${w*.8} ${h-4} ${w/2} ${h-2}z" fill="${fill}" ${s}/>`+L(reps(5,k=>`M${w/2} ${h-6}L${w*(.14+k*.18)} ${h*[.24,.12,.09,.12,.24][k]}`));
    case 'lp': return base()+oval(w*.34,h/2,Math.min(w*.3,h*.4),Math.min(w*.3,h*.4))+oval(w*.34,h/2,3,3)+L(`M${w*.68} 7V${h*.55}L${w*.5} ${h*.7}`);
    case 'cloud': return R(1,1,w-2,h-2,16,`fill="${fill}" ${s}`)+(w>140?R(12,14,w/2-18,34,14,thin)+R(w/2+6,14,w/2-18,34,14,thin):R(14,14,w-28,34,14,thin))+L(`M1 62H${w-1}`);
    case 'sink': return base()+R(10,10,Math.min(42,w*.36),h-24,5,thin)+oval(w-38,h*.36,9,9)+oval(w-17,h*.64,9,9);
    case 'fridge': return base()+L(`M1 1L${w-1} ${h-1}M${w-1} 1L1 ${h-1}`);
    case 'wash': return base()+oval(w/2,h/2,w*.32,h*.32)+oval(w/2,h/2,w*.22,h*.22);
    default: return base()+L(`M6 6H${w-6}V${h-6}H6z`);
  }
}
const spin=(w,h,r)=>['',`translate(${h} 0) rotate(90)`,`translate(${w} ${h}) rotate(180)`,`translate(0 ${w}) rotate(270)`][r];
const frame=(R,s)=>{ const {a,u,n}=walls(R)[s]; return `matrix(${[...u,...n,...a].map(v=>+v.toFixed(4)).join(' ')})`; };

function piece(i,o,key,on){
  const d=def(i), a=rect(i), plan=o.mode==='plan', grow=!o.shape&&Math.min(a.w,a.h)<50?8:0;
  let s=`<g ${key!=null?`class="it" data-k="${key}"`:''} transform="translate(${i.x} ${i.y})" ${o.ghost&&on?'opacity=".45"':''}>`;
  if(!plan&&!d.under) s+=t_shadow(i,a);
  if(key!=null) s+=box(-grow,-grow,a.w+2*grow,a.h+2*grow,'transparent',0);
  s+=`<g transform="${spin(i.w,i.h,i.r)}">`+(plan?symbol(i.t,i.w,i.h,on?'#fff3bf':d.under?'#f7f2ea':'#fff'):`<g transform="scale(3)">${art(i.t,COLORS[i.c]||'#fff',i.w,i.h)}</g>`);
  if(on) s+=box(-3,-3,i.w+6,i.h+6,'none',6,`stroke="${RED}" stroke-width="4"`)+(d.any||d.under||d.decor?'':`<path d="M${i.w/2-10} ${i.h+5}h20l-10 13z" fill="${RED}"/>`);
  s+='</g>';
  if(plan&&(!o.bare||o.names)) s+=tag(label(i),a,o.fs,!o.bare&&(key!=null||d.fix)?`${a.w}×${a.h}`:'');
  return s+'</g>';
}
const t_shadow=(i,a)=>['rtable','bean','lamp','plant','cat','moon','petal','shell'].includes(i.t)?`<ellipse cx="${a.w/2+4}" cy="${a.h/2+5}" rx="${a.w/2-1}" ry="${a.h/2-1}" fill="#2b26222e"/>`:box(4,5,a.w,a.h,'#2b26222e',8);
function tag(name,a,fs,dim){
  const wide=t=>[...t].reduce((n,c)=>n+(c.charCodeAt(0)>255?.95:.58),0), turn=a.h>a.w*1.5&&wide(name)*fs>a.w-6, L=turn?a.h:a.w, T=turn?a.w:a.h;
  const f=Math.min(fs,(L-6)/wide(name),T*.8), two=dim&&T>f*2.5&&wide(dim)*f*.85<L-4; if(f<fs*.42) return '';
  const txt=(t,y,z)=>`<text y="${y}" font-size="${z}" ${HALO}>${esc(t)}</text>`;
  return `<g transform="translate(${a.w/2} ${a.h/2})${turn?' rotate(-90)':''}" pointer-events="none">${txt(name,two?-f*.15:f*.36,f)}${two?txt(dim,f*.95,f*.85):''}</g>`;
}
const HALO=`text-anchor="middle" fill="${INK}" stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke"`;
// 고른 가구에서 벽이나 옆 가구까지의 거리
function gaps(R,items,it,skip,fs){
  const a=rect(it), un=!!def(it).under, obs=[...R.blocks,...(it===null?[]:R.fixed),...items.filter((o,k)=>k!==skip&&!!def(o).under===un)].map(rect), mx=a.x+a.w/2,my=a.y+a.h/2;
  const V=obs.filter(o=>o.y<a.y+a.h&&a.y<o.y+o.h), Q=obs.filter(o=>o.x<a.x+a.w&&a.x<o.x+o.w);
  // 방 모양의 벽 중에서 가로(k=0) 또는 세로(k=1)로 만나는 곳
  const far=(k,v)=>walls(R).flatMap(({a,b})=>a[1-k]===b[1-k]||(a[1-k]>v)===(b[1-k]>v)?[]:[a[k]+(b[k]-a[k])*(v-a[1-k])/(b[1-k]-a[1-k])]), X0=far(0,my),Y0=far(1,mx), e=.5;
  const l=Math.max(...X0.filter(v=>v<=a.x+e),...V.filter(o=>o.x+o.w<=a.x).map(o=>o.x+o.w)), r=Math.min(...X0.filter(v=>v>=a.x+a.w-e),...V.filter(o=>o.x>=a.x+a.w).map(o=>o.x)), u=Math.max(...Y0.filter(v=>v<=a.y+e),...Q.filter(o=>o.y+o.h<=a.y).map(o=>o.y+o.h)), b=Math.min(...Y0.filter(v=>v>=a.y+a.h-e),...Q.filter(o=>o.y>=a.y+a.h).map(o=>o.y));
  return [[l,my,a.x,my],[a.x+a.w,my,r,my],[mx,u,mx,a.y],[mx,a.y+a.h,mx,b]].map(([x,y,X,Y])=>{ const d=Math.round(X-x+Y-y); return !(d>=5&&d<2000)?'':ruler(x,y,X,Y,d,fs*.9,RED); }).join('');
}
const OUT='var(--on)', ruler=(x,y,X,Y,d,fs,c=INK)=>{ const v=x===X; return `<g pointer-events="none"><path d="M${x} ${y}L${X} ${Y}${v?`M${x-6} ${y}h12M${X-6} ${Y}h12`:`M${x} ${y-6}v12M${X} ${Y-6}v12`}" stroke="${c}" stroke-width="2" fill="none"/><text x="${(x+X)/2}" y="${(y+Y)/2+fs*.36}" font-size="${fs}" ${c===OUT?'text-anchor="middle" fill="var(--on)" stroke="var(--bg)" stroke-width="10" paint-order="stroke"':HALO.replace(INK,c)}>${d}</text></g>`; };

// 끄는 동안에는 손가락이 닿은 원래 요소를 지우지 않고 숨겨 둔다 (휴대폰에서 끌기가 끊기지 않게)
function putLayer(svg,html){ let L=svg.querySelector('g.layer:not(.held)'); if(!L){ L=document.createElementNS('http://www.w3.org/2000/svg','g'); L.setAttribute('class','layer'); svg.prepend(L); } L.innerHTML=html; }
// 저장된 사진(data:)을 한 번만 풀어서 주소로 쓴다
const photoURL=(m=>src=>{ if(!m.has(src)){ const b=atob(src.split(',')[1]); m.set(src,URL.createObjectURL(new Blob([Uint8Array.from(b,c=>c.charCodeAt(0))],{type:'image/jpeg'}))); } return m.get(src); })(new Map());

// 글자를 담은 알약 모양 표시. 실제 길이를 보여 줄 때 쓴다
const pillW=(t,z)=>[...String(t)].reduce((n,c)=>n+(c.charCodeAt(0)>255?.95:.6),0)*z+z*.9;
const pill=(x,y,t,z,f=INK)=>{ const w=pillW(t,z); return `<g pointer-events="none">${box(x-w/2,y-z*.75,w,z*1.5,f,z*.75,'stroke="#fff" stroke-width="2"')}<text x="${x}" y="${y+z*.36}" font-size="${z}" text-anchor="middle" fill="#fff">${esc(t)}</text></g>`; };
const knob=(k,x,y,r,hold,on,dx=0,dy=0)=>`<g class="it" data-k="${k}"><circle cx="${x+dx}" cy="${y+dy}" r="${hold}" fill="transparent"/><circle cx="${x}" cy="${y}" r="${r}" fill="${on?RED:'#fff'}" stroke="${on?'#fff':RED}" stroke-width="5"/></g>`;
// 고른 가구의 크기 조절 손잡이. h0~h3은 모서리(오른쪽 +1, 아래 +2), h4 왼쪽, h5 오른쪽, h6 위, h7 아래 테두리
// 작은 가구는 끌어서 옮길 자리가 남도록 모서리 하나만 달고, 손가락으로 쓸 때는 짧은 쪽 테두리도 뺀다
function pulls(a,fs,{one,only,mouse}){ const big=v=>v>=fs*2.6, all=big(Math.min(a.w,a.h)), out=fs*.6, inn=v=>Math.min(fs*.25,v*.12), show=k=>only==null||only===k; let s='';
  const strip=(k,x,y,w,h)=>{ if(!show(k)) return; const tall=h>w, len=tall?a.h:a.w; s+=`<g class="it" data-k="h${k}">${box(x,y,w,h,'transparent',0)}`+(len>=fs*3.6?(([cx,cy])=>box(cx-(tall?fs*.2:fs*.55),cy-(tall?fs*.55:fs*.2),tall?fs*.4:fs*1.1,tall?fs*1.1:fs*.4,'#fff',fs*.2,`stroke="${RED}" stroke-width="3"`))(k===4?[a.x-1,a.y+a.h/2]:k===5?[a.x+a.w+1,a.y+a.h/2]:k===6?[a.x+a.w/2,a.y-1]:[a.x+a.w/2,a.y+a.h+1]):'')+'</g>'; };
  if(mouse||big(a.w)){ const q=inn(a.w); strip(4,a.x-out,a.y,out+q,a.h); strip(5,a.x+a.w-q,a.y,out+q,a.h); }
  if(mouse||big(a.h)){ const q=inn(a.h); strip(6,a.x,a.y-out,a.w,out+q); strip(7,a.x,a.y+a.h-q,a.w,out+q); }
  for(const c of all?[0,1,2,3]:[one]) if(show(c)){ const r=c&1, l=c>>1, far=fs*(all?.65:1); s+=knob('h'+c,a.x+(r?a.w:0),a.y+(l?a.h:0),fs*.5,fs*1.7,0,r?far:-far,l?far:-far); }
  return s; }
// 고른 가구의 가로와 깊이를 옆에 적는다. 자리가 없으면 반대쪽에
function sizeTags(R,i,fs){ const a=rect(i), z=fs*.95, cx=a.x+a.w/2, cy=a.y+a.h/2, w=`${a.w}cm`, h=`${a.h}cm`, dx=pillW(h,z)/2+6, dy=z+4;
  return pill(cx,a.y+a.h+dy+z<R.H+14?a.y+a.h+dy:a.y-dy-z>-14?a.y-dy:a.y+a.h-dy,w,z)+pill(a.x+a.w+dx*2<R.W+14?a.x+a.w+dx:a.x-dx*2>-14?a.x-dx:a.x+a.w-dx,cy,h,z); }

// 방 안에서 벽과 가장 멀리 떨어진 자리. 이름을 여기에 적는다
function heart(pts){ const [[x0,x1],[y0,y1]]=sizeOf(pts), E=edgesOf(pts); let best=[(x0+x1)/2,(y0+y1)/2,0]; for(let j=1;j<24;j++) for(let i=1;i<24;i++){ const x=x0+(x1-x0)*i/24, y=y0+(y1-y0)*j/24; if(!inPoly(pts,x,y)) continue; const d=Math.min(...E.map(e=>{ const t=Math.max(0,Math.min(e.len,(x-e.a[0])*e.u[0]+(y-e.a[1])*e.u[1])); return Math.hypot(e.a[0]+e.u[0]*t-x,e.a[1]+e.u[1]*t-y); })); if(d>best[2]+.5) best=[x,y,d]; } return best; }

function draw(svg,R,S,o={}){
  const {W,H}=R, id=svg.id, plan=o.mode==='plan', items=S.items||[], live=o.live, fs=o.fs=Math.max(W,H)/27;
  const [f,g,,tile]=FLOORS[S.floor||0], wallC=plan?INK:WALLS[S.wall||0][0], T=15, half=fs*.33*String(Math.max(W,H)).length+4, side=Math.max(24,half+3), pad=o.shape?Math.max(84,fs*4.2):o.pad??(plan?Math.max(64,T+side+half):T+3), far=o.shape?pad:plan&&o.pad==null?T+5:pad;
  svg.setAttribute('viewBox',`${-pad} ${-pad} ${W+pad+far} ${H+pad+far}`);
  const line=`M${outline(R).map(p=>p.map(v=>+v.toFixed(1)).join(' ')).join('L')}z`, P=o.edit&&S.photo&&R.pic, photo=op=>`<image href="${photoURL(S.photo.src)}" x="${R.pic.x}" y="${R.pic.y}" width="${R.pic.w}" height="${R.pic.h}" preserveAspectRatio="none" opacity="${op}" `;
  let s=`<defs><pattern id="${id}f" width="60" height="${tile?60:180}" patternUnits="userSpaceOnUse">${box(0,0,60,180,f,0)}<path d="${tile?'M0 0H60M0 0V60':'M0 0V180M30 0V180M0 1H30M30 91H60'}" stroke="${g}" stroke-width="2"/></pattern><clipPath id="${id}r"><path d="${line}"/></clipPath></defs>`;
  if(o.shape&&P) s+=photo(.85)+'/>'; // 모양을 고칠 때는 사진이 방 밖까지 다 보인다
  if(plan) s+=`<path d="${line}" fill="none" stroke="#fff" stroke-width="${2*T+5}" ${o.shape&&P?'opacity=".5"':''}/>`;
  s+=`<path d="${line}" fill="none" stroke="${wallC}" stroke-width="${2*T}" stroke-linejoin="${plan?'miter':'round'}" ${o.shape&&P?'opacity=".6"':''}/><path d="${line}" fill="${plan?'#fff':`url(#${id}f)`}" ${o.shape&&P?'opacity=".35"':''}/>`;
  if(P&&!o.shape) s+=photo(.6)+`clip-path="url(#${id}r)"/>`;
  s+=`<g clip-path="url(#${id}r)">`;
  if(plan) s+=`<path d="${reps(W/50-.01,k=>`M${(k+1)*50} 0V${H}`)}${reps(H/50-.01,k=>`M0 ${(k+1)*50}H${W}`)}" stroke="#8a7a66" stroke-width="1" opacity=".2"/>`;
  else s+=`<path d="${line}" fill="none" stroke="#2b26221f" stroke-width="18"/>`+R.opens.map(p=>{ if(p.k!=='win') return ''; const n=walls(R)[p.side].n; return `<path transform="${frame(R,p.side)}" d="M${p.pos} 0h${p.len}l40 ${(Math.abs(n[0])>.7?W:H)*.42}h${-p.len}z" fill="#fff6c9" opacity=".36"/>`; }).join('');
  s+='</g>';
  // 평면도 사진에서 찾은 방들. 누르면 그 방만 고른다
  if(o.zones) s+=o.zones.map((z,k)=>`<path data-z="${k}" d="M${z.pts.map(p=>p.map(v=>+v.toFixed(1)).join(' ')).join('L')}z" fill="${z.fill}" fill-opacity="${z.off?.25:1}" ${z.on?`stroke="${RED}" stroke-width="${fs*.35}" stroke-linejoin="round"`:''}/>`).join('');
  const hand=o.edit||o.parts, E=o.shape?edgesOf(outline(R)):[]; // hand: 문, 창문, 욕실, 붙박이, 콘센트도 잡을 수 있는 화면
  // 모양을 고칠 때 벽을 잡는 자리. 문과 창문이 그 위에 와서 따로 잡힌다
  s+=E.map((w,k)=>{ const on=o.sel==='w'+k, d=`M${along(w,0).join(' ')}L${along(w,w.len).join(' ')}`; return `<g class="it" data-k="w${k}">${on?`<path d="${d}" stroke="${RED}" stroke-width="8"/>`:''}<path d="${d}" stroke="transparent" stroke-width="34"/></g>`; }).join('');
  R.opens.forEach((p,k)=>{ const on=o.sel==='o'+k, c=on?RED:plan?INK:'#fff', hold=hand?box(p.pos,-T-8,p.len,T+30,'transparent',0):'';
    s+=`<g ${hand?`class="it" data-k="o${k}"`:''} transform="${frame(R,p.side)}" ${o.ghost&&on?'opacity=".45"':''}>${hold}`+(p.k==='win'
      ? box(p.pos,-T,p.len,T,plan?'#fff':'#8fd0f5',0)+(plan?`<path d="M${p.pos} ${-T+1}h${p.len}M${p.pos} ${-T/2}h${p.len}M${p.pos} -1h${p.len}M${p.pos} ${-T}v${T}M${p.pos+p.len} ${-T}v${T}" stroke="${on?RED:'#4b7f9e'}" stroke-width="${on?4:2}"/>`:box(p.pos,-9,p.len,2.4,'#fff',0)+(on?box(p.pos,-T+1.5,p.len,T-3,'none',0,`stroke="${RED}" stroke-width="4"`):''))
      : box(p.pos,-T,p.len,T+1,plan?'#fff':f,0)+`<path d="M${p.pos} 0v${p.len}a${p.len} ${p.len} 0 0 0 ${p.len} ${-p.len}" fill="${plan?'none':'#ffffff30'}" stroke="${c}" stroke-width="${on?4:2}"/>`)+'</g>'; });
  R.blocks.forEach((b,k)=>{ const on=o.sel==='b'+k, key=(hand?`class="it" data-k="b${k}" `:'')+(P?`opacity="${o.shape?.6:.72}"`:o.ghost&&on?'opacity=".45"':''), edge=on?RED:wallC;
    if(b.k==='wall') { s+=`<g ${key}>`+box(b.x,b.y,b.w,b.h,on?RED:wallC,0)+(plan?'':box(b.x,b.y+b.h,b.w,5,'#2b262222',0))+'</g>'; return; }
    const m=4, L=b.side%2?[b.side===1?b.x+m:b.x+b.w-m,b.y+b.pos,0,b.len]:[b.x+b.pos,b.side===2?b.y+m:b.y+b.h-m,b.len,0], wc=plan?`stroke="${INK}" stroke-width="1.6"`:'', low=b.side===0;
    s+=`<g ${key}>`+box(b.x,b.y,b.w,b.h,plan?'#e8eff1':'#cfe6f7',0)+box(b.x+m,b.y+m,b.w-2*m,b.h-2*m,'none',0,`stroke="${edge}" stroke-width="${2*m}"`)+`<path d="M${L[0]} ${L[1]}l${L[2]} ${L[3]}" stroke="${plan?'#fff':'#cfe6f7'}" stroke-width="${2*m+1}"/>`;
    const ty=low?b.y+14:b.y+b.h-62, tx=b.side===1?b.x+b.w-54:b.x+16, bx=b.side===1?b.x+16:b.x+b.w-60;
    if(o.zones){ s+='</g>'; return; }
    s+=box(tx,ty,38,48,'#fff',14,wc)+box(tx+6,ty+20,26,20,plan?'none':'#e6ebfb',9,wc)+(b.w>=130?box(bx,low?b.y+14:b.y+b.h-46,40,30,'#fff',8,wc):'');
    s+=`<text x="${b.x+b.w/2}" y="${low?b.y+b.h-24:b.y+Math.min(46,b.h*.32)}" font-size="${Math.min(fs,18)}" text-anchor="middle" fill="${INK}">욕실</text></g>`; });
  if(o.cells){ const {nx,ny,go}=o.cells; let d=''; for(let y=0;y<ny;y++) for(let x=0;x<nx;x++) if(go[y*nx+x]){ let e=x; while(e<nx&&go[y*nx+e]) e++; d+=`M${x*5} ${y*5}h${(e-x)*5}v5h${(x-e)*5}z`; x=e; } s+=`<path d="${d}" fill="${plan?'#a9cbe0':'#bcd8ea'}" opacity="${plan?.6:.72}" pointer-events="none"/>`; }
  R.opens.forEach(p=>{ if(p.k!=='door') return; const [x,y]=at(R,p,p.pos+p.len/2,-7.5); s+=`<text x="${x}" y="${y+4.6}" font-size="13" text-anchor="middle" fill="${INK}" pointer-events="none">문</text>`; });
  const layer=k=>def(items[k]).under?0:1, idx=items.map((_,k)=>k).sort((a,b)=>layer(a)-layer(b));
  s+=R.fixed.map((i,k)=>piece(i,o,hand?'f'+k:null,o.sel==='f'+k)).join('')+idx.map(k=>piece(items[k],o,live?k:null,live&&k===o.sel)).join('');
  // 콘센트는 벽 속에 그려서 가구에 가려지지 않는다
  (R.outs||[]).forEach((p,k)=>{ const n=stick(R,p)?.n||[0,0], on=o.sel==='p'+k; s+=`<g ${hand?`class="it" data-k="p${k}"`:'pointer-events="none"'} transform="translate(${p.x-n[0]*7} ${p.y-n[1]*7})">${hand?circ(o.live?-n[0]*12:0,o.live?-n[1]*12:0,o.shape?12:20,'transparent'):''}${circ(0,0,8,on?RED:'#fff',`stroke="${on?'#fff':INK}" stroke-width="2"`)}<path d="M-2.6 -2.6v5.2M2.6 -2.6v5.2" stroke="${on?'#fff':INK}" stroke-width="2" stroke-linecap="round"/></g>`; });
  for(const {path,len} of o.cords||[]){ const c=len>CORD?RED:'#1d7f4e', d='M'+path.map(p=>p.join(' ')).join('L'), m=path[path.length>>1]; s+=`<g fill="none" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"><path d="${d}" stroke="#fff" stroke-width="8"/><path d="${d}" stroke="${c}" stroke-width="4" ${len>CORD?'stroke-dasharray="9 8"':''}/></g>`+(len>20?pill(...m,len+'cm',fs*.8,c):''); }
  if(plan&&!o.bare&&!o.shape){ const q=-T-Math.max(24,fs*.8), v=-T-side, z=fs*1.05; s+=ruler(0,q,W,q,W,z,OUT)+ruler(v,0,v,H,H,z,OUT); if(live&&items[o.sel]&&!o.size&&!o.cords?.length) s+=gaps(R,items,items[o.sel],o.sel,fs); }
  if(o.size) s+=o.size.len&&o.size.k!=='bath'?pill(...at(R,o.size,o.size.pos+o.size.len/2,fs*1.3),`${o.size.len}cm`,fs*.95):sizeTags(R,o.size,fs);
  if(o.pull) s+=pulls(o.pull.box,fs,o.pull);
  if(o.ends){ const p=o.ends, {u}=walls(R)[p.side]; for(const k of p.len<fs*2.6?[1]:[0,1]){ const f=(k?1:-1)*fs*.8; s+=knob('h'+(k+(Math.abs(u[0])>.7?4:6)),...at(R,p,p.pos+(k?p.len:0),-T/2),fs*.5,fs*1.4,0,u[0]*f,u[1]*f); } }
  if(o.shape) s+=E.map((w,k)=>knob('v'+k,...w.a,fs*.45,fs*1.3,o.sel==='v'+k)).join('');
  if(o.grip) s+=knob('h',...o.grip,fs*.55,fs*1.7);
  if(o.zones) for(const z of o.zones){ if(z.off) continue; const [x,y,room]=heart(z.pts), f=Math.min(fs*1.9,room*.6), two=z.size&&room>f*1.4; if(f>fs*.5) s+=`<g pointer-events="none"><text x="${x}" y="${y+(two?-f*.12:f*.36)}" font-size="${f}" text-anchor="middle" fill="${INK}">${esc(z.name)}</text>${two?`<text x="${x}" y="${y+f*.95}" font-size="${f*.8}" text-anchor="middle" fill="${INK}">${z.size}</text>`:''}</g>`; }
  if(o.shape){ const z=fs*.95; // 벽마다 길이표를 달고, 길이표나 벽을 끌면 벽이 움직인다
    s+=E.map((w,k)=>{ const on=o.sel==='w'+k, t=Math.round(w.len), [x,y]=along(w,w.len/2,-(T+z*.9+Math.abs(w.n[0])*pillW(t,z)*.4)), pw=pillW(t,z); return `<g class="it" data-k="w${k}">${box(x-pw/2-6,y-z*1.2,pw+12,z*2.4,'transparent',0)}${pill(x,y,t,z,on?RED:INK)}</g>`; }).join(''); }
  putLayer(svg,s);
}
