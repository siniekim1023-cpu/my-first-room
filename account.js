// 계정: 이메일과 비밀번호로 로그인하고 방을 Firebase에 저장한다. 화면은 game.js가 맡는다
// key와 project는 비밀번호가 아니라 주소 같은 것이다. 누가 무엇을 읽고 쓸 수 있는지는 firestore.rules가 정한다
const FIRE={key:'AIzaSyCP066aHWeH-PoT41Po1e-oHQyJOO-8BBs',project:'my-first-room-72a8d',auth:'https://identitytoolkit.googleapis.com/v1/',token:'https://securetoken.googleapis.com/v1/',data:'https://firestore.googleapis.com/v1/'};
const Cloud=(()=>{ let pass={uid:'',id:'',till:0}; // 한 시간짜리 출입증
  const fail=code=>Object.assign(new Error(code),{code});
  async function call(url,opt,ms=15000){ let r; try{ r=await fetch(url,{...opt,signal:AbortSignal.timeout?.(ms)}); }catch{ throw fail('OFFLINE'); }
    const j=await r.json().catch(()=>({})), e=(Array.isArray(j)?j[0]:j)?.error; if(!r.ok) throw fail(/^[A-Z]+_[A-Z_]+/.exec(e?.message||'')?.[0]||e?.status||'HTTP_'+r.status); return j; }
  const post=(url,body,more)=>call(url,{method:'POST',headers:{'Content-Type':'application/json',...more},body:JSON.stringify(body)});
  const hold=(uid,id,sec)=>{ pass={uid,id,till:Date.now()+(sec-120)*1000}; };
  const door=kind=>async(email,password)=>{ const j=await post(`${FIRE.auth}accounts:${kind}?key=${FIRE.key}`,{email,password,returnSecureToken:true}); hold(j.localId,j.idToken,+j.expiresIn); return {uid:j.localId,refresh:j.refreshToken}; };
  async function token(me){ if(pass.uid===me.uid&&Date.now()<pass.till) return pass.id;
    const j=await call(`${FIRE.token}token?key=${FIRE.key}`,{method:'POST',body:new URLSearchParams({grant_type:'refresh_token',refresh_token:me.refresh})}); hold(me.uid,j.id_token,+j.expires_in); return j.id_token; }
  const name=me=>`projects/${FIRE.project}/databases/(default)/documents/users/${me.uid}`;
  const ask=async(me,method,path,body,last)=>call(FIRE.data+path,{method,keepalive:!!last,headers:{Authorization:`Bearer ${await token(me)}`,...(body&&{'Content-Type':'application/json'})},...(body&&{body:JSON.stringify(body)})},body?.fields?60000:15000);
  return { join:door('signUp'), login:door('signInWithPassword'),
    // 지금 비밀번호로 한 번 더 확인한 뒤 바꾼다. 그러면 다른 기기의 로그인은 풀리므로 이 기기의 출입증도 새로 받는다
    async change(me,old,pw){ const j=await post(`${FIRE.auth}accounts:signInWithPassword?key=${FIRE.key}`,{email:me.email,password:old,returnSecureToken:true}), n=await post(`${FIRE.auth}accounts:update?key=${FIRE.key}`,{idToken:j.idToken,password:pw,returnSecureToken:true}); hold(me.uid,n.idToken||j.idToken,+(n.expiresIn||j.expiresIn)); return n.refreshToken||j.refreshToken; },
    // 비밀번호를 바꾸는 링크를 메일로 보낸다. 없는 이메일이어도 티를 내지 않는다
    async find(email){ try{ await post(`${FIRE.auth}accounts:sendOobCode?key=${FIRE.key}`,{requestType:'PASSWORD_RESET',email},{'X-Firebase-Locale':'ko'}); }catch(e){ if(e.code!=='EMAIL_NOT_FOUND') throw e; } },
    // 평면도 사진은 방과 따로, 사진마다 한 장씩 둔다
    async photo(me,id){ try{ return (await ask(me,'GET',`${name(me)}/photos/${id}`)).fields?.src?.stringValue||null; }catch(e){ if(e.code==='NOT_FOUND') return null; throw e; } },
    putPhoto:(me,id,src)=>ask(me,'PATCH',`${name(me)}/photos/${id}`,{fields:{src:{stringValue:src}}}), dropPhoto:(me,id)=>ask(me,'DELETE',`${name(me)}/photos/${id}`),
    async read(me){ try{ const j=await ask(me,'GET',name(me)); return {data:j.fields?.data?.stringValue||'{}',nick:j.fields?.nick?.stringValue||'',at:j.updateTime}; }catch(e){ if(e.code==='NOT_FOUND') return null; throw e; } },
    // at은 이 기기가 마지막으로 본 때. 그 뒤에 다른 기기가 고쳤으면 서버가 거절한다
    async write(me,data,last){ const j=await ask(me,'POST',name(me).replace(/\/users.*/,':commit'),{writes:[{update:{name:name(me),fields:{nick:{stringValue:me.nick},data:{stringValue:data}}},currentDocument:me.at?{updateTime:me.at}:{exists:false}}]},last&&data.length<15000); return j.writeResults[0].updateTime; },
    async check(me){ pass.till=0; await token(me); }, // 계정이 아직 있는지 확인한다
    async drop(me){ const id=await token(me); for(let l;(l=(await ask(me,'GET',`${name(me)}/photos?pageSize=50&mask.fieldPaths=x`)).documents)?.length;) for(const p of l) await ask(me,'DELETE',p.name);
      await ask(me,'DELETE',name(me)); await post(`${FIRE.auth}accounts:delete?key=${FIRE.key}`,{idToken:id}); } }; })();
