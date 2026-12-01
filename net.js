/* Phòng online của "Đất Của Ai?". Máy chủ phòng giữ ván và chạy luật; khách chỉ gửi ý định.
   Hai đường nối: thẳng (PeerJS) và trung chuyển mã hoá (relay.js). Mật khẩu không gửi đi. */
(function(){
'use strict';
const TAG='dcd:',PREFIX='dcd-room-',ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789',LIB='vendor/peerjs-1.5.4.min.js';
const ROOM='dcd-host-room',SEAT='dcd-seat',DEAD=20000,MAX=6,BOTS=['Tí','Sửu','Dần','Mão','Thìn','Tỵ'];
const bytes=n=>[...crypto.getRandomValues(new Uint8Array(n))];
const hex=a=>[...a].map(x=>x.toString(16).padStart(2,'0')).join('');
const sha=async s=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))));
const newCode=()=>bytes(6).map(b=>ABC[b%ABC.length]).join('');
const clean=(s,n=16)=>String(s??'').replace(/[<>"'`&\\]/g,'').replace(/\s+/g,' ').trim().slice(0,n);
const store=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const load=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const N=window.NET={role:'off',seat:0,screen:null,phase:'off',code:'',key:'',seats:[],peer:null,conn:null,status:'',err:'',lost:false,joined:false,form:{name:'',code:'',pw:''},opt:{mode:'vote',laps:5,deal:true}};
let conns=[],tries=0,retryT=null,failLog=[],lastHost=0,relay=null,gen=0,last='',seq=0,lastQ=-1,hostEp='',actK=0,pend=null,pendT=0,needAt=0,cand=null;
const EP=hex(bytes(4));
const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]};
async function derive(code,pw){const te=new TextEncoder(),k=await crypto.subtle.importKey('raw',te.encode(pw),'PBKDF2',false,['deriveBits']);
 return hex(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:te.encode('dcd-room:'+code),iterations:250000},k,256)))}
let libP=null;
function lib(){if(window.Peer)return Promise.resolve();return libP||(libP=new Promise((ok,no)=>{const s=document.createElement('script');s.src=LIB;s.onload=()=>ok();s.onerror=()=>{libP=null;no(new Error('lib'))};document.head.appendChild(s)}))}
const draw=()=>UI.draw();
function fail(m){N.err=m;N.status='';draw()}
function send(c,o){try{if(c&&c.open)c.send(o)}catch(e){}}
/* khách cùng một máy chủ trung chuyển nhận chung một tin */
function bcast(o){const done=new Set();conns.forEach(c=>{if(c.meta.seat==null)return;if(c.cast){if(c.open&&!done.has(c.cast)){done.add(c.cast);c.cast(o)}}else send(c,o)})}
const pub=()=>N.seats.map((s,i)=>({name:s.name,bot:!!s.bot,on:!!s.bot||s.on}));
const game=()=>N.phase==='game'&&UI.G?UI.G.S:null;
N.isOff=i=>N.role!=='off'&&N.phase==='game'&&!!N.seats[i]&&!N.seats[i].bot&&!N.seats[i].on;
const canSub=()=>!!(window.crypto&&crypto.subtle);

/* ===================== CHỦ PHÒNG ===================== */
N.create=async()=>{const f=N.form;if(!canSub())return fail('Trang này cần mở bằng https mới chơi online được.');if(!f.name)return fail('Nhập tên của bạn.');if(f.pw.length<6)return fail('Mật khẩu phòng cần ít nhất 6 ký tự.');
 N.err='';N.status='Đang mở phòng…';N.role='host';N.seat=0;N.phase='lobby';N.screen='wait';N.seats=[{name:f.name,tok:'',on:true}];draw();N.code=newCode();const c=N.code;const k=await derive(c,f.pw);if(N.role!=='host'||N.code!==c)return;N.key=k;openHost(null)};
