/* Giao diện "Đất Của Ai?": vẽ từ trạng thái S của engine.js, phát lại sự kiện S.ev, gửi hành động. */
(function(){
'use strict';
const E=DCD,{T,ZONES,CARDS,WORKS}=E,COL=BOARD.colors||['#c0392b','#2563a8','#2e8b57','#d08a12','#7d4aa0','#0794a5'];
const $=s=>document.querySelector(s),app=document.documentElement;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=(s,n=16)=>String(s??'').replace(/[<>"'`&\\]/g,'').replace(/\s+/g,' ').trim().slice(0,n);
const store=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const load=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const SAVE='dcd-save',PREF='dcd-pref2';
const SPD=[['Chậm',.65],['Vừa',1],['Nhanh',2.5]];
const pref=Object.assign({mute:false,spd:0,follow:null,stop:true,hint:true,intro:false},load(PREF)||{});if(!SPD[pref.spd])pref.spd=0;Object.defineProperty(pref,'speed',{get(){return SPD[pref.spd][1]}});
const phone=()=>matchMedia('(max-width:860px)').matches;
const fig=c=>`<svg class="fig" viewBox="0 0 32 32" aria-hidden="true"><path d="M7 30c1-9 4-12 9-12s8 3 9 12z" fill="${c}" stroke="#26211a" stroke-width="1.4"/><circle cx="16" cy="15.5" r="4.6" fill="#f0cfa8" stroke="#26211a" stroke-width="1.2"/><path d="M16 3 4.5 14.5c6.5 2.6 16.500 2.6 23 0z" fill="#f2e2b4" stroke="#26211a" stroke-width="1.4" stroke-linejoin="round"/><path d="M8.500 15.600c4 1.200 11 1.200 15 0" stroke="${c}" stroke-width="1.600" fill="none"/></svg>`;
const pc=p=>COL[p.c%6];
const M=E.M,q=M;

/* ===================== ÂM THANH ===================== */
const SFX=(()=>{let ac,out,nb;
 const on=()=>{if(pref.mute)return false;try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();out=ac.createGain();out.gain.value=.5;const c=ac.createDynamicsCompressor();out.connect(c);c.connect(ac.destination);nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(ac.state==='suspended')ac.resume();return true}catch(e){return false}};
 const env=(t,a,d,g)=>{const n=ac.createGain();n.gain.setValueAtTime(0,t);n.gain.linearRampToValueAtTime(g,t+a);n.gain.exponentialRampToValueAtTime(.0004,t+a+d);n.connect(out);return n};
 const tone=(f,t,d,g,ty,f2)=>{t+=ac.currentTime;const o=ac.createOscillator();o.type=ty||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);o.connect(env(t,.005,d,g));o.start(t);o.stop(t+d+.1)};
 const noise=(t,d,fc,qv,g,ty)=>{t+=ac.currentTime;const s=ac.createBufferSource();s.buffer=nb;s.loop=true;const f=ac.createBiquadFilter();f.type=ty||'bandpass';f.frequency.value=fc;f.Q.value=qv;s.connect(f);f.connect(env(t,.003,d,g));s.start(t,Math.random()*.5);s.stop(t+d+.1)};
 const pluck=(f,t,g)=>{tone(f,t,.7,g,'triangle');tone(f*2,t,.35,g*.35);tone(f*3.01,t,.12,g*.2)};
 const drum=(t,f,g)=>{tone(f,t,.38,g,'sine',f*.42);noise(t,.06,f*9,1,g*.5)};
 const gong=(f,t,g)=>[1,1.52,2.03,2.74,3.6].forEach((k,i)=>tone(f*k,t,1.9-i*.3,g/(i+1)));
 const W=f=>(...a)=>{if(on())try{f(...a)}catch(e){UI.sfxErr=e}};
 return{click:W(()=>noise(0,.03,2400,3,.25)),step:W(far=>{if(far){noise(0,.45,700,1,.35);tone(300,0,.4,.15,'sine',640)}else{tone(520+Math.random()*60,0,.06,.28,'triangle',300);noise(0,.025,1500,4,.2)}}),
  dice:W(()=>{for(let i=0;i<9;i++)noise(i*.085+Math.random()*.03,.04,1800+Math.random()*1600,6,.5-i*.035);tone(190,.8,.09,.3,'triangle',120)}),
  coin:W(()=>{[1320,1760,2093].forEach((f,i)=>tone(f,i*.07,.18,.2))}),pay:W(()=>{tone(620,0,.14,.22,'triangle',420);noise(.04,.1,3000,2,.18);tone(420,.1,.18,.2,'triangle',260)}),
  buy:W(()=>{drum(0,170,.6);[392,523.25,659.25].forEach((f,i)=>pluck(f,.12+i*.09,.28))}),build:W(()=>{[0,.14,.28].forEach(t=>{noise(t,.05,1100,5,.6);tone(240,t,.07,.3,'triangle',160)});pluck(523.25,.42,.25)}),
  card:W(()=>{noise(0,.16,3800,1,.3,'highpass');pluck(587.33,.12,.22)}),jail:W(()=>{noise(0,.12,500,2,.6);gong(130,.06,.3)}),turn:W(()=>{pluck(440,0,.24);pluck(587.33,.1,.24)}),
  drum:W(()=>{drum(0,120,.7);drum(.22,120,.5)}),law:W(()=>{[0,.2,.36,.48,.58,.66,.73,.79].forEach((t,i)=>drum(t,115+i*3,.45));gong(196,.95,.4)}),gong:W(()=>gong(262,0,.4)),
  gavel:W(()=>{noise(0,.05,900,4,.8);tone(160,0,.12,.4,'triangle',90)}),bid:W(()=>{noise(0,.03,1500,5,.4);pluck(659.25,.02,.18)}),broke:W(()=>{[440,392,329.63,261.63].forEach((f,i)=>pluck(f,i*.2,.3));drum(.85,80,.6)}),
  win:W(()=>{[392,440,523.25,587.33,659.25,783.99].forEach((f,i)=>pluck(f,i*.12,.32));[0,.36,.72].forEach(t=>drum(t,120,.5));gong(262,.8,.35)}),error:W(()=>{tone(200,0,.14,.25,'triangle',150)})}})();

/* ===================== LỜI ===================== */
const LAW={lord:{n:'Luật Chủ Đất',s:'Tiền đất vào túi chủ đất',i:'house'},commons:{n:'Luật Làng Chung',s:'Tiền đất vào quỹ làng',i:'hands'}};
const pts=(law,g)=>law==='lord'?['Dừng ở đất của ai thì trả tiền đất và tiền công trình cho người đó. Đủ bộ một xóm, tiền đất gấp đôi.','Đong gạo, mua muối, sắm vải phải nộp thuế vào kho.','Hết tiền thì mất sạch tài sản vào tay chủ nợ và vào Nhà tế bần. Lần thứ hai là rời ván.','Hết vòng, ai nhiều tài sản nhất thì thắng.']
 :['Tiền đất vào quỹ làng, chủ đất cũng phải trả khi dừng ở đất mình. Công trình bạn dựng thì bạn vẫn thu tiền.','Bỏ thuế gạo, muối, vải.','Quỹ làng đủ tiền thì tự dựng lần lượt: giếng và cối xay chung, bến đò chung, trường làng, chợ phiên. Xong cả bốn thì chia tiền cho mọi người.','Hết tiền thì được xoá nợ, quỹ làng giúp tối đa 40 triệu.',`Đủ bốn công trình và ai cũng có từ ${g?q(g):'mức chung'} tài sản thì cả làng cùng thắng.`];
const ptsHTML=(law,g)=>`<ul class="pts">${pts(law,g).map(x=>`<li>${x}</li>`).join('')}</ul>`;
const cardFx=(c,S)=>{const v=c.v;switch(c.e){case'cash':return v>0?`<span class="pos">+${M(v)}</span>`:`<span class="neg">−${M(-v)}</span>`;case'each':return`Mỗi người khác đưa bạn ${M(v)}`;case'payeach':return`Bạn đưa mỗi người khác ${M(v)}`;case'go':return v?'Tới Gốc đa':'Về Cổng làng';case'back':return`Lùi ${v} ô`;case'ferry':return'Tới bến đò kế tiếp';case'jail':return E.work(S,2)?'Làng không còn nhà giam':'Vào Nhà giam';case'free':return'Giữ một Giấy thông hành';case'perimp':return`${M(v)} mỗi công trình`;case'perlot':return`${M(v)} mỗi thửa, nộp vào ${E.isC(S)?'quỹ làng':'kho'}`;case'build':return'Được dựng miễn phí một công trình';case'tithe':return'Nộp 1/10 tiền mặt';case'robin':return`Người nhiều tiền mặt nhất góp ${M(v)} cho người ít nhất`;case'allpay':return`Mỗi người nộp ${M(v)} vào ${E.isC(S)?'quỹ làng':'kho'}`;case'skip':return'Nghỉ lượt sau'}return''};

/* ===================== VÁN ĐANG CHƠI ===================== */
let G=null,M1=null,TR=null,tab='lang',sel=0,botT=0,boardP=null,bidV=0,bidKey='';
const online=()=>NET.role!=='off';
const ctrl=()=>online()?[NET.seat]:G.S.players.map((p,i)=>i).filter(i=>!G.S.players[i].bot);
const myActor=()=>{const a=E.actors(G.S),c=ctrl();const x=a.find(i=>c.includes(i)&&!G.S.players[i].bot);return x===undefined?-1:x};
const sleep=ms=>new Promise(r=>setTimeout(r,document.hidden?0:ms/pref.speed));
function boardReady(){return boardP||(boardP=BOARD.init($('#board'),E,{step:f=>SFX.step(f),tile:i=>{if(G){M1={t:'tile',i};SFX.click();drawModal()}},free:()=>marks()}))}

function showIntro(){if(!pref.intro){pref.intro=true;store(PREF,pref);M1={t:'intro',k:0};drawModal()}}
async function begin(S,o){o=o||{};G={S,seen:o.quiet?S.eid:0,playing:false,again:false,log:'',shown:S.players.map(p=>p.cash),turnLog:[],hold:false};TR=null;M1=null;tab=phone()?'':'lang';sel=online()?NET.seat:Math.max(0,S.players.findIndex(p=>!p.bot));
 const g=G;$('#home').hidden=true;$('#game').hidden=false;app.dataset.law=S.law;drawModal();draw();await boardReady();if(G!==g)return;BOARD.reset();BOARD.speed=pref.speed;BOARD.sync(S,true);
 const fol=pref.follow==null?phone():pref.follow;fol?BOARD.follow(S.cur):BOARD.overview();marks();draw();g.ready=true;advance()}
function quit(){G=null;clearTimeout(botT);M1=null;TR=null;BOARD.reset();$('#game').hidden=true;$('#home').hidden=false;app.dataset.law='lord';drawModal();home()}
/* trạng thái mới từ mạng */
function take(S){if(!G){begin(S,{quiet:true});return}G.S=S;advance()}
function dispatch(seat,a){if(!G||(G.playing&&!online()))return;
 if(NET.role==='client'){NET.sendAct(a);return}
 const e=E.act(G.S,seat,a);if(e){SFX.error();toast(e);return}commit()}
function remote(seat,a){if(!G)return'Ván chưa bắt đầu.';const e=E.act(G.S,seat,a);if(!e)commit();return e}
function commit(){if(NET.role==='host')NET.push(G.S);else if(!online())store(SAVE,G.S.phase==='over'?null:{v:1,S:G.S});advance()}
async function advance(){const g=G;if(!g)return;if(g.playing||!g.ready){g.again=true;return}g.playing=true;
 try{do{g.again=false;const S=g.S,evs=S.ev.filter(e=>e.i>g.seen);if(evs.length){if(phone()&&evs.some(e=>['turn','dice','card','auction','trade','vote'].includes(e.k)))tab='';drawChips();drawAct();drawTabs();$('#pane').classList.toggle('open',!!tab)}
   if(evs.length&&evs[0].i>g.seen+40){g.seen=S.eid}else for(const e of evs){if(G!==g)return;g.seen=e.i;await show(e,g.S,g);if(G!==g)return}
   BOARD.sync(g.S);app.dataset.law=g.S.law;g.shown=g.S.players.map(p=>p.cash);
  }while(g.again&&G===g)}finally{g.playing=false}
 if(G!==g)return;draw();next()}
const story=()=>G.turnLog.length?`<div class="story">${G.turnLog.slice(-6).map(m=>`<div>${esc(m)}</div>`).join('')}</div>`:'';
function next(){clearTimeout(botT);if(G)G.hold=false;if(!G||NET.role==='client'||G.S.phase==='over')return;const g=G,S=G.S,b=E.actors(S).find(i=>S.players[i].bot);if(b===undefined)return;
 botT=setTimeout(()=>{if(G!==g||g.playing)return;const i=E.actors(S).find(k=>S.players[k].bot);if(i===undefined)return;const a=E.bot(S,i);if(!a)return;if(a.a==='end'&&pref.stop&&!online()&&!g.go&&S.players.some(p=>!p.bot&&!p.out)){g.hold=true;draw();return}g.go=false;const e=E.act(S,i,a);if(e){E.act(S,i,{a:'end'})}commit()},(S.prompt&&S.prompt.t==='card'?1800:S.prompt?(S.prompt.t==='auction'?1300:1000):S.phase==='end'?400:800)/pref.speed)}
/* người rớt mạng để máy chơi thay */
function setBot(i,v){if(!G||NET.role==='client'||!G.S.players[i])return;G.S.players[i].bot=v;NET.push(G.S);draw();next()}
function kickSeat(i){if(!G)return;E.kick(G.S,i);commit()}

/* ---- phát lại sự kiện ---- */
async function show(e,S,g){const P=S.players[e.p];const mine=e.p!==undefined&&ctrl().includes(e.p);
 switch(e.k){
 case'log':g.log=e.m;cap(e.m);g.turnLog.push(e.m);await sleep(mine?250:650);break;
 case'turn':g.turnLog=[];if(BOARD.isFollow())BOARD.follow(e.p);chipsOn(e.p);if(mine){SFX.turn();if(!online())sel=e.p}await sleep(160);break;
 case'dice':BOARD.hideDice();SFX.dice();await BOARD.roll(e.d);cap(`${P.name} tung ${e.d[0]} + ${e.d[1]} = ${e.d[0]+e.d[1]}`);await sleep(320);break;
 case'move':if(BOARD.isFollow())BOARD.follow(e.p);await BOARD.move(S,e.p,e.path);await sleep(120);BOARD.hideDice();break;
 case'gain':money(e.p,e.v);SFX.coin();await sleep(380);break;
 case'pay':money(e.p,-e.v);if(typeof e.to==='number')money(e.to,e.v);SFX.pay();await sleep(480);break;
 case'own':SFX.buy();BOARD.pulse(e.tile);await sleep(300);break;
 case'build':SFX.build();BOARD.pulse(e.tile);await sleep(260);break;
 case'unbuild':SFX.pay();await sleep(120);break;
 case'card':SFX.card();await sleep(150);break;
 case'jail':SFX.jail();await sleep(250);break;
 case'auction':SFX.gavel();break;
 case'bid':SFX.bid();cap(`${P.name} trả ${M(e.v)}`,pc(P));chipTag(e.p,M(e.v));await sleep(mine?200:750);break;
 case'fold':cap(`${P.name} bỏ đấu giá`,pc(P));await sleep(350);break;
 case'sold':SFX.gavel();await banner(T[e.tile].i,`${P.name} mua ${T[e.tile].n}`,`Thắng đấu giá với ${M(e.v)}.`,1700,pc(P));break;
 case'nosale':SFX.gavel();await banner(T[e.tile].i,'Không ai mua',`${T[e.tile].n} vẫn chưa có chủ.`,1200);break;
 case'vote':SFX.drum();break;
 case'novote':SFX.gavel();break;
 case'law':app.dataset.law=e.law;SFX.law();BOARD.sync(S);await banner(LAW[e.law].i,LAW[e.law].n,e.law==='commons'?'Từ giờ tiền đất là của chung.':'Từ giờ tiền đất vào túi chủ đất.',1900);break;
 case'work':SFX.gong();BOARD.sync(S);await banner(['well','boat','school','stall'][e.w-1],WORKS[e.w-1].n,WORKS[e.w-1].d,1900);break;
 case'div':SFX.coin();await banner('coin','Chia tiền đất',`Mỗi người được ${M(e.v)} từ quỹ làng.`,1300);break;
 case'help':if(P)await banner('hands','Làng giúp '+P.name,e.v?`Xoá nợ và giúp ${M(e.v)}.`:'Xoá nợ, quỹ làng đang hết tiền.',1400);break;
 case'broke':SFX.broke();if(P)await banner('poor',P.name+' khánh kiệt',P.out?'Rời ván.':'Vào Nhà tế bần, nghỉ 2 lượt rồi làm lại.',1800);break;
 case'over':SFX.win();M1={t:'result'};drawModal();break}}
function chipTag(p,t){const c=$(`#chips [data-p="${p}"]`);if(!c)return;const f=document.createElement('span');f.className='btag';f.textContent=t;c.appendChild(f);setTimeout(()=>f.remove(),1500)}
function cap(m,color){const s=$('#cap span');if(!s)return;s.style.background=color||'';s.textContent=m;clearTimeout(cap.t);cap.t=setTimeout(()=>{if(!G||!G.playing)s.textContent=''},5000)}
async function banner(i,h,p,ms,color){$('#ban').innerHTML=`<div${color?` class="own" style="--pc:${color}"`:''}>${ICO.svg(i)}<h3>${esc(h)}</h3><p>${esc(p)}</p></div>`;await sleep(ms);$('#ban').innerHTML=''}
function money(p,v){if(!G||!v)return;G.shown[p]=(G.shown[p]||0)+v;const c=$(`#chips [data-p="${p}"]`);if(!c)return;const m=c.querySelector('.m');if(m)m.textContent=M(G.shown[p]);const f=document.createElement('span');f.className='flo '+(v>0?'p':'n');f.textContent=(v>0?'+':'−')+M(Math.abs(v));c.appendChild(f);setTimeout(()=>f.remove(),1200)}
function chipsOn(p){document.querySelectorAll('#chips .chip').forEach(c=>{const on=+c.dataset.p===p;c.classList.toggle('on',on);if(on&&c.parentNode.scrollWidth>c.parentNode.clientWidth)c.parentNode.scrollTo({left:c.offsetLeft-60,behavior:'smooth'})})}
function toast(m){const t=$('#toast');t.innerHTML=`<span>${esc(m)}</span>`;clearTimeout(toast.t);toast.t=setTimeout(()=>{t.innerHTML=''},2600)}

/* ===================== VẼ ===================== */
function draw(){if(!G){home();return}drawChips();drawLaw();drawAct();drawTabs();drawPane();if(M1)drawModal();
 $('#bRoom').hidden=!online();const n=$('#net'),lost=NET.role==='client'&&NET.lost;n.hidden=!lost;if(lost)n.textContent='Mất kết nối với chủ phòng, đang thử nối lại…'}
function drawChips(){const S=G.S;$('#chips').innerHTML=S.players.map((p,i)=>`<button class="chip${i===S.cur&&S.phase!=='over'?' on':''}${p.out?' out':''}" style="--pc:${pc(p)}" data-p="${i}" data-do="player" data-v="${i}" aria-label="${esc(p.name)}, ${M(p.cash)}">${fig(pc(p))}<span><b>${esc(p.name)}${p.bot?'<i>máy</i>':''}</b><span class="m">${M(G.playing?G.shown[i]:p.cash)}</span>${p.out?'<i>rời ván</i>':NET.isOff(i)?'<i class="neg">mất mạng</i>':p.poor?'<i>tế bần</i>':p.jail?'<i>bị giữ</i>':`<i>vòng ${Math.min(p.lap,S.laps)}/${S.laps}</i>`}</span></button>`).join('')}
function drawLaw(){const S=G.S,L=LAW[S.law];$('#lawtag').innerHTML=`${ICO.svg(L.i)}<span><b>${L.n}</b><span>${E.isC(S)?'Quỹ làng':'Kho'}: ${M(S.treasury)}</span></span>`}
function marks(){$('#bHome').innerHTML=ICO.svg('menu');$('#bRule').innerHTML=ICO.svg('book');$('#bRoom').innerHTML=ICO.svg('room');$('#bSnd').innerHTML=ICO.svg(pref.mute?'mute':'sound');$('#bFol').innerHTML=ICO.svg('eye');$('#bFol').setAttribute('aria-pressed',String(BOARD.isFollow()));$('#bSpd').textContent=SPD[pref.spd][0]}
const who=(i,s)=>{const p=G.S.players[i];return`<div class="who">${fig(pc(p))}<div><b>${esc(p.name)}</b><small>${s}</small></div></div>`};
const zc=i=>T[i].z?ZONES[T[i].z].c:'#857a63';
const th=(i,sub)=>`<div class="th" style="--z:${zc(i)}">${ICO.svg(T[i].i)}<div><b>${T[i].n}</b><small>${sub}</small></div></div>`;
const zoneName=i=>T[i].z?ZONES[T[i].z].n:T[i].k==='ferry'?'Bến đò':'';
const b=(d,t,o)=>`<button class="b ${o&&o.c||''}" data-do="${d}"${o&&o.v!==undefined?` data-v="${o.v}"`:''}${o&&o.off?' disabled':''}>${t}</button>`;
function drawAct(){const el=$('#act'),S=G.S;if(S.phase==='over'){el.innerHTML=`<div class="who"><div><b>Hết ván</b><small>${esc(S.log[0]?S.log[0].m:'')}</small></div></div><div class="row">${b('result','Xem kết quả',{c:'pri'})}${b('again',online()?(NET.role==='host'?'Về phòng chờ':'Rời phòng'):'Ván mới')}</div>`;return}
 if(G.playing&&S.prompt&&S.prompt.t==='auction'){el.style.minHeight='';el.innerHTML=bidBoard(S,S.prompt)+'<p class="mut">Đang đấu giá…</p>';return}
 if(G.playing){const h=el.offsetHeight;el.style.minHeight=Math.min(h,200)+'px';el.innerHTML=who(S.cur,'đang đi…');return}
 el.style.minHeight='';if(G.hold){el.innerHTML=who(S.cur,'vừa đi xong')+story()+`<div class="row">${b('goon','Tiếp',{c:'pri'})}${b('nostop','Đừng dừng nữa',{c:'sm gh'})}</div>`;return}const me=myActor();
 if(me<0){const a=E.actors(S);const x=a[0];const off=online()&&NET.isOff(x);el.innerHTML=who(x,off?'mất kết nối':'đang nghĩ…')+waitNote(S)+(off&&NET.role==='host'?`<div class="row">${b('sub','Cho máy chơi thay',{v:x,c:'pri'})}</div>`:'');return}
 const P=S.players[me],Q=S.prompt;el.innerHTML=(Q?prompt(S,Q,me,P):S.phase==='roll'?rollView(S,me,P):endView(S,me,P))+hint(S,Q,P)}
/* gợi ý một câu theo tình huống, tắt được trong danh mục */
function hint(S,Q,P){if(!pref.hint)return'';const C=E.isC(S);let t='';
 if(!Q)t=S.phase==='roll'?(P.jail?`Bị giữ thì không đi được. Nộp ${M(E.BAIL)} để ra ngay, hoặc thử tung ra hai mặt giống nhau.`:S.mode==='vote'&&P.lap>0&&!C&&E.worth(S,S.cur)<Math.max(...E.live(S).map(i=>E.worth(S,i)))*.7?'Bạn đang kém xa người giàu nhất. Gọi họp làng để đổi sang Luật Làng Chung có thể có lợi cho bạn.':'Tung xúc xắc để đi. Mỗi vòng qua Cổng làng được lĩnh công.')
  :'Trước khi hết lượt, bạn có thể dựng công trình trên đất của mình để thu thêm tiền.';
 else t={buy:T[Q.tile]&&P.cash<T[Q.tile].price?'Bạn chưa đủ giá gốc. Đem đấu giá thì bạn vẫn được trả giá thấp hơn cùng mọi người.':(C?'Theo Luật Làng Chung, tiền đất vào quỹ làng. Bạn chỉ có lời khi dựng công trình trên đất này.':'Mua đất thì người khác dừng ở đây phải trả tiền cho bạn. Gom đủ bốn thửa một xóm thì tiền đất gấp đôi.')+' Không mua thì những người khác đấu giá, bạn không được đấu lại.',auction:Q.alive&&Q.alive.length===1&&Q.who==null?`Mọi người khác đã bỏ. Trả giá sàn ${M(Q.min)} là mua được ngay, hoặc bấm Bỏ.`:'Trả cao nhất thì được thửa đất này. Đừng trả hết tiền, còn phải trả khi dừng ở đất người khác.',card:'Thẻ Chuyện làng bắt buộc phải làm theo.',lux:'Đồ quý chỉ cộng điểm lúc hết ván, trong ván không sinh tiền.',debt:'Bán công trình hoặc cầm đất để có tiền trả. Đất cầm không thu tiền, sau này chuộc lại được.',trade:'Xem đất này có giúp ai đủ bộ một xóm không rồi hãy đồng ý.',vote:'Luật Chủ Đất lợi cho người nhiều đất. Luật Làng Chung lợi cho người ít đất.'}[Q.t]||'';
 return t?`<p class="hint">${ICO.svg('alert')}<span>${t}</span></p>`:''}
/* bảng đấu giá: ai đang dẫn, ai tới lượt, ai đã bỏ, mỗi người một màu */
function bidBoard(S,Q){const lead=Q.who!=null?S.players[Q.who]:null;
 return th(Q.tile,`${zoneName(Q.tile)||'Đấu giá'}, giá gốc ${M(T[Q.tile].price)}, giá sàn ${M(Q.min||10)}`)
 +`<div class="lead" style="--pc:${lead?pc(lead):'#857a63'}">${lead?`${fig(pc(lead))}<span><b>${esc(lead.name)}</b> đang trả cao nhất</span><strong>${M(Q.bid)}</strong>`:`<span>Chưa ai trả giá</span><strong>từ ${M(Q.min||10)}</strong>`}</div>`
 +`<div class="bids">${(Q.all||Q.alive).map(i=>{const p=S.players[i];if(!p)return'';const out=!Q.alive.includes(i),top=Q.who===i,turn=Q.seat===i&&!out;const l=(Q.hist||[]).filter(x=>x.p===i).pop();return`<div class="bd${out?' out':''}${top?' top':''}${turn?' turn':''}" style="--pc:${pc(p)}">${fig(pc(p))}<b>${esc(p.name)}</b><span>${top?'cao nhất '+M(Q.bid):out?'đã bỏ':turn?'tới lượt':l?'đã trả '+M(l.v):'chờ lượt'}</span></div>`}).join('')}${Q.skip!=null&&S.players[Q.skip]?`<div class="bd out" style="--pc:${pc(S.players[Q.skip])}">${fig(pc(S.players[Q.skip]))}<b>${esc(S.players[Q.skip].name)}</b><span>không mua</span></div>`:''}</div>`}
const sharing=()=>!online()&&ctrl().length>1;
function waitNote(S){const Q=S.prompt;if(!Q)return'';switch(Q.t){case'buy':return`<p class="mut">Đang xem mua ${T[Q.tile].n}.</p>`;case'auction':return bidBoard(S,Q);case'card':return cardView(S,Q.card);case'debt':return`<p class="mut">Đang xoay ${M(Q.amt)} để trả: ${esc(Q.why)}.</p>`;case'trade':{const c=ctrl();return`<p class="mut">Đang xem đề nghị đổi của ${esc(S.players[Q.from].name)}.</p>`+(c.includes(Q.from)&&!S.players[Q.from].bot?`<div class="row">${b('cancel','Rút lại đề nghị',{c:'sm'})}</div>`:'')}case'vote':return'<p class="mut">Cả làng đang bỏ phiếu.</p>'}return''}
const cardView=(S,c)=>`<div class="cardv">${ICO.svg('scroll')}<h3>${CARDS[c].n}</h3><p>${CARDS[c].d}</p><em>${cardFx(CARDS[c],S)}</em></div>`;
function rollView(S,me,P){const stuck=P.jail>0;const canCall=S.mode==='vote'&&P.called!==P.lap;
 return who(me,stuck?`Đang bị giữ: tung đôi thì được ra. Lần thứ ba phải nộp ${M(E.BAIL)}.`:`Đang ở ${T[P.pos].n}, còn ${q(P.cash)}`)
 +`<div class="row">${b('roll',ICO.svg('dice')+'Tung xúc xắc',{c:'pri'})}${stuck?b('bail',`Nộp ${M(E.BAIL)} để ra`,{off:P.cash<E.BAIL}):''}</div>
 <div class="row">${b('trade',ICO.svg('swap')+'Trao đổi',{c:'sm'})}${S.mode==='vote'?b('call',ICO.svg('law')+(canCall?'Gọi họp làng':'Đã họp vòng này'),{c:'sm',off:!canCall}):''}</div>`}
function endView(S,me,P){const can=Object.keys(S.own).map(Number).filter(k=>E.canBuild(S,me,k)&&P.cash>=ZONES[T[k].z].cost).length;
 return who(me,`Đã tới ${T[P.pos].n}, còn ${q(P.cash)}`)+story()+`<div class="row">${b('end','Hết lượt',{c:'pri'})}</div><div class="row">${b('tab',ICO.svg('house')+(can?`Dựng công trình`:'Đất của tôi'),{c:'sm',v:'dat'})}${b('trade',ICO.svg('swap')+'Trao đổi',{c:'sm'})}</div>`}
function prompt(S,Q,me,P){
 if(Q.t==='vote'){const L=LAW[Q.to];return who(me,`${esc(S.players[Q.by].name)} gọi họp làng`)+`<div class="lawbox" style="margin-bottom:11px"><b>Chuyển sang ${L.n}?</b>${L.s}. Quá nửa người chơi thuận thì đổi luật ngay.</div><div class="row">${b('vote','Thuận',{c:'pri',v:1})}${b('vote','Không thuận',{v:0})}</div>`}
 if(Q.t==='buy'){const t=T[Q.tile],C=E.isC(S),n=t.k==='lot'?E.zoneLots(t.z):T.map((x,i)=>i).filter(i=>T[i].k==='ferry'),m=n.filter(k=>S.own[k]&&S.own[k].p===me).length,ok=P.cash>=t.price;
  const inc=t.k==='lot'?(C?`<dt>Tiền đất mỗi lượt khách</dt><dd>${M(t.rent)} → quỹ làng</dd><dt>Mỗi công trình bạn thu</dt><dd>${M(E.impRent(Q.tile))}</dd>`:`<dt>Khách dừng trả bạn</dt><dd>${M(t.rent)} (đủ bộ ${M(t.rent*2)})</dd><dt>Thêm mỗi công trình</dt><dd>+${M(E.impRent(Q.tile))}</dd>`):(E.work(S,1)?`<dt>Đò chung của làng</dt><dd>không thu tiền</dd>`:`<dt>Khách trả bạn (1, 2, 3 bến)</dt><dd>${E.FARE.slice(1).join(', ')} tr</dd>`);
  return th(Q.tile,`${zoneName(Q.tile)}, bạn có ${m}/${n.length}`)+`<dl class="kv">${inc}<dt>Giá</dt><dd>${M(t.price)}</dd><dt class="sum">Tiền của bạn</dt><dd class="sum">${M(P.cash)} → <span class="${ok?'':'neg'}">${M(P.cash-t.price)}</span></dd></dl><div class="row">${b('buy',ok?`Mua ${M(t.price)}`:'Không đủ tiền',{c:'pri',off:!ok})}${b('decline',ok?'Không mua':'Đem đấu giá')}</div>`}
 if(Q.t==='auction'){const t=T[Q.tile],k=Q.tile+'|'+Q.bid+'|'+me;const min=E.minBid(Q);if(bidKey!==k){bidKey=k;bidV=min}bidV=Math.min(Math.max(bidV,min),P.cash);
  return bidBoard(S,Q)+`<div class="mybid" style="--pc:${pc(P)}">${fig(pc(P))}<span>${sharing()?`Đưa máy cho <b>${esc(P.name)}</b>: tới lượt trả giá`:'<b>Tới lượt bạn</b> trả giá'}<small>Đang có ${M(P.cash)}</small></span></div>`+`<div class="cash" style="margin-bottom:10px">${b('bidadd','−5',{c:'sm',v:-5,off:bidV-5<min})}<output>${M(bidV)}</output>${b('bidadd','+5',{c:'sm',v:5,off:bidV+5>P.cash})}${b('bidadd','+20',{c:'sm',v:20,off:bidV+20>P.cash})}</div><div class="row">${b('bid',`Trả ${M(bidV)}`,{c:'pri'})}${b('fold','Bỏ, không mua')}</div>`}
 if(Q.t==='lux')return th(Q.tile,`Giá ${M(E.LUXC)}`)+`<p>Món đồ này tính ${M(E.LUXV)} tài sản cuối ván, nhưng không bán lại được và mất khi khánh kiệt.</p><div class="row">${b('lux',`Sắm, ${M(E.LUXC)}`,{c:'pri',v:1})}${b('lux','Thôi',{v:0})}</div>`;
 if(Q.t==='card')return who(me,'gặp Chuyện làng')+cardView(S,Q.card)+`<div class="row">${b('card','Làm theo thẻ',{c:'pri'})}</div>`;
 if(Q.t==='debt'){const need=Q.amt-P.cash,ok=need<=0;const L=Object.keys(S.own).map(Number).filter(k=>S.own[k].p===me&&T[k].price),sellI=L.filter(k=>S.own[k].imp),mo=L.filter(k=>!S.own[k].imp&&!S.own[k].mort),none=!sellI.length&&!mo.length;
  return who(me,`phải trả ${M(Q.amt)}: ${esc(Q.why)}`)+`<dl class="kv"><dt>Tiền mặt</dt><dd>${M(P.cash)}</dd><dt>${ok?'Đủ để trả':'Còn thiếu'}</dt><dd class="${ok?'pos':'neg'}">${ok?'':M(need)}</dd></dl>`
  +(ok?'':sellI.map(k=>`<div class="row" style="margin-bottom:6px">${b('unbuild',`Bán công trình ở ${T[k].n}: +${M(Math.floor(ZONES[T[k].z].cost/2))}`,{c:'sm',v:k})}</div>`).join('')+mo.map(k=>`<div class="row" style="margin-bottom:6px">${b('mort',`Cầm ${T[k].n}: +${M(Math.floor(T[k].price/2))}${T[k].k==='lot'&&!E.isC(S)?`, mất ${M(E.landRent(S,k))} tiền đất mỗi lượt khách`:''}`,{c:'sm',v:k})}</div>`).join(''))
  +`<div class="row">${ok?b('paydebt',`Trả ${M(Q.amt)}`,{c:'pri'}):none?b('broke',E.isC(S)?'Nhờ làng xoá nợ':'Chịu khánh kiệt',{c:'pri'}):''}</div>`}
 if(Q.t==='trade'){const F=S.players[Q.from];const li=(l,c)=>l.map(k=>`<li>${T[k].n}${S.own[k]&&S.own[k].mort?' (đang cầm)':''}</li>`).join('')+(c>0?`<li>${q(c)}</li>`:'')||'<li>không gì cả</li>';
  return who(me,`${esc(F.name)} muốn đổi với bạn`)+`<div class="tr2" style="margin-bottom:11px"><div><b>Bạn nhận</b><ul class="pts">${li(Q.give,Q.cash)}</ul></div><div><b>Bạn đưa</b><ul class="pts">${li(Q.get,-Q.cash)}</ul></div></div><div class="row">${b('accept','Đồng ý',{c:'pri'})}${b('reject','Từ chối')}</div>`}
 return''}
/* ---- ngăn bên dưới ---- */
const TABS=[['dat','house','Đất'],['lang','law','Làng'],['nk','scroll','Nhật ký']];
function drawTabs(){$('#tabs').innerHTML=TABS.map(t=>`<button role="tab" aria-selected="${tab===t[0]}" data-do="tab" data-v="${t[0]}">${ICO.svg(t[1])}${t[2]}</button>`).join('')}
const canManage=i=>{const S=G.S,Q=S.prompt;return!G.playing&&ctrl().includes(i)&&!S.players[i].bot&&((S.cur===i&&!Q&&(S.phase==='roll'||S.phase==='end'))||(Q&&Q.t==='debt'&&Q.seat===i))};
const huts=(o,p)=>o.imp?`<span class="huts" style="--pc:${pc(p)}">${'<i></i>'.repeat(o.imp)}</span> `:'';
function propActs(S,k){const o=S.own[k],t=T[k];if(!o||!t.price||!canManage(o.p))return'';const P=S.players[o.p],debt=!!S.prompt;let h='';
 if(t.k==='lot'&&!debt){const c=ZONES[t.z].cost,max=E.ownsZone(S,o.p,t.z)?E.MAXIMP:2;if(!o.mort)h+=o.imp<max?b('build',`Dựng −${M(c)}`,{c:'sm',v:k,off:P.cash<c}):`<span class="mut" style="font-size:12.5px;align-self:center">${max<E.MAXIMP?'Đủ bộ xóm mới dựng được thứ 3':'Đã dựng tối đa'}</span>`}
 if(o.imp)h+=b('unbuild',`Bán công trình +${M(Math.floor(ZONES[t.z].cost/2))}`,{c:'sm gh',v:k});
 else if(!o.mort)h+=b('mort',`Cầm +${M(Math.floor(t.price/2))}`,{c:'sm gh',v:k});
 if(o.mort&&!debt){const c=Math.ceil(t.price*.55);h+=b('redeem',`Chuộc −${M(c)}`,{c:'sm',v:k,off:P.cash<c})}
 return h?`<div class="acts">${h}</div>`:''}
function rentTxt(S,k){const o=S.own[k],t=T[k];if(t.k==='util')return E.work(S,0)?'Làng dùng chung, miễn phí':`Thu ${M(E.due(S,k).imp)} mỗi lượt khách`;if(o.mort)return'Đang cầm, không thu tiền';const d=E.due(S,k);if(t.k==='ferry')return E.work(S,1)?'Bến chung, miễn phí':`Thu ${M(d.imp)} mỗi lượt khách`;
 return E.isC(S)?`Chủ thu ${M(d.imp)}, quỹ làng thu ${M(d.land)}`:`Thu ${M(d.land+d.imp)} mỗi lượt khách${E.ownsZone(S,o.p,t.z)?' (đủ bộ)':''}`}
function paneDat(S){const i=sel<S.players.length?sel:0,P=S.players[i];const L=Object.keys(S.own).map(Number).filter(k=>S.own[k].p===i);let h=`<div class="who">${fig(pc(P))}<div><b>${esc(P.name)}</b><small>Tiền mặt ${q(P.cash)}, tổng tài sản ${q(E.worth(S,i))}</small></div></div>`;
 if(P.lux)h+=`<p class="mut">Đồ quý: ${P.lux} món, tính ${M(P.lux*E.LUXV)}.</p>`;if(P.free)h+=`<p class="mut">Giấy thông hành: ${P.free}.</p>`;
 if(!L.length)return h+'<p class="mut" style="margin-top:8px">Chưa có thửa đất nào.</p>';
 const grp=(n,c,l,all)=>{if(!l.length)return'';h+=`<div class="zn" style="--z:${c}">${n}<small>${l.length}/${all}</small></div>`+l.map(k=>{const o=S.own[k];return`<div class="prop${o.mort?' mort':''}">${ICO.svg(T[k].i)}<div data-do="tile" data-v="${k}"><b>${T[k].n}</b><small>${huts(o,P)}${rentTxt(S,k)}</small></div>${b('tile','Xem',{c:'sm gh',v:k})}${propActs(S,k)}</div>`}).join('')};
 for(const z in ZONES)grp(ZONES[z].n,ZONES[z].c,L.filter(k=>T[k].z===z),4);grp('Bến đò','#2f8f9d',L.filter(k=>T[k].k==='ferry'),3);grp('Giếng, cối xay','#5aa9d6',L.filter(k=>T[k].k==='util'),2);return h}
function stack(S){const w=S.players.map((p,i)=>E.worth(S,i)),t=w.reduce((a,x)=>a+x,0)||1,r=w.map((v,i)=>i).sort((x,y)=>w[y]-w[x]);
 return`<div class="stack" role="img" aria-label="Phần tài sản của từng người">${w.map((v,i)=>v>0?`<i style="flex:${v};background:${pc(S.players[i])}" title="${esc(S.players[i].name)}: ${M(v)} (${Math.round(v/t*100)}%)"></i>`:'').join('')}</div><table class="wt"><tr><th>Người chơi</th><th>Tiền mặt</th><th>Tài sản</th><th>Phần</th></tr>${r.map(i=>`<tr><td><span class="sw" style="background:${pc(S.players[i])}"></span>${esc(S.players[i].name)}</td><td>${M(S.players[i].cash)}</td><td>${M(w[i])}</td><td>${Math.round(w[i]/t*100)}%</td></tr>`).join('')}</table>`}
function paneLang(S){const C=E.isC(S),g=E.gini(S);let h=`<div class="lawbox"><b>${LAW[S.law].n}</b>${ptsHTML(S.law,E.goal(S))}</div>`;
 h+=`<h3>Của cải trong làng</h3>${stack(S)}<p class="mut" style="font-size:13px;margin-top:6px">Chênh lệch giàu nghèo: <b>${Math.round(g*100)}/100</b>. 0 là ai cũng bằng nhau, 100 là một người có tất cả.</p>`;
 h+=`<h3>${C?'Quỹ làng':'Kho'}: ${M(S.treasury)}</h3>`;
 if(!C&&!S.works)h+=`<p class="mut">Theo Luật Chủ Đất, tiền trong kho nằm yên. Đổi sang Luật Làng Chung thì số tiền này được dùng để dựng công trình chung.</p>`;
 WORKS.forEach((w,k)=>{const done=S.works>k,nx=S.works===k;h+=`<div class="wk${done?'':' off'}">${ICO.svg(['well','boat','school','stall'][k])}<b>${w.n}</b><span class="num">${done?(C?'đã dựng':'đã dựng, đang bỏ không'):M(w.cost)}</span><small>${w.d}${nx&&C?`<span class="prog" style="display:block"><i style="width:${Math.min(100,S.treasury/w.cost*100)}%"></i></span>`:''}</small></div>`});
 if(C&&S.works>=WORKS.length){h+=`<h3>Cả làng cùng thắng</h3><p class="mut" style="font-size:13px">Khi ai cũng có từ ${q(E.goal(S))}.</p>`;E.live(S).forEach(i=>{const v=E.worth(S,i),m=E.goal(S);h+=`<div style="font-size:13.5px;margin-top:6px">${esc(S.players[i].name)} <b class="num">${M(v)}</b> / ${M(m)}<div class="prog"><i style="width:${Math.min(100,v/m*100)}%;background:${pc(S.players[i])}"></i></div></div>`})}
 return h}
function drawPane(){const p=$('#pane');p.classList.toggle('open',!!tab);const y=p.scrollTop,S=G.S,same=p.dataset.t===tab+sel;p.dataset.t=tab+sel;
 p.innerHTML=(tab?`<div class="ph"><b>${TABS.find(t=>t[0]===tab)[2]}</b><button class="x" data-do="tabx" aria-label="Đóng">×</button></div>`:'')+(tab==='dat'?paneDat(S):tab==='lang'?paneLang(S):tab==='nk'?S.log.slice(0,80).map(l=>`<div class="lg">${esc(l.m)}</div>`).join(''):'');p.scrollTop=same?y:0}

/* ---- hộp ---- */
function drawModal(){const m=$('#modal'),x=$('#mbox');if(!M1){m.hidden=true;x.innerHTML='';delete x.dataset.t;return}
 const f={tile:mTile,intro:mIntro,rules:mRules,trade:mTrade,result:mResult,room:mRoom,menu:mMenu}[M1.t];const r=f();if(!r){M1=null;m.hidden=true;return}
 const old=x.querySelector('.mb'),y=old&&x.dataset.t===M1.t?old.scrollTop:0;x.dataset.t=M1.t;x.className=r.w?'wide':'';x.innerHTML=`<div class="mh"><h2>${r.h}</h2><button class="x" data-do="close" aria-label="Đóng">×</button></div><div class="mb">${r.b}</div>${r.f?`<div class="mf">${r.f}</div>`:''}`;m.hidden=false;const nb=x.querySelector('.mb');if(nb)nb.scrollTop=y;if(r.after)r.after(x)}
function mTile(){const S=G.S,i=M1.i,t=T[i],o=S.own[i],z=t.z&&ZONES[t.z],C=E.isC(S);let h='';const on=S.players.map((p,k)=>k).filter(k=>!S.players[k].out&&S.players[k].pos===i);
 if(t.k==='lot'){const r=t.rent,m=z.imp,row=(a,x,y)=>`<tr><td>${a}</td><td>${x}</td><td>${y}</td></tr>`;h+=`<p>${z.n}. Giá ${q(t.price)}, dựng công trình ${q(z.cost)}.</p><table class="wt" style="margin-top:10px"><tr><th>Khách dừng phải trả</th><th>Chủ Đất</th><th>Làng Chung</th></tr>${row('Đất trống',M(r),M(r)+' vào quỹ')}${row('Đủ bộ '+z.n,M(r*2),M(r)+' vào quỹ')}${[1,2,3].map(n=>row(n+' công trình'+(n===3?' (cần đủ bộ)':''),M(n===3?r*2+n*m:r+n*m),`${M(r)} vào quỹ + ${M(n*m)}`)).join('')}</table>`}
 else if(t.k==='ferry')h+=`<p>Bến đò, giá ${q(t.price)}. Khách trả chủ bến ${M(E.FARE[1])} nếu chủ có một bến, ${M(E.FARE[2])} nếu hai bến, ${M(E.FARE[3])} nếu cả ba. Khi làng dựng bến đò chung thì đi miễn phí.</p>`;
 else h+=`<p>${{util:`Ai đến đầu tiên được giữ quyền thu ${M(t.fee)} mỗi lượt khách, không phải mua. Giữ cả giếng và cối xay thì thu gấp đôi. Khi làng có giếng chung thì miễn phí.`,gate:`Đi qua lĩnh công ${M(E.wage(S))}, dừng đúng ô thêm 20 triệu. Mỗi lần qua cổng tính một vòng.`,card:'Rút một thẻ Chuyện làng. Tung đôi cũng được rút thêm một thẻ.',need:`Luật Chủ Đất: nộp ${M(t.amt)} thuế vào kho. Luật Làng Chung: không phải nộp.`,jail:`Đi ngang qua thì không sao. Bị giữ thì tung đôi để ra, hoặc nộp ${M(E.BAIL)}. Khi có trường làng, nhà giam thành trường: dừng ở đây được học bổng ${M(E.SCHOOL)}.`,lux:`Sắm một món giá ${M(E.LUXC)}, cuối ván tính ${M(E.LUXV)}.`,legacy:`Nhận ${M(t.amt)} của để dành.`,park:'Nghỉ chân dưới gốc đa, không có gì xảy ra.',forbid:'Dừng ở đây là bị giữ vào Nhà giam. Khi làng có trường thì đất này mở cửa.',poor:'Người khánh kiệt nghỉ ở đây 2 lượt rồi về Cổng làng với 60 triệu. Dừng ở đây bình thường thì không sao.'}[t.k]}</p>`;
 if(o){const P=S.players[o.p];h+=`<h3>Chủ: ${esc(P.name)}</h3><p>${huts(o,P)}${o.imp?o.imp+' công trình. ':''}${rentTxt(S,i)}.</p><div class="prop" style="border:0;padding:8px 0 0">${propActs(S,i)}</div>`}else if(t.price)h+='<p class="mut" style="margin-top:10px">Chưa có chủ.</p>';
 if(on.length)h+=`<p class="mut" style="margin-top:10px">Đang đứng ở đây: ${on.map(k=>esc(S.players[k].name)).join(', ')}.</p>`;
 return{h:`<span style="display:flex;align-items:center;gap:10px"><span style="width:36px">${ICO.svg(t.i,'')}</span>${t.n}</span>`,b:h}}
function mRules(){return{h:'Luật chơi',w:1,b:`<h3>Ý của trò chơi</h3><p>Một bàn cờ, hai bộ luật. Cùng một làng, cùng những thửa đất, chỉ khác một điều: tiền đất vào túi chủ đất hay vào quỹ chung. Chơi thử cả hai rồi so kết quả.</p>
 <h3>Trong lượt</h3><p>Tung hai xúc xắc, đi theo số điểm, làm theo ô dừng lại. Tung đôi được rút thêm một thẻ Chuyện làng. Trước khi tung hoặc trước khi hết lượt, bạn có thể dựng công trình, cầm, chuộc hoặc trao đổi đất.</p><p>Mỗi người bắt đầu với ${M(E.START)}. Qua Cổng làng lĩnh công ${M(E.WAGE)}, dừng đúng cổng thêm 20.</p>
 <h3>Đất và công trình</h3><p>Dừng ở đất chưa có chủ thì mua theo giá ghi trên ô. Không mua thì những người khác đấu giá, giá sàn bằng nửa giá gốc; người đủ tiền mà không mua thì không được đấu lại, người thiếu tiền thì được. Mỗi lần trả phải hơn ít nhất 5 triệu, ai bỏ là thôi. Mỗi thửa dựng được 2 công trình; có đủ bốn thửa của một xóm thì dựng được 3. Bán lại công trình được nửa giá. Cầm đất được nửa giá mua, chuộc lại mất 55% giá mua.</p>
 <h3 style="color:#8f2e1e">Luật Chủ Đất</h3>${ptsHTML('lord')}<h3 style="color:#2a5729">Luật Làng Chung</h3>${ptsHTML('commons')}<p>Mức chung tuỳ số người: 2 người 750 triệu, 3 người 690 triệu, 4 người 630 triệu, 5 người 540 triệu, 6 người 470 triệu. Tiền mua đất cũng vào quỹ làng.</p>
 <h3>Họp làng</h3><p>Ở kiểu chơi Họp làng, ván bắt đầu bằng Luật Chủ Đất. Trước khi tung xúc xắc, mỗi vòng một lần, bạn có thể gọi họp để đổi luật. Quá nửa người chơi thuận thì luật đổi ngay, có thể đổi qua đổi lại.</p>
 <h3>Kết thúc</h3><p>Khi có người đi đủ số vòng đã chọn, chơi nốt vòng lượt đó rồi cộng tài sản: tiền mặt, giá đất (đất đang cầm tính nửa), tiền công trình, đồ quý. Ai cao nhất thì thắng. Ván cũng dừng khi chỉ còn một người, hoặc khi cả làng cùng thắng.</p>
 <h3>Nguồn gốc</h3><p>Lizzie Magie đăng ký bằng sáng chế The Landlord's Game năm 1904 và bản sửa năm 1924 để cho thấy tiền thuê đất làm người chơi giàu nghèo ra sao. Trò này dựa trên cơ chế trong hai bằng sáng chế đó, nay đã thuộc phạm vi công cộng. Bản đồ làng, thẻ, giá tiền, hình vẽ, phần họp làng và cách dùng quỹ làng là làm mới.</p>`}}
const INTRO=[['hat','Bạn đang làm gì?','Bạn là người trong làng. Đi vòng quanh làng, mua đất, dựng nhà, trả tiền và thu tiền. Một vòng là một năm, qua Cổng làng lĩnh công 70 triệu.'],
 ['dice','Một lượt có ba bước','1. Tung xúc xắc, quân tự đi. 2. Ô dừng lại hỏi gì thì bạn chọn: mua đất, rút thẻ, trả tiền. 3. Dựng công trình nếu muốn, rồi bấm Hết lượt.'],
 ['house','Luật Chủ Đất','Dừng ở đất của ai thì trả tiền cho người đó. Ai gom nhiều đất thì giàu dần, người ít đất nghèo dần, có thể khánh kiệt. Hết ván, ai nhiều tài sản nhất thì thắng.'],
 ['hands','Luật Làng Chung','Tiền đất không vào túi ai mà vào quỹ làng. Quỹ dựng giếng, bến đò, trường, chợ cho mọi người dùng rồi chia tiền lại. Dựng đủ bốn công trình và không ai quá nghèo thì cả làng cùng thắng.'],
 ['law','Họp làng là gì?','Ván bắt đầu bằng Luật Chủ Đất. Thấy thiệt thì bấm Gọi họp làng trước khi tung xúc xắc. Quá nửa người chơi đồng ý thì luật đổi ngay. Đây là điểm chính của trò này.']];
function mIntro(){const k=M1.k,n=INTRO.length,s=INTRO[k];return{h:'Cách chơi',b:`<div class="intro">${ICO.svg(s[0])}<h3>${s[1]}</h3><p>${s[2]}</p><div class="dots" aria-label="Trang ${k+1} trên ${n}">${INTRO.map((x,i)=>`<i class="${i===k?'on':''}"></i>`).join('')}</div></div>`,f:`<div class="row">${k?b('intro','Quay lại',{v:k-1}):b('close','Bỏ qua',{c:'gh'})}${k<n-1?b('intro','Tiếp',{c:'pri',v:k+1}):b('close','Bắt đầu chơi',{c:'pri'})}</div>`}}
function mMenu(){const on=online(),h=NET.role==='host';if(M1.ask)return{h:on?(h?'Đóng phòng?':'Rời phòng?'):'Về màn đầu?',b:`<p>${on?(h?'Mọi người sẽ bị ngắt khỏi ván.':'Bạn có thể vào lại bằng nút Vào lại ở màn đầu.'):'Ván đang chơi được lưu trên máy này, lần sau bấm Chơi tiếp.'}</p>`,f:`<div class="row">${b('leave',on?(h?'Đóng phòng':'Rời phòng'):'Về màn đầu',{c:'pri'})}${b('close','Ở lại')}</div>`};
 return{h:'Đất Của Ai?',b:`<div class="menu">${b('close','Chơi tiếp',{c:'pri'})}${b('intro',ICO.svg('eye')+'Cách chơi trong 1 phút',{v:0})}${b('rules',ICO.svg('book')+'Luật đầy đủ')}${b('togstop',ICO.svg('gavel')+(pref.stop?'Đang dừng sau mỗi lượt máy':'Không dừng sau lượt máy'))}${b('toghint',ICO.svg('alert')+(pref.hint?'Đang bật gợi ý':'Đang tắt gợi ý'))}${on?b('room',ICO.svg('room')+'Phòng online'):''}${b('mute',ICO.svg(pref.mute?'mute':'sound')+(pref.mute?'Bật âm thanh':'Tắt âm thanh'))}${b('ask',ICO.svg('home')+(on?(h?'Đóng phòng':'Rời phòng'):'Về màn đầu'))}</div>`}}
function mRoom(){const h=NET.role==='host',S=G.S;return{h:'Phòng '+esc(NET.code),b:`${NET.seats.map((s,i)=>`<div class="prop" style="grid-template-columns:auto 1fr auto">${fig(COL[i%6])}<div><b>${esc(s.name)}${i===NET.seat?' (bạn)':''}</b><small>${s.bot?'máy':i===0?'chủ phòng':s.on?'đang kết nối':'mất kết nối'}${!s.bot&&S.players[i]&&S.players[i].bot?', máy đang chơi thay':''}</small></div>${h&&i&&!s.bot&&S.players[i]&&!S.players[i].out&&!s.on?`<span class="row">${S.players[i].bot?'':b('sub','Máy chơi thay',{c:'sm',v:i})}${b('kick','Loại',{c:'sm gh',v:i})}</span>`:'<span></span>'}</div>`).join('')}<p class="mut" style="margin-top:12px">${h?'Ván chạy trên máy bạn: giữ trang này mở.':'Nếu rớt mạng, mở lại trang và bấm Vào lại.'}</p>`,f:`<div class="row">${b('copy','Chép link mời')}${b('ask',h?'Đóng phòng':'Rời phòng',{c:'gh'})}</div>`}}
/* trao đổi */
function mTrade(){const S=G.S,me=TR.me;if(S.cur!==me||S.prompt||G.playing||S.phase==='over')return null;const others=E.live(S).filter(i=>i!==me);if(!others.length)return null;if(!others.includes(TR.to))TR.to=others[0];
 const list=(p,set,k)=>{const l=Object.keys(S.own).map(Number).filter(x=>S.own[x].p===p);return l.length?l.map(x=>`<button class="pick" style="--z:${zc(x)}" data-do="${k}" data-v="${x}" aria-pressed="${set.includes(x)}"${S.own[x].imp?' disabled':''}>${ICO.svg(T[x].i)}<span>${T[x].n}${S.own[x].imp?'<br><small class="mut">có công trình</small>':S.own[x].mort?'<br><small class="mut">đang cầm</small>':''}</span></button>`).join(''):'<p class="mut">Không có đất.</p>'};
 const A=S.players[me],Bp=S.players[TR.to];TR.cash=Math.max(-Bp.cash,Math.min(A.cash,TR.cash));const ok=TR.give.length||TR.get.length;
 return{h:'Trao đổi',w:1,b:`<div class="row">${others.map(i=>`<button class="b sm" data-do="trto" data-v="${i}" aria-pressed="${i===TR.to}" style="${i===TR.to?'background:var(--ink);color:var(--paper)':''}">${esc(S.players[i].name)}</button>`).join('')}</div><div class="tr2" style="margin-top:12px"><div><b>Bạn đưa</b>${list(me,TR.give,'trg')}</div><div><b>Bạn lấy của ${esc(Bp.name)}</b>${list(TR.to,TR.get,'trt')}</div></div>
 <h3>Tiền kèm theo</h3><div class="cash">${b('trc','−50',{c:'sm',v:-50})}${b('trc','−10',{c:'sm',v:-10})}<output>${TR.cash>0?`Bạn thêm ${M(TR.cash)}`:TR.cash<0?`Bạn nhận ${M(-TR.cash)}`:'0'}</output>${b('trc','+10',{c:'sm',v:10})}${b('trc','+50',{c:'sm',v:50})}</div><p class="mut" style="font-size:13px;margin-top:6px">Bạn có ${M(A.cash)}, ${esc(Bp.name)} có ${M(Bp.cash)}.</p>`,f:`<div class="row">${b('trok','Gửi đề nghị',{c:'pri',off:!ok})}${b('close','Thôi')}</div>`}}
/* kết quả + biểu đồ chênh lệch */
function mResult(){const S=G.S,W=S.win;if(!W)return null;const v=W.why==='village';
 const H=(S.hist||[]).filter(x=>Array.isArray(x)&&x.length===2);
 return{h:v?'Cả làng cùng thắng':`${esc(S.players[W.rank[0]].name)} thắng`,w:1,b:`<p>${v?`Người ít tài sản nhất cũng có ${M(Math.min(...E.live(S).map(i=>W.worth[i])))}.`:W.why==='last'?'Chỉ còn một người trụ lại.':`Đã đi đủ ${S.laps} vòng.`} Chênh lệch giàu nghèo cuối ván: <b>${Math.round(W.gini*100)}/100</b>.</p>
 <table class="res" style="margin-top:10px">${W.rank.map((i,k)=>`<tr><td style="width:26px">${v?'':k+1}</td><td>${fig(pc(S.players[i]))}${esc(S.players[i].name)}${S.players[i].broke?` <small class="mut">khánh kiệt ${S.players[i].broke} lần</small>`:''}</td><td>${M(W.worth[i])}</td></tr>`).join('')}</table>
 ${H.length>2?`<h3>Chênh lệch giàu nghèo qua từng lượt</h3>${chart(H)}<p class="chr" id="chr">${H.some(x=>x[1])?'Nền xanh là lúc theo Luật Làng Chung.':'Cả ván theo Luật Chủ Đất.'}</p>`:''}`,
 f:`<div class="row">${b('again',online()?(NET.role==='host'?'Về phòng chờ':'Rời phòng'):'Ván mới',{c:'pri'})}${b('close','Xem lại bàn cờ')}</div>`,after:x=>hover(x,H)}}
const CW=640,CH=220,CL=40,CR=12,CT=12,CB=28;
function chart(H){const n=H.length,X=i=>CL+(CW-CL-CR)*(n<2?0:i/(n-1)),mx=Math.max(.3,Math.ceil(Math.max(...H.map(h=>h[0]))*10)/10),Y=v=>CT+(CH-CT-CB)*(1-v/mx);let band='',s=-1;
 H.forEach((h,i)=>{if(h[1]&&s<0)s=i;if(s>=0&&(!h[1]||i===n-1)){band+=`<rect x="${X(s)}" y="${CT}" width="${Math.max(2,X(i)-X(s))}" height="${CH-CT-CB}" fill="#3a7338" opacity=".13"/>`;s=-1}});
 const ticks=[0,mx/2,mx];return`<svg class="ch" id="chs" data-mx="${mx}" viewBox="0 0 ${CW} ${CH}" role="img" aria-label="Chênh lệch giàu nghèo theo lượt">${band}${ticks.map(t=>`<line x1="${CL}" x2="${CW-CR}" y1="${Y(t)}" y2="${Y(t)}" stroke="#dccba4"/><text x="${CL-8}" y="${Y(t)+4}" text-anchor="end" font-size="12" fill="#6f6249">${Math.round(t*100)}</text>`).join('')}<text x="${CL}" y="${CH-8}" font-size="12" fill="#6f6249">Lượt 1</text><text x="${CW-CR}" y="${CH-8}" text-anchor="end" font-size="12" fill="#6f6249">Lượt ${n}</text><polyline fill="none" stroke="#26211a" stroke-width="2" stroke-linejoin="round" points="${H.map((h,i)=>X(i).toFixed(1)+','+Y(h[0]).toFixed(1)).join(' ')}"/><g id="chx" visibility="hidden"><line y1="${CT}" y2="${CH-CB}" stroke="#6f6249"/><circle r="5" fill="#b23d29" stroke="#fcf6e8" stroke-width="2"/></g></svg>`}
function hover(x,H){const s=x.querySelector('#chs');if(!s)return;const g=s.querySelector('#chx'),t=x.querySelector('#chr'),base=t.textContent,mx=+s.dataset.mx,n=H.length;
 const mv=e=>{const r=s.getBoundingClientRect();const i=Math.max(0,Math.min(n-1,Math.round(((e.clientX-r.left)/r.width*CW-CL)/(CW-CL-CR)*(n-1))));const px=CL+(CW-CL-CR)*i/(n-1),py=CT+(CH-CT-CB)*(1-H[i][0]/mx);g.setAttribute('visibility','visible');g.firstChild.setAttribute('x1',px);g.firstChild.setAttribute('x2',px);g.lastChild.setAttribute('cx',px);g.lastChild.setAttribute('cy',py);t.textContent=`Lượt ${i+1}: ${Math.round(H[i][0]*100)}/100, ${LAW[H[i][1]?'commons':'lord'].n}`};
 s.addEventListener('pointermove',mv);s.addEventListener('pointerdown',mv);s.addEventListener('pointerleave',()=>{g.setAttribute('visibility','hidden');t.textContent=base})}

/* ===================== MÀN MỞ ĐẦU ===================== */
const NAMES=['Tí','Sửu','Dần','Mão','Thìn','Tỵ','Ngọ','Mùi'];
const set=Object.assign({seats:[{n:'Bạn',b:false},{n:'Tí',b:true},{n:'Sửu',b:true}],mode:'vote',laps:5,deal:true},(load('dcd-set')||{}));
if(!Array.isArray(set.seats)||set.seats.length<2)set.seats=[{n:'Bạn',b:false},{n:'Tí',b:true}];
const MODES=[['vote','Họp làng','Bắt đầu bằng Luật Chủ Đất. Ai cũng có quyền gọi họp để đổi luật.'],['lord','Luật Chủ Đất','Tiền đất vào túi chủ đất. Người giàu nhất thắng.'],['commons','Luật Làng Chung','Tiền đất vào quỹ làng. Có thể cả làng cùng thắng.']];
const optHTML=(o,d)=>`<span class="lbl">Luật</span>${MODES.map(m=>`<button class="opt" data-do="${d}mode" data-v="${m[0]}" aria-pressed="${o.mode===m[0]}"><b>${m[1]}</b><span>${m[2]}</span></button>`).join('')}<span class="lbl">Số vòng</span><div class="seg">${[3,5,8].map(n=>`<button class="b sm" data-do="${d}laps" data-v="${n}" aria-pressed="${o.laps===n}">${n} vòng</button>`).join('')}</div><span class="lbl">Chia sẵn đất</span><div class="seg"><button class="b sm" data-do="${d}deal" data-v="1" aria-pressed="${o.deal}">Mỗi người 2 thửa</button><button class="b sm" data-do="${d}deal" data-v="0" aria-pressed="${!o.deal}">Không chia</button></div>`;
function readSeats(){document.querySelectorAll('[data-seat]').forEach(e=>{const s=set.seats[+e.dataset.seat];if(s)s.n=e.value})}
function readNet(){const v=id=>{const e=$('#'+id);return e?e.value:null};const f=NET.form;let x;if((x=v('nf_name'))!=null)f.name=clean(x);if((x=v('nf_code'))!=null)f.code=x.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);if((x=v('nf_pw'))!=null)f.pw=x}
/* vòng làng ở màn đầu: 36 ô xếp theo đúng thứ tự trên bàn */
const ringHTML=`<div class="ring" aria-hidden="true">${T.map((t,i)=>{const a=i/T.length*Math.PI*2+Math.PI/2,r=43+(i%4===0?3:i%4===2?-4:-.5);return`<span style="left:${(50+Math.cos(a)*r).toFixed(1)}%;top:${(50+Math.sin(a)*r).toFixed(1)}%;--z:${t.z?ZONES[t.z].c:'#b9a883'}">${ICO.svg(t.i)}</span>`}).join('')}<b>36 ô<br>một làng</b></div>`;
function home(){if(G)return;const el=$('#home'),y=el.scrollTop;el.innerHTML=`<div class="hm"><div class="hm-l"><h1>Đất Của Ai?</h1><p>Cờ đất đai làng Việt, dựa trên The Landlord's Game của Lizzie Magie (1904). Một bàn cờ, hai bộ luật.</p><div class="two"><div><b>Luật Chủ Đất</b><span>Tiền đất vào túi chủ đất. Người giàu nhất thắng.</span></div><div><b>Luật Làng Chung</b><span>Tiền đất vào quỹ làng. Có thể cả làng cùng thắng.</span></div></div>${ringHTML}</div><div>${NET.screen?netHTML():localHTML()}</div></div>`;el.scrollTop=y}
function localHTML(){const sv=load(SAVE);const r=NET.saved();
 return`${sv&&sv.v===1&&sv.S?`<div class="card"><h2>Ván đang dở</h2><p class="mut" style="margin-bottom:10px">${sv.S.players.map(p=>esc(p.name)).join(', ')}. ${LAW[sv.S.law].n}, lượt ${sv.S.turn}.</p><div class="row">${b('resume','Chơi tiếp',{c:'pri'})}${b('drop','Bỏ ván này',{c:'gh'})}</div></div>`:''}
 <div class="card"><h2>Chơi trên máy này</h2>${set.seats.map((s,i)=>`<div class="seat">${fig(COL[i%6])}<input data-seat="${i}" value="${esc(s.n)}" maxlength="16" aria-label="Tên người ${i+1}" autocomplete="off"><button class="b sm" data-do="sbot" data-v="${i}" style="min-width:76px">${s.b?'Máy':'Người'}</button><button class="x" data-do="sdel" data-v="${i}" aria-label="Bỏ người này"${set.seats.length<3?' disabled style="opacity:.3"':''}>×</button></div>`).join('')}
 ${set.seats.length<6?`<div class="row" style="margin-top:6px">${b('sadd','Thêm người',{c:'sm gh',v:0})}${b('sadd','Thêm máy',{c:'sm gh',v:1})}</div>`:''}${optHTML(set,'s')}<div class="row" style="margin-top:16px">${b('start','Bắt đầu ván',{c:'pri'})}${b('intro','Cách chơi',{v:0})}${b('rules','Luật')}</div></div>
 <div class="card"><h2>Chơi online</h2><p class="mut" style="margin-bottom:10px">Mỗi người một máy. Chủ phòng tạo phòng có mật khẩu rồi gửi mã cho bạn bè.</p>${r.room?`<div class="row" style="margin-bottom:8px">${b('nresume',`Mở lại phòng ${esc(r.room)}`,{c:'sm'})}${b('nfroom','Bỏ',{c:'sm gh'})}</div>`:''}${r.seat?`<div class="row" style="margin-bottom:8px">${b('nrejoin',`Vào lại phòng ${esc(r.seat)}`,{c:'sm'})}${b('nfseat','Bỏ',{c:'sm gh'})}</div>`:''}<div class="row">${b('nscreen','Tạo phòng',{v:'create'})}${b('nscreen','Vào phòng',{v:'join'})}</div></div>
 <p class="src">Cơ chế lấy từ bằng sáng chế US 748,626 (1904) và US 1,509,312 (1924) của Lizzie Magie, đã thuộc phạm vi công cộng. Bản đồ, thẻ, hình và chữ làm mới.</p>`}
function netHTML(){const f=NET.form,err=NET.err?`<p class="err" role="alert">${esc(NET.err)}</p>`:'';
 if(NET.screen==='wait')return`<div class="card"><h2>Chơi online</h2><p style="margin-bottom:12px">${esc(NET.status||'Đang kết nối…')}</p><div class="row">${b('nleave','Huỷ')}</div></div>`;
 if(NET.screen!=='lobby'){const c=NET.screen==='create';return`<div class="card"><h2>${c?'Tạo phòng':'Vào phòng'}</h2>${err}${c?'':`<label class="fld">Mã phòng<input id="nf_code" value="${esc(f.code)}" maxlength="6" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="6 ký tự"></label>`}<label class="fld">Tên của bạn<input id="nf_name" value="${esc(f.name)}" maxlength="16" autocomplete="nickname"></label><label class="fld">Mật khẩu phòng<input id="nf_pw" type="password" value="${esc(f.pw)}" maxlength="40" autocomplete="off" placeholder="${c?'ít nhất 6 ký tự':'hỏi chủ phòng'}"></label>${c?'<p class="mut" style="margin-top:8px;font-size:13.5px">Đặt mật khẩu riêng cho phòng, đừng dùng mật khẩu ở nơi khác.</p>':''}<div class="row" style="margin-top:14px">${b(c?'ncreate':'njoin',c?'Tạo phòng':'Vào phòng',{c:'pri'})}${b('nscreen','Quay lại',{v:''})}</div></div>`}
 const h=NET.role==='host',o=NET.opt;return`<div class="card"><h2>Phòng chờ</h2>${err}<div class="code">${esc(NET.code)}</div><p class="mut" style="margin:8px 0 10px;font-size:13.5px;word-break:break-all">${esc(NET.link())}<br>Link không chứa mật khẩu. Gửi mật khẩu riêng.</p><div class="row">${b('copy','Chép link mời',{c:'sm'})}</div></div>
 <div class="card"><h2>Người chơi (${NET.seats.length}/6)</h2>${NET.seats.map((s,i)=>`<div class="seat">${fig(COL[i%6])}<b style="flex:1">${esc(s.name)}${i===NET.seat?' (bạn)':''}<small class="mut" style="display:block;font-weight:500">${s.bot?'máy':i===0?'chủ phòng':'khách'}</small></b>${h&&i?b('nkick',s.bot?'Bỏ':'Mời ra',{c:'sm gh',v:i}):''}</div>`).join('')}${h&&NET.seats.length<6?`<div class="row" style="margin-top:6px">${b('nbot','Thêm máy',{c:'sm gh'})}</div>`:''}
 ${h?optHTML(o,'n'):`<p class="mut" style="margin-top:10px">${(MODES.find(m=>m[0]===o.mode)||MODES[0])[1]}, ${o.laps} vòng, ${o.deal?'chia sẵn 2 thửa':'không chia đất'}.</p>`}
 <div class="row" style="margin-top:16px">${h?b('nstart','Bắt đầu ván',{c:'pri',off:NET.seats.length<2}):'<span class="mut" style="flex:1;align-self:center">Đang chờ chủ phòng bắt đầu…</span>'}${b('nleave',h?'Đóng phòng':'Rời phòng')}</div>${h?`<p class="mut" style="margin-top:10px;font-size:13.5px">${NET.seats.length<2?'Cần ít nhất 2 người (hoặc thêm máy). ':''}Ván chạy trên máy bạn: giữ trang này mở và đừng khoá màn hình.</p>`:''}</div>`}

/* ===================== NÚT ===================== */
const A=(a,extra)=>d=>{const me=myActor();if(me>=0)dispatch(me,Object.assign({a},extra?extra(d):{}))};
const mgr=a=>d=>{const k=+d.v,o=G&&G.S.own[k];if(o&&canManage(o.p))dispatch(o.p,{a,i:k})};
const savePref=()=>store(PREF,pref),saveSet=()=>store('dcd-set',set);
const H={roll:A('roll'),bail:A('bail'),buy:A('buy'),decline:A('decline'),fold:A('fold'),card:A('card'),paydebt:A('paydebt'),broke:A('broke'),accept:A('accept'),reject:A('reject'),call:A('call'),end:A('end'),
 lux:A('lux',d=>({v:d.v==='1'})),vote:A('vote',d=>({v:d.v==='1'})),bid:A('bid',()=>({v:bidV})),bidadd:d=>{bidV+=+d.v;drawAct()},
 build:mgr('build'),unbuild:mgr('unbuild'),mort:mgr('mort'),redeem:mgr('redeem'),cancel:()=>{const Q=G.S.prompt;if(Q&&Q.t==='trade')dispatch(Q.from,{a:'cancel'})},
 tab:d=>{const same=tab===d.v;tab=same&&phone()?'':d.v;if(d.v==='dat'&&!same&&ctrl().includes(G.S.cur))sel=G.S.cur;drawTabs();drawPane()},tabx:()=>{tab='';drawTabs();drawPane()},player:d=>{const n=+d.v;if(tab==='dat'&&sel===n&&phone())tab='';else{sel=n;tab='dat'}drawTabs();drawPane()},
 tile:d=>{M1={t:'tile',i:+d.v};drawModal()},rules:()=>{M1={t:'rules'};drawModal()},room:()=>{M1={t:'room'};drawModal()},menu:()=>{M1={t:'menu'};drawModal()},ask:()=>{M1={t:'menu',ask:1};drawModal()},intro:d=>{M1={t:'intro',k:+d.v||0};drawModal()},goon:()=>{if(G&&G.hold){G.hold=false;G.go=true;next()}},nostop:()=>{pref.stop=false;savePref();if(G){G.hold=false;next()}},togstop:()=>{pref.stop=!pref.stop;savePref();drawModal()},toghint:()=>{pref.hint=!pref.hint;savePref();drawModal();if(G)drawAct()},result:()=>{M1={t:'result'};drawModal()},close:()=>{M1=null;drawModal()},
 leave:()=>{if(online())NET.leave();quit()},again:()=>{if(NET.role==='host'){NET.toLobby();quit()}else if(online()){NET.leave();quit()}else{store(SAVE,null);quit()}},
 mute:()=>{pref.mute=!pref.mute;savePref();marks();SFX.click();if(M1)drawModal()},speed:()=>{pref.spd=(pref.spd+1)%3;toast('Tốc độ: '+SPD[pref.spd][0]);BOARD.speed=pref.speed;savePref();marks()},
 follow:()=>{if(BOARD.isFollow()){BOARD.overview();pref.follow=false}else{BOARD.follow(G.S.cur);pref.follow=true}savePref();marks()},flat:()=>{$('#bTop').setAttribute('aria-pressed',String(BOARD.toggleTop()));if(BOARD.isFollow())BOARD.follow(G.S.cur)},
 trade:()=>{const me=myActor();if(me<0)return;TR={me,to:-1,give:[],get:[],cash:0};M1={t:'trade'};drawModal()},trto:d=>{TR.to=+d.v;TR.get=[];TR.cash=0;drawModal()},trg:d=>{tog(TR.give,+d.v);drawModal()},trt:d=>{tog(TR.get,+d.v);drawModal()},trc:d=>{TR.cash+=+d.v;drawModal()},trok:()=>{const t=TR;M1=null;drawModal();dispatch(t.me,{a:'trade',to:t.to,give:t.give,get:t.get,cash:t.cash})},
 sub:d=>setBot(+d.v,true),kick:d=>{M1=null;drawModal();kickSeat(+d.v)},
 sbot:d=>{readSeats();const s=set.seats[+d.v];s.b=!s.b;saveSet();home()},sdel:d=>{readSeats();if(set.seats.length>2)set.seats.splice(+d.v,1);saveSet();home()},sadd:d=>{readSeats();const bot=d.v==='1';const used=set.seats.map(s=>s.n);set.seats.push({n:NAMES.find(n=>!used.includes(n))||'Làng',b:bot});saveSet();home()},
 smode:d=>{readSeats();set.mode=d.v;saveSet();home()},slaps:d=>{readSeats();set.laps=+d.v;saveSet();home()},sdeal:d=>{readSeats();set.deal=d.v==='1';saveSet();home()},
 start:()=>{readSeats();saveSet();const used=[];const specs=set.seats.map((s,i)=>{let n=clean(s.n)||NAMES[i],k=2,base=n;while(used.includes(n))n=clean(base,13)+' '+k++;used.push(n);return{name:n,bot:s.b}});const S=E.create(specs,{mode:set.mode,laps:set.laps,deal:set.deal});store(SAVE,{v:1,S});begin(S);showIntro()},
 resume:()=>{const s=load(SAVE);if(s&&s.S)begin(s.S,{quiet:true})},drop:()=>{store(SAVE,null);home()},
 nscreen:d=>{readNet();NET.err='';NET.screen=d.v||null;home()},ncreate:()=>{readNet();NET.create()},njoin:()=>{readNet();NET.join()},nleave:()=>{NET.leave();home()},nresume:()=>NET.resume(),nrejoin:()=>NET.rejoin(),nfroom:()=>{NET.forget('room');home()},nfseat:()=>{NET.forget('seat');home()},nkick:d=>NET.kick(+d.v),nbot:()=>NET.addBot(),nstart:()=>NET.start(),
 nmode:d=>NET.setOpt({mode:d.v}),nlaps:d=>NET.setOpt({laps:+d.v}),ndeal:d=>NET.setOpt({deal:d.v==='1'}),
 copy:async(d,el)=>{let ok=true;try{await navigator.clipboard.writeText(NET.link())}catch(e){ok=false}el.textContent=ok?'Đã chép link':'Không chép được, hãy chép tay'}};
const tog=(a,v)=>{const i=a.indexOf(v);i<0?a.push(v):a.splice(i,1)};
document.addEventListener('click',e=>{if(e.target.id==='modal'){if(M1&&M1.t!=='result'){M1=null;drawModal()}return}const el=e.target.closest('[data-do]');if(!el||el.disabled)return;const f=H[el.dataset.do];if(f){SFX.click();f(el.dataset,el)}});
document.addEventListener('keydown',e=>{if(/INPUT|SELECT/.test(e.target.tagName))return;if(e.key==='Escape'&&M1){M1=null;drawModal()}else if(e.key==='Escape'&&G&&tab&&phone())H.tabx();else if((e.key===' '||e.key==='Enter')&&G&&!M1&&!e.target.closest('button')){const p=$('#act .pri:not(:disabled)');if(p){e.preventDefault();p.click()}}});
/* điện thoại: chạm vào bàn cờ thì đóng ngăn đang mở */
$('#stage').addEventListener('pointerdown',e=>{if(G&&tab&&phone()&&!e.target.closest('button')){e.stopPropagation();e.preventDefault();H.tabx()}},true);
['gesturestart','gesturechange'].forEach(n=>document.addEventListener(n,e=>e.preventDefault(),{passive:false}));
document.addEventListener('dblclick',e=>{if(!/INPUT/.test(e.target.tagName))e.preventDefault()},{passive:false});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&G&&!G.playing)next()});

window.UI={SFX,showIntro,begin,take,remote,setBot,quit,draw,home,toast,esc,clean,get G(){return G},MODES};
marks();home();
})();
