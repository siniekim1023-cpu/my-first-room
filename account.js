// 계정: 닉네임과 비밀번호로 로그인하고 방을 Firebase에 저장한다. 화면은 game.js가 맡는다
// key와 project는 비밀번호가 아니라 주소 같은 것이다. 누가 무엇을 읽고 쓸 수 있는지는 firestore.rules가 정한다
const FIRE={key:'',project:'',auth:'https://identitytoolkit.googleapis.com/v1/',token:'https://securetoken.googleapis.com/v1/',data:'https://firestore.googleapis.com/v1/'};
const Cloud=(()=>{ let pass={uid:'',id:'',till:0}; // 한 시간짜리 출입증
  const fail=code=>Object.assign(new Error(code),{code});
  async function call(url,opt){ let r; try{ r=await fetch(url,{...opt,signal:AbortSignal.timeout?.(15000)}); }catch{ throw fail('OFFLINE'); }
    const j=await r.json().catch(()=>({})), e=(Array.isArray(j)?j[0]:j)?.error; if(!r.ok) throw fail(/^[A-Z]+_[A-Z_]+/.exec(e?.message||'')?.[0]||e?.status||'HTTP_'+r.status); return j; }
  const post=(url,body)=>call(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  // Firebase는 이메일로만 계정을 만든다. 닉네임을 암호 같은 글자로 바꿔 이메일 자리에 쓴다. 이 주소로 메일이 가는 일은 없다
  const plain=nick=>nick.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
  async function mail(nick){ const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(plain(nick))); return [...new Uint8Array(h)].slice(0,20).map(b=>b.toString(16).padStart(2,'0')).join('')+`@${FIRE.project}.firebaseapp.com`; }
  const hold=(uid,id,sec)=>{ pass={uid,id,till:Date.now()+(sec-120)*1000}; };
  const door=kind=>async(nick,password)=>{ const j=await post(`${FIRE.auth}accounts:${kind}?key=${FIRE.key}`,{email:await mail(nick),password,returnSecureToken:true}); hold(j.localId,j.idToken,+j.expiresIn); return {uid:j.localId,refresh:j.refreshToken}; };
  async function token(me){ if(pass.uid===me.uid&&Date.now()<pass.till) return pass.id;
    const j=await call(`${FIRE.token}token?key=${FIRE.key}`,{method:'POST',body:new URLSearchParams({grant_type:'refresh_token',refresh_token:me.refresh})}); hold(me.uid,j.id_token,+j.expires_in); return j.id_token; }
  const name=me=>`projects/${FIRE.project}/databases/(default)/documents/users/${me.uid}`;
  const ask=async(me,method,path,body,last)=>call(FIRE.data+path,{method,keepalive:!!last,headers:{Authorization:`Bearer ${await token(me)}`,...(body&&{'Content-Type':'application/json'})},...(body&&{body:JSON.stringify(body)})});
  return { join:door('signUp'), login:door('signInWithPassword'),
    async read(me){ try{ const j=await ask(me,'GET',name(me)); return {data:j.fields?.data?.stringValue||'{}',nick:j.fields?.nick?.stringValue||'',at:j.updateTime}; }catch(e){ if(e.code==='NOT_FOUND') return null; throw e; } },
    // at은 이 기기가 마지막으로 본 때. 그 뒤에 다른 기기가 고쳤으면 서버가 거절한다
    async write(me,data,last){ const j=await ask(me,'POST',name(me).replace(/\/users.*/,':commit'),{writes:[{update:{name:name(me),fields:{nick:{stringValue:me.nick},data:{stringValue:data}}},currentDocument:me.at?{updateTime:me.at}:{exists:false}}]},last&&data.length<15000); return j.writeResults[0].updateTime; },
    async check(me){ pass.till=0; await token(me); }, // 계정이 아직 있는지 확인한다
    async drop(me){ const id=await token(me); await ask(me,'DELETE',name(me)); await post(`${FIRE.auth}accounts:delete?key=${FIRE.key}`,{idToken:id}); } }; })();