N.resume=()=>{const r=load(ROOM);if(!r||r.v!==1)return;N.err='';N.status='Đang mở lại phòng '+r.code+'…';N.role='host';N.seat=0;N.phase='lobby';N.screen='wait';N.code=r.code;N.key=r.key;N.opt=r.opt||N.opt;N.seats=r.seats.map((s,i)=>({...s,on:i===0}));draw();openHost(r)};
function openHost(r){const g=++gen;let ready=false;
 const go=()=>{if(g!==gen||ready)return;ready=true;clearTimeout(retryT);N.status='';N.screen='lobby';
  if(r&&r.S){N.phase='game';N.screen=null;UI.begin(r.S,{quiet:true})}
  persist();draw()};
 retryT=setTimeout(()=>{if(g===gen&&!ready){close0();N.screen='create';fail('Không mở được phòng. Kiểm tra mạng rồi thử lại.')}},20000);
 relay=TVLRelay.host(TAG+N.code,N.key,{up:go,conn:c=>{if(g===gen)accept(c)},bad:()=>{const now=Date.now();failLog=failLog.filter(t=>now-t<60000);if(failLog.length>=20)return'Phòng tạm khoá vì có quá nhiều lần nhập sai. Thử lại sau 1 phút.';failLog.push(now);return'Sai mật khẩu phòng.'}});
 lib().then(()=>{if(g===gen)openPeer(g,go,0)}).catch(()=>{})}
function openPeer(g,go,k){const peer=N.peer=new Peer(PREFIX+N.code,{debug:0,config:ICE});peer.on('open',()=>{if(g===gen)go()});peer.on('connection',c=>{if(g===gen)accept(c)});
 peer.on('disconnected',()=>{if(g===gen&&peer===N.peer&&!peer.destroyed)setTimeout(()=>{try{peer.reconnect()}catch(e){}},2000)});
 peer.on('error',e=>{if(g===gen&&peer===N.peer&&e.type==='unavailable-id'&&k<15){peer.destroy();setTimeout(()=>{if(g===gen)openPeer(g,go,k+1)},5000)}})}
function accept(c){c.meta={seat:null,nonce:c.relay?c.nonce:hex(bytes(16)),fails:0,last:Date.now(),busy:false,need:0};conns.push(c);if(!c.relay)c.on('open',()=>send(c,{t:'hi',nonce:c.meta.nonce}));
 c.on('data',m=>{if(m&&typeof m==='object')hostMsg(c,m).catch(()=>{})});c.on('close',()=>drop(c));c.on('error',()=>drop(c))}
function drop(c){if(!conns.includes(c))return;conns=conns.filter(x=>x!==c);const i=c.meta.seat;c.meta.seat=null;if(i==null||!N.seats[i])return;if(N.phase==='lobby')removeSeat(i);else{N.seats[i].on=false;lobbyOut();draw()}}
function removeSeat(i){N.seats.splice(i,1);conns.forEach(c=>{if(c.meta.seat!=null&&c.meta.seat>i){c.meta.seat--;send(c,{t:'seat',seat:c.meta.seat})}});lobbyOut();persist();draw()}
function lobbyOut(){const l=pub();bcast({t:'lobby',seats:l,opt:N.opt})}
function deny(c,why){c.meta.nonce=hex(bytes(16));send(c,{t:'denied',why,nonce:c.meta.nonce})}
async function hostMsg(c,m){c.meta.last=Date.now();if(m.t==='pong')return;
 if(m.t==='join'){if(c.meta.busy||c.meta.seat!=null)return;c.meta.busy=true;try{await hostJoin(c,m)}finally{c.meta.busy=false}return}
 const i=c.meta.seat;if(i==null||!N.seats[i])return;
 if(m.t==='need'){const now=Date.now();if(game()&&now-c.meta.need>400){c.meta.need=now;sendState(c)}return}
 if(m.t==='act'&&Number.isSafeInteger(m.k)){send(c,{t:'ok',k:m.k});const s=N.seats[i];if(m.k<=(s.lastK||0))return;s.lastK=m.k}
 if(m.t==='leave'){drop(c);setTimeout(()=>{try{c.close()}catch(e){}},200)}
 else if(m.t==='act'&&game()&&m.a&&typeof m.a==='object'){const a={a:String(m.a.a).slice(0,12)};['i','to','cash'].forEach(k=>{if(Number.isInteger(m.a[k]))a[k]=m.a[k]});if(typeof m.a.v==='boolean'||Number.isInteger(m.a.v))a.v=m.a.v;['give','get'].forEach(k=>{if(Array.isArray(m.a[k]))a[k]=m.a[k].slice(0,8)});
  const e=UI.remote(i,a);if(e)send(c,{t:'toast',m:e})}}
async function hostJoin(c,m){const now=Date.now();failLog=failLog.filter(t=>now-t<60000);if(failLog.length>=20)return deny(c,'Phòng tạm khoá vì có quá nhiều lần nhập sai. Thử lại sau 1 phút.');
 let i=-1;if(typeof m.tok==='string'&&m.tok.length===32)i=N.seats.findIndex((s,k)=>k>0&&!s.bot&&s.tok===m.tok);
 if(i<0){if(typeof m.proof!=='string')return deny(c,'Cần nhập mật khẩu phòng.');
  if(m.proof!==await sha(c.meta.nonce+':'+N.key)){failLog.push(now);if(++c.meta.fails>=5){send(c,{t:'denied',why:'Nhập sai quá 5 lần.',end:true});setTimeout(()=>{try{c.close()}catch(e){}},300);return}return deny(c,'Sai mật khẩu phòng.')}
  const name=clean(m.name)||'Khách';
  if(N.phase==='lobby'){if(N.seats.length>=MAX)return deny(c,'Phòng đã đủ 6 người.');let nm=name,k=2;while(N.seats.some(s=>s.name===nm))nm=clean(name,13)+' '+k++;N.seats.push({name:nm,tok:'',on:true});i=N.seats.length-1}
  else{i=N.seats.findIndex((s,k)=>k>0&&!s.bot&&!s.on&&s.name===name);if(i<0)return deny(c,'Ván đã bắt đầu. Nếu bạn bị rớt mạng, hãy nhập đúng tên cũ để vào lại.')}}
 conns.forEach(o=>{if(o!==c&&o.meta.seat===i){o.meta.seat=null;send(o,{t:'closed',why:'Bạn đã vào phòng từ một thiết bị khác.'});setTimeout(()=>{try{o.close()}catch(e){}},300)}});
 const s=N.seats[i];s.on=true;s.tok=s.tok||hex(bytes(16));c.meta.seat=i;c.meta.fails=0;send(c,{t:'welcome',seat:i,tok:s.tok,code:N.code});persist();lobbyOut();
 const S=game();if(S){if(S.players[i]&&S.players[i].bot)UI.setBot(i,false);sendState(c)}draw()}
N.addBot=()=>{if(N.role!=='host'||N.phase!=='lobby'||N.seats.length>=MAX)return;const u=N.seats.map(s=>s.name);N.seats.push({name:BOTS.find(n=>!u.includes(n))||'Máy',bot:true,tok:'',on:true});lobbyOut();persist();draw()};
N.setOpt=o=>{if(N.role!=='host'||N.phase!=='lobby')return;Object.assign(N.opt,o);lobbyOut();persist();draw()};
N.start=()=>{if(N.role!=='host'||N.phase!=='lobby'||N.seats.length<2)return;N.phase='game';N.screen=null;last='';const S=DCD.create(N.seats.map(s=>({name:s.name,bot:!!s.bot})),N.opt);UI.begin(S);N.push(S)};
N.toLobby=()=>{N.phase='lobby';N.screen='lobby';last='';for(let i=N.seats.length-1;i>0;i--)if(!N.seats[i].bot&&!N.seats[i].on){N.seats.splice(i,1);conns.forEach(c=>{if(c.meta.seat!=null&&c.meta.seat>i){c.meta.seat--;send(c,{t:'seat',seat:c.meta.seat})}})}bcast({t:'tolobby'});lobbyOut();persist()};
N.kick=i=>{if(N.role!=='host'||!i||!N.seats[i]||N.phase!=='lobby')return;const c=conns.find(x=>x.meta.seat===i);if(c){c.meta.seat=null;send(c,{t:'closed',why:'Chủ phòng đã mời bạn ra khỏi phòng.'});conns=conns.filter(x=>x!==c);setTimeout(()=>{try{c.close()}catch(e){}},300)}removeSeat(i)};
/* bỏ thứ tự thẻ sắp rút trước khi gửi */
const snap=S=>JSON.stringify({...S,deck:Array(S.deck.length).fill(0),disc:[],log:S.log.slice(0,50)});
function sendState(c){const S=game();if(S)send(c,{t:'state',s:snap(S),l:pub(),q:seq,e:EP})}
N.push=S=>{if(N.role!=='host')return;const s=snap(S);if(s!==last){last=s;seq++;bcast({t:'state',s,l:pub(),q:seq,e:EP})}persist(S)};
function persist(S){if(N.role!=='host'||!N.code)return;S=S||game();store(ROOM,{v:1,code:N.code,key:N.key,opt:N.opt,seats:N.seats.map(({name,bot,tok})=>({name,bot,tok})),S:N.phase==='game'&&S&&S.phase!=='over'?S:null})}

/* ===================== KHÁCH ===================== */
N.join=()=>go(null);N.rejoin=()=>{const s=load(SEAT);if(s&&s.k)go(s)};
async function go(tok){const f=N.form;if(!canSub())return fail('Trang này cần mở bằng https mới chơi online được.');if(!tok){if(!f.name)return fail('Nhập tên của bạn.');if(!/^[A-Z0-9]{6}$/.test(f.code))return fail('Mã phòng gồm 6 ký tự.');if(!f.pw)return fail('Nhập mật khẩu phòng.')}
 N.err='';N.status='Đang vào phòng…';N.role='client';N.phase='lobby';N.screen='wait';N.lost=false;N.joined=false;tries=0;N.code=tok?tok.code:f.code;N.tok=tok?tok.tok:'';draw();
 const key=tok?tok.k:await derive(N.code,f.pw);if(N.role!=='client')return;N.key=key;dial()}
function dial(){const g=++gen;clearTimeout(retryT);hang();cand=null;let won=null,up=false;const shut=c=>{try{c.close()}catch(e){}};
 const giveUp=why=>{if(g!==gen||N.role!=='client')return;if(N.joined&&tries++<120){N.lost=true;N.status='';draw();clearTimeout(retryT);retryT=setTimeout(()=>{if(g===gen)dial()},3000);hang();return}close0();N.screen='join';UI.G?UI.quit():0;fail(why)};
 const use=c=>{if(g!==gen||(won&&won!==c)){shut(c);return false}if(!won){won=c;N.conn=c;clearTimeout(retryT);retryT=setTimeout(()=>{if(!N.joined||N.lost)giveUp('Chủ phòng không trả lời. Thử lại sau ít giây.')},15000)}return true};
 /* đang đi đường trung chuyển mà nối thẳng được thì chuyển sang nối thẳng */
 const upgrade=c=>{if(cand){shut(c);return}cand=c;const tryIt=()=>{if(cand!==c||g!==gen)return;if(!N.joined||!N.tok){setTimeout(tryIt,500);return}send(c,{t:'join',tok:N.tok});setTimeout(()=>{if(cand===c&&g===gen){cand=null;shut(c);dial()}},8000)};tryIt()};
 const wire=c=>{c.on('data',m=>{if(!m||typeof m!=='object'||g!==gen)return;
   if(m.t==='hi'&&won&&won!==c){if(won.relay&&!c.relay)upgrade(c);else shut(c);return}
   if(m.t==='hi'&&!use(c))return;
   if(c===cand){if(m.t==='welcome'){const l=relay;won=c;N.conn=c;cand=null;relay=null;lastHost=Date.now();msg(c,m).catch(()=>{});try{l&&l.close()}catch(e){}}else if(m.t==='denied'){cand=null;shut(c)}return}
   if(c!==won||(cand&&m.t==='closed'))return;lastHost=Date.now();msg(c,m).catch(()=>{})});
  c.on('gap',()=>{if(c===won)need()});const off=w=>()=>{if(c===cand)cand=null;if(g===gen&&c===won)giveUp(w)};c.on('close',off('Phòng đã đóng kết nối.'));c.on('error',off('Lỗi kết nối.'))};
 retryT=setTimeout(()=>{if(!won)giveUp(up?'Không tìm thấy phòng này. Kiểm tra lại mã phòng, và nhờ chủ phòng giữ trang game đang mở.':'Không kết nối được. Kiểm tra mạng rồi thử lại.')},22000);
 relay=TVLRelay.join(TAG+N.code,N.key,{up:()=>{up=true},no:why=>{if(g===gen&&!N.joined)msg(null,{t:'denied',why:why||'Sai mật khẩu phòng.'})},conn:c=>{if(won){c.close();return}wire(c);if(use(c)){lastHost=Date.now();msg(c,{t:'hi',nonce:c.nonce}).catch(()=>{})}}});
 const direct=n=>{const again=ms=>setTimeout(()=>{if(g===gen&&n<4&&!cand&&!(won&&!won.relay))direct(n+1)},ms);
  lib().then(()=>{if(g!==gen||(won&&!won.relay))return;const old=N.peer;try{old&&old.destroy()}catch(e){}
   const peer=N.peer=new Peer({debug:0,config:ICE});peer.on('open',()=>{if(g===gen&&N.peer===peer&&!(won&&!won.relay))wire(peer.connect(PREFIX+N.code,{reliable:true}))});peer.on('error',()=>{});again([15000,30000,60000,120000,0][n])}).catch(()=>again(15000))};
 direct(0)}
/* thiếu tin thì xin lại trạng thái */
function need(){const now=Date.now();if(now-needAt<700||!N.joined||N.lost)return;needAt=now;send(N.conn,{t:'need'})}
function hang(){const p=N.peer,l=relay,c=N.conn;N.peer=null;relay=null;N.conn=null;try{c&&c.relay&&c.end()}catch(e){}try{l&&l.close()}catch(e){}try{p&&p.destroy()}catch(e){}}
async function msg(c,m){
 if(m.t==='ping'){send(c,{t:'pong'});if(N.joined&&Number.isInteger(m.q)&&m.q!==lastQ)need();return}
 if(m.t==='ok'){if(pend&&pend.o.k===m.k){pend=null;clearInterval(pendT)}return}
 if(m.t==='hi'){send(c,N.tok?{t:'join',tok:N.tok}:{t:'join',proof:await sha(m.nonce+':'+N.key),name:N.form.name});return}
 if(m.t==='denied'){store(SEAT,null);N.joined=false;close0();N.screen='join';if(UI.G)UI.quit();return fail(clean(m.why,160)||'Không vào được phòng.')}
 if(m.t==='welcome'){clearTimeout(retryT);N.joined=true;N.lost=false;tries=0;N.seat=m.seat|0;N.tok=String(m.tok);store(SEAT,{code:N.code,tok:N.tok,k:N.key});N.status='';N.err='';if(!UI.G)N.screen='lobby';draw();return}
 if(!N.joined)return;
 if(m.t==='seat'){N.seat=m.seat|0;draw()}
 else if(m.t==='lobby'){N.seats=seatsIn(m.seats);const o=m.opt||{};N.opt={mode:['lord','commons','vote'].includes(o.mode)?o.mode:'vote',laps:[3,5,8].includes(o.laps)?o.laps:5,deal:!!o.deal};draw()}
 else if(m.t==='state'){if(Number.isInteger(m.q)&&m.e===hostEp&&m.q<lastQ)return;let S;try{S=tidy(scrub(JSON.parse(m.s)))}catch(e){return}if(!S)return;if(Number.isInteger(m.q)){lastQ=m.q;hostEp=m.e}N.seats=seatsIn(m.l);N.phase='game';N.screen=null;N.lost=false;UI.take(S);UI.showIntro()}
 else if(m.t==='toast')UI.toast(String(m.m).slice(0,200));
 else if(m.t==='tolobby'){N.phase='lobby';N.screen='lobby';UI.quit()}
 else if(m.t==='closed'){store(SEAT,null);N.joined=false;close0();N.screen='join';if(UI.G)UI.quit();fail(clean(m.why,160)||'Phòng đã đóng.')}}
const seatsIn=a=>(Array.isArray(a)?a:[]).slice(0,MAX).map(s=>({name:clean(s&&s.name),bot:!!(s&&s.bot),on:!!(s&&s.on)}));
/* dữ liệu từ máy khác: bỏ ký tự có thể chèn mã, ép kiểu các con số sẽ vẽ ra */
function scrub(v,d=0){if(d>8)return null;if(typeof v==='string')return v.replace(/[<>"`]/g,'');if(Array.isArray(v))return v.map(x=>scrub(x,d+1));if(v&&typeof v==='object'){const o={};for(const k of Object.keys(v))if(k!=='__proto__')o[k.replace(/[<>"`]/g,'')]=scrub(v[k],d+1);return o}return v}
function tidy(S){if(!S||!Array.isArray(S.players)||S.players.length<2||S.players.length>MAX||!S.own||!Array.isArray(S.ev)||!Array.isArray(S.log))return null;const I=v=>Math.trunc(+v)||0;
 S.players.forEach((p,i)=>{p.name=clean(p.name);p.c=i;['cash','pos','lap','jail','skip','broke','lux','free','got','paid'].forEach(k=>{p[k]=I(p[k])});p.pos=Math.min(Math.max(p.pos,0),DCD.N-1);p.out=!!p.out;p.bot=!!p.bot});
 ['treasury','works','cur','turn','eid','laps'].forEach(k=>{S[k]=I(S[k])});if(!S.players[S.cur])return null;S.law=S.law==='commons'?'commons':'lord';
 for(const k of Object.keys(S.own)){const o=S.own[k];if(!/^\d+$/.test(k)||+k>=DCD.N||!o||!S.players[o.p]){delete S.own[k];continue}o.imp=I(o.imp);o.mort=!!o.mort}
 S.ev=S.ev.filter(e=>e&&Number.isInteger(e.i)&&typeof e.k==='string');return S}
N.sendAct=a=>{if(N.lost)UI.toast('Đang mất kết nối với chủ phòng.');else{const j=JSON.stringify(a);if(pend&&JSON.stringify(pend.o.a)===j)return;
 /* chủ phòng chưa báo nhận thì tự gửi lại, chủ phòng không làm hai lần */
 actK=Math.max(actK+1,Date.now());pend={o:{t:'act',a,k:actK},n:0};clearInterval(pendT);pendT=setInterval(()=>{if(!pend||pend.n++>=4||N.lost){if(pend&&!N.lost)UI.toast('Mạng chậm, thao tác chưa tới chủ phòng. Bấm lại nhé.');pend=null;clearInterval(pendT);return}send(N.conn,pend.o)},1500);send(N.conn,pend.o)}};

/* ===================== CHUNG ===================== */
function close0(){gen++;clearTimeout(retryT);hang();conns=[];N.role='off';N.phase='off';N.screen=null;N.lost=false;N.joined=false;N.status='';N.seats=[];last='';lastQ=-1;hostEp='';pend=null;clearInterval(pendT)}
N.leave=()=>{const was=N.role;if(was==='host'){bcast({t:'closed',why:'Chủ phòng đã đóng phòng.'});store(ROOM,null)}else if(was==='client'){send(N.conn,{t:'leave'});if(N.phase!=='game')store(SEAT,null)}
 const p=N.peer,l=relay;N.peer=null;relay=null;N.conn=null;setTimeout(()=>{try{p&&p.destroy()}catch(e){}try{l&&l.close()}catch(e){}},500);const wait=N.screen==='wait';close0();if(wait)N.screen=was==='client'?'join':null};
N.link=()=>location.href.split(/[?#]/)[0]+'?phong='+N.code;
N.saved=()=>{const r=load(ROOM),s=load(SEAT);return{room:r&&r.v===1?clean(r.code,6):'',seat:s&&/^[a-f0-9]{64}$/.test(s.k||'')?clean(s.code,6):''}};
N.forget=k=>store(k==='room'?ROOM:SEAT,null);
setInterval(()=>{const now=Date.now();if(N.role==='host'){conns.slice().forEach(c=>{if(now-c.meta.last>DEAD){try{c.close()}catch(e){}drop(c)}else if(c.meta.seat==null)send(c,{t:'ping'})});bcast(game()?{t:'ping',q:seq}:{t:'ping'})}
 else if(N.role==='client'&&N.joined&&!N.lost&&lastHost&&now-lastHost>DEAD){N.lost=true;draw();dial()}},4000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&N.role==='client'&&N.joined){if(N.lost||Date.now()-lastHost>7000)dial();else need()}});
window.addEventListener('beforeunload',e=>{const S=game();if(N.role==='host'&&S&&S.phase!=='over'){e.preventDefault();e.returnValue=''}});
/* đang trong phòng thì giữ màn hình sáng (máy nào hỗ trợ): chủ phòng tắt màn hình là cả phòng đứng */
let wake=null;async function keepAwake(){const on=N.role!=='off'&&N.phase==='game'&&!document.hidden;try{if(on&&!wake&&navigator.wakeLock){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null})}else if(!on&&wake){const w=wake;wake=null;await w.release()}}catch(e){wake=null}}
setInterval(keepAwake,5000);document.addEventListener('visibilitychange',keepAwake);
const qp=new URLSearchParams(location.search).get('phong');if(qp&&/^[A-Za-z0-9]{6}$/.test(qp)){N.form.code=qp.toUpperCase();const s=load(SEAT),h=load(ROOM);if(!(h&&h.code===N.form.code)){N.screen='join';if(s&&s.code===N.form.code&&/^[a-f0-9]{64}$/.test(s.k||''))document.addEventListener('DOMContentLoaded',()=>N.rejoin())}}
})();
