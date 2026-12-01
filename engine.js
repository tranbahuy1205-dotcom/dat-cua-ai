/* Đất Của Ai? — phần luật (không đụng tới giao diện, chạy được cả trong node để thử).
   Cơ chế dựa trên The Landlord's Game của Lizzie Magie (1904, 1924, đã thuộc phạm vi công cộng);
   bản đồ, thẻ, số tiền và chữ đều viết mới. Mọi số tiền tính bằng TRIỆU ĐỒNG; một vòng bàn cờ coi như một năm. */
(function(root){
'use strict';
const ZONES={A:{n:'Xóm Bãi',c:'#d3a02a',cost:30,imp:18},B:{n:'Xóm Đồng',c:'#4f9d4a',cost:50,imp:34},C:{n:'Xóm Chợ',c:'#c8553d',cost:75,imp:56},D:{n:'Xóm Đình',c:'#5b62b8',cost:100,imp:84}};
const lot=(z,n,price,rent,i)=>({k:'lot',z,n,price,rent,i});
const ev=()=>({k:'card',n:'Chuyện làng',i:'scroll'});
const T=[
 {k:'gate',n:'Cổng làng',i:'gate'},
 lot('A','Bãi Dâu',40,10,'mulberry'),ev(),lot('A','Bãi Ngô',45,11,'corn'),{k:'need',n:'Đong gạo',amt:12,i:'rice'},lot('A','Bến Lau',50,12,'reed'),
 {k:'ferry',n:'Đò Thượng',price:90,i:'boat'},lot('A','Vườn Mía',60,14,'cane'),{k:'util',n:'Giếng Khơi',fee:15,i:'well'},{k:'jail',n:'Nhà giam',i:'jail'},
 lot('B','Đồng Sâu',80,19,'paddy'),ev(),lot('B','Đồng Cạn',85,20,'sickle'),{k:'need',n:'Mua muối',amt:12,i:'salt'},lot('B','Gò Mít',90,22,'jackfruit'),
 {k:'lux',n:'Phường Gấm',i:'silk'},lot('B','Ruộng Bậc',100,25,'terrace'),{k:'legacy',n:'Của để dành',amt:60,i:'chest'},{k:'park',n:'Gốc đa',i:'banyan'},
 lot('C','Phố Nón',120,30,'hat'),ev(),lot('C','Phố Gốm',130,32,'pot'),{k:'ferry',n:'Đò Trung',price:90,i:'boat'},lot('C','Phố Thuốc',135,34,'herb'),
 {k:'need',n:'Sắm vải',amt:18,i:'cloth'},lot('C','Góc Chợ',150,38,'stall'),{k:'util',n:'Cối Xay Nước',fee:15,i:'mill'},{k:'forbid',n:'Đất cấm',i:'forbid'},
 lot('D','Ngõ Gạch',180,48,'brick'),ev(),lot('D','Hồ Sen',190,50,'lotus'),{k:'ferry',n:'Đò Hạ',price:90,i:'boat'},lot('D','Sân Đình',200,54,'dinh'),
 {k:'lux',n:'Thợ Bạc',i:'silver'},lot('D','Tam Quan',240,66,'tamquan'),{k:'poor',n:'Nhà tế bần',i:'poor'}];
const N=T.length,JAIL=T.findIndex(t=>t.k==='jail'),POOR=T.findIndex(t=>t.k==='poor');
const GOALS=[0,750,750,690,630,540,470];
const goal=S=>GOALS[S.players.length];
const START=300,WAGE=70,BAIL=40,LUXC=50,LUXV=70,MAXIMP=3;
const FARE=[0,25,60,120];
const WORKS=[{n:'Giếng và cối xay chung',cost:90,d:'Giếng Khơi, Cối Xay Nước không ai thu tiền nữa.'},{n:'Bến đò chung',cost:110,d:'Đi đò miễn phí.'},{n:'Trường làng',cost:130,d:'Nhà giam thành trường: dừng ở đó được học bổng 25 triệu, Đất cấm mở cửa.'},{n:'Chợ phiên',cost:150,d:'Công mỗi vòng tăng thêm 30 triệu.'}];
const SCHOOL=25,DIV_EACH=25;
/* ---- 24 thẻ Chuyện làng ---- */
const CARDS=[
 {n:'Được mùa tằm',d:'Kén vàng óng, lái buôn trả giá cao.',e:'cash',v:40},
 {n:'Mất trộm trâu',d:'Phải thuê người đi tìm khắp vùng.',e:'cash',v:-35},
 {n:'Trúng mẻ cá',d:'Nước lên, cá đầy ghe.',e:'cash',v:30},
 {n:'Đám giỗ lớn',d:'Mời cả họ, tốn kém một phen.',e:'cash',v:-30},
 {n:'Dạy chữ mùa trăng',d:'Học trò góp gạo trả công thầy.',e:'cash',v:25},
 {n:'Thuốc thang',d:'Ốm một trận, phải bốc mấy thang thuốc.',e:'cash',v:-25},
 {n:'Chia lộc đầu năm',d:'Cả làng mừng tuổi bạn.',e:'each',v:10},
 {n:'Khao làng',d:'Bạn vừa lên lão, mời mỗi nhà một mâm.',e:'payeach',v:10},
 {n:'Gọi về cổng làng',d:'Trống điểm, bạn về thẳng Cổng làng lĩnh công.',e:'go',v:0},
 {n:'Đi xem hội',d:'Ra thẳng Gốc đa nghỉ chân.',e:'go',v:T.findIndex(t=>t.k==='park')},
 {n:'Lỡ đường',d:'Đi nhầm lối, lùi lại 3 ô.',e:'back',v:3},
 {n:'Theo chân lái buôn',d:'Đi tiếp tới bến đò gần nhất.',e:'ferry',v:0},
 {n:'Vạ miệng',d:'Cãi nhau với lính canh, bị giữ lại.',e:'jail',v:0},
 {n:'Giấy thông hành',d:'Giữ thẻ này, lần sau bị giữ thì ra ngay.',e:'free',v:0},
 {n:'Bão về',d:'Sửa nhà sau bão: mỗi công trình mất 12 triệu.',e:'perimp',v:12},
 {n:'Đo lại ruộng',d:'Nộp 8 triệu cho mỗi thửa đất bạn có.',e:'perlot',v:8},
 {n:'Thợ giỏi về làng',d:'Dựng giúp một công trình trên thửa đất rẻ nhất còn chỗ.',e:'build',v:0},
 {n:'Lính thu sưu',d:'Nộp một phần mười tiền mặt vào kho.',e:'tithe',v:0},
 {n:'Người giàu góp gạo',d:'Người nhiều tiền nhất góp 30 triệu cho người ít tiền nhất.',e:'robin',v:30},
 {n:'Vay nóng',d:'Chủ nợ tới nhà, trả lãi 20 triệu.',e:'cash',v:-20},
 {n:'Đào được hũ tiền',d:'Cuốc vườn thấy một hũ tiền cổ.',e:'cash',v:55},
 {n:'Làm mướn mùa gặt',d:'Gặt thuê cho cả xóm, được trả công.',e:'cash',v:35},
 {n:'Sửa đê',d:'Mỗi người góp 12 triệu vào kho.',e:'allpay',v:12},
 {n:'Nghỉ tránh nắng',d:'Trưa hè quá gắt, nghỉ một lượt.',e:'skip',v:0}];

const M=v=>{v=Math.round(v);return Math.abs(v)>=1000?String(Math.round(v)/1000).replace('.',',')+' tỷ':v+' tr'};
const ri=n=>Math.floor(Math.random()*n);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=ri(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const live=S=>S.players.map((p,i)=>i).filter(i=>!S.players[i].out);
const zoneLots=z=>T.map((t,i)=>i).filter(i=>T[i].z===z);
const ownsZone=(S,p,z)=>zoneLots(z).every(i=>S.own[i]&&S.own[i].p===p);
const ferries=(S,p)=>T.filter((t,i)=>t.k==='ferry'&&S.own[i]&&S.own[i].p===p&&!S.own[i].mort).length;
const impRent=i=>ZONES[T[i].z].imp;
const isC=S=>S.law==='commons';
const work=(S,n)=>isC(S)&&S.works>n;
const landRent=(S,i)=>{const o=S.own[i];let r=T[i].rent;if(o&&!isC(S)&&ownsZone(S,o.p,T[i].z))r*=2;return r};
/* tiền phải trả khi dừng ở ô: {land: tiền đất, imp: tiền công trình} */
function due(S,i){const t=T[i],o=S.own[i];if(t.k==='lot')return{land:landRent(S,i),imp:o&&!o.mort?o.imp*impRent(i):0};
 if(t.k==='ferry')return{land:0,imp:o&&!o.mort&&!work(S,1)?FARE[ferries(S,o.p)]:0};
 if(t.k==='util')return{land:0,imp:o&&!work(S,0)?t.fee*(T.filter((x,j)=>x.k==='util'&&S.own[j]&&S.own[j].p===o.p).length):0};
 return{land:0,imp:0}}
function worth(S,p){const P=S.players[p];if(P.out)return 0;let w=P.cash+P.lux*LUXV;
 for(const k in S.own){const o=S.own[k];if(o.p!==p||!T[k].price)continue;w+=o.mort?T[k].price/2:T[k].price;if(o.imp)w+=o.imp*ZONES[T[k].z].cost}return Math.round(w)}
function gini(S){const a=S.players.map((p,i)=>Math.max(0,worth(S,i))).sort((x,y)=>x-y),n=a.length,s=a.reduce((x,y)=>x+y,0);if(!s)return 0;let c=0;a.forEach((x,i)=>{c+=(2*(i+1)-n-1)*x});return Math.round(c/(n*s)*100)/100}
const wage=S=>WAGE+(work(S,3)?30:0);
const canBuild=(S,p,i)=>{const o=S.own[i];if(T[i].k!=='lot'||!o||o.p!==p||o.mort)return false;return o.imp<(ownsZone(S,p,T[i].z)?MAXIMP:2)};

function push(S,k,o){S.ev.push({i:++S.eid,k,...o});if(S.ev.length>60)S.ev.splice(0,S.ev.length-60)}
function log(S,m){S.log.unshift({t:S.turn,m});if(S.log.length>120)S.log.length=120;push(S,'log',{m})}
const nm=(S,p)=>S.players[p].name;

function create(specs,opt){const o=Object.assign({mode:'vote',laps:5,deal:true},opt||{});
 const S={v:1,mode:o.mode,law:o.mode==='commons'?'commons':'lord',laps:o.laps,own:{},treasury:0,works:0,cur:0,turn:1,phase:'roll',prompt:null,dues:[],dbl:false,drawn:0,
  deck:shuffle(CARDS.map((c,i)=>i)),disc:[],log:[],ev:[],eid:0,hist:[],final:false,first:0,win:null,divs:0,
  players:specs.map((s,i)=>({name:s.name,c:i,bot:!!s.bot,cash:START,pos:0,lap:0,jail:0,skip:0,out:false,broke:0,lux:0,free:0,called:-1,got:0,paid:0}))};
 if(o.deal){const b=shuffle(zoneLots('B')),lo=shuffle([...zoneLots('A'),...b.slice(0,2)]),hi=shuffle([...b.slice(2),...zoneLots('C')]);
  S.players.forEach((p,i)=>{[lo,hi].forEach(l=>{const x=l.pop();if(x!==undefined)S.own[x]={p:i,imp:0,mort:false}})})}
 S.cur=S.first=ri(S.players.length);
 if(o.deal)S.players.forEach((p,i)=>log(S,`${p.name} được chia: ${Object.keys(S.own).filter(k=>S.own[k].p===i).map(k=>T[k].n).join(', ')}.`));
 log(S,`${nm(S,S.cur)} đi trước.`);startTurn(S);return S}

function startTurn(S){const p=S.cur,P=S.players[p];S.dbl=false;S.drawn=0;S.prompt=null;S.phase='roll';
 if(P.skip>0){P.skip--;log(S,`${P.name} nghỉ lượt này${P.skip?` (còn ${P.skip} lượt)`:''}.`);
  if(!P.skip&&P.pos===POOR&&P.poor){P.poor=false;P.cash+=60;P.pos=0;push(S,'move',{p,path:[0]});log(S,`${P.name} rời Nhà tế bần, vay được 60 triệu làm vốn, bắt đầu lại từ Cổng làng.`)}
  S.phase='end'}
 push(S,'turn',{p})}
function nextTurn(S){S.hist.push([gini(S),isC(S)?1:0]);if(checkEnd(S))return;
 const n=S.players.length;let i=S.cur;do{i=(i+1)%n;if(i===0)S.turn++;if(i===S.first&&S.final){finish(S,'laps');return}}while(S.players[i].out);
 S.cur=i;startTurn(S)}
function checkEnd(S){const a=live(S);
 if(a.length===1&&S.players.length>1){finish(S,'last');return true}
 if(isC(S)&&S.works>=WORKS.length&&a.every(i=>worth(S,i)>=goal(S))){finish(S,'village');return true}
 return false}
function finish(S,why){S.phase='over';S.prompt=null;S.dues=[];const r=S.players.map((p,i)=>i).sort((a,b)=>worth(S,b)-worth(S,a));
 S.win={why,rank:r,worth:S.players.map((p,i)=>worth(S,i)),gini:gini(S)};
 push(S,'over',{why});
 log(S,why==='village'?`Cả làng cùng thắng: người nghèo nhất cũng có từ ${M(goal(S))} tài sản!`:`Hết ván. ${nm(S,r[0])} dẫn đầu với ${M(worth(S,r[0]))}.`)}

/* ---- tiền ---- */
function give(S,p,v,why){S.players[p].cash+=v;push(S,'gain',{p,v});if(why)log(S,`${nm(S,p)} nhận ${M(v)}: ${why}.`)}
function toKho(S,v){S.treasury+=v;if(isC(S))spend(S)}
function spend(S){for(;;){if(S.works<WORKS.length){const w=WORKS[S.works];if(S.treasury<w.cost)return;S.treasury-=w.cost;S.works++;push(S,'work',{w:S.works});log(S,`Quỹ làng dựng ${w.n}. ${w.d}`)}
  else{const a=live(S),c=DIV_EACH*a.length;if(S.treasury<c)return;S.treasury-=c;S.divs++;a.forEach(i=>{S.players[i].cash+=DIV_EACH;push(S,'gain',{p:i,v:DIV_EACH})});push(S,'div',{v:DIV_EACH});log(S,`Quỹ làng chia tiền đất: mỗi người ${M(DIV_EACH)}.`)}}}
/* trả tiền: to = chỉ số người nhận, 'kho' hoặc 'bank' */
function owe(S,p,amt,to,why){amt=Math.round(amt);if(amt>0)S.dues.push({p,amt,to,why})}
function settle(S,d){const P=S.players[d.p];P.cash-=d.amt;P.paid+=d.amt;push(S,'pay',{p:d.p,to:d.to,v:d.amt});
 log(S,`${P.name} trả ${M(d.amt)} ${d.to==='kho'?(isC(S)?'vào quỹ làng':'vào kho'):d.to==='bank'?'':'cho '+nm(S,d.to)}: ${d.why}.`.replace(' :',':'));
 if(d.to==='kho')toKho(S,d.amt);else if(d.to!=='bank'){S.players[d.to].cash+=d.amt;S.players[d.to].got+=d.amt}}
function pump(S){while(S.dues.length){const d=S.dues[0];if(S.players[d.p].out){S.dues.shift();continue}
  if(S.players[d.p].cash>=d.amt){S.dues.shift();settle(S,d)}
  else{S.prompt={t:'debt',seat:d.p,amt:d.amt,to:d.to,why:d.why};S.phase='wait';return}}
 after(S)}
function after(S){if(S.phase==='over')return;S.prompt=null;
 const P=S.players[S.cur];if(P.out){nextTurn(S);return}
 if(S.dbl&&!S.drawn&&!P.jail&&!P.skip){S.drawn=1;log(S,`${P.name} tung đôi, được rút thêm một thẻ Chuyện làng.`);drawCard(S);return}
 S.phase='end'}
function assetsLeft(S,p){return Object.keys(S.own).some(k=>S.own[k].p===p&&T[k].price&&(!S.own[k].mort||S.own[k].imp>0))}
function goBroke(S){const d=S.dues.shift(),p=d.p,P=S.players[p];S.prompt=null;
 if(isC(S)){P.cash=0;const h=Math.min(40,S.treasury);S.treasury-=h;P.cash=h;S.dues=S.dues.filter(x=>x.p!==p);log(S,`${P.name} hết tiền, được làng xoá nợ${h?` và giúp ${M(h)}`:''}.`);push(S,'help',{p,v:h});pump(S);return}
 const to=d.to;if(typeof to==='number'){S.players[to].cash+=P.cash;S.players[to].got+=P.cash}else if(to==='kho')S.treasury+=P.cash;P.cash=0;
 let n=0;for(const k in S.own)if(S.own[k].p===p){n++;if(typeof to==='number'){S.own[k].p=to}else delete S.own[k]}
 P.lux=0;P.broke++;S.dues=S.dues.filter(x=>x.p!==p);push(S,'broke',{p,to});
 log(S,`${P.name} khánh kiệt${n?`, mất ${n} tài sản ${typeof to==='number'?'cho '+nm(S,to):''}`:''}.`.replace(' .','.'));
 if(P.broke>=2){P.out=true;log(S,`${P.name} rời ván.`)}
 else{P.pos=POOR;P.skip=2;P.poor=true;P.jail=0;push(S,'move',{p,path:[POOR]});log(S,`${P.name} vào Nhà tế bần, nghỉ 2 lượt rồi làm lại.`)}
 if(live(S).length===1){finish(S,'last');return}
 pump(S)}

/* ---- đi và dừng ---- */
function walk(S,p,n){const P=S.players[p],path=[];for(let s=0;s<n;s++){P.pos=(P.pos+1)%N;path.push(P.pos);
  if(P.pos===0){P.lap++;const w=wage(S)+(s===n-1?20:0);P.cash+=w;P.got+=w;push(S,'move',{p,path:path.splice(0)});push(S,'gain',{p,v:w});log(S,`${P.name} qua Cổng làng, lĩnh công ${M(w)} (vòng ${P.lap}/${S.laps}).`);
   if(P.lap>=S.laps&&!S.final){S.final=true;S.first=firstSeat(S);log(S,`${P.name} đã đi đủ ${S.laps} vòng. Chơi nốt vòng lượt này rồi tính điểm.`)}}}
 if(path.length)push(S,'move',{p,path})}
/* vòng lượt cuối kết thúc khi tới người đầu tiên còn chơi */
function firstSeat(S){const f=S.first;if(!S.players[f].out)return f;return live(S)[0]}
function toJail(S,p){const P=S.players[p];P.pos=JAIL;P.jail=1;push(S,'move',{p,path:[JAIL]});push(S,'jail',{p});
 if(P.free>0){P.free--;P.jail=0;log(S,`${P.name} bị giữ nhưng có giấy thông hành nên được ra ngay.`)}else log(S,`${P.name} bị giữ ở Nhà giam.`)}
function land(S){const p=S.cur,P=S.players[p],i=P.pos,t=T[i],o=S.own[i];S.phase='wait';
 switch(t.k){
 case 'lot':case 'ferry':
  if(!o){S.prompt={t:'buy',seat:p,tile:i};return}
  if(t.k==='lot'){const d=due(S,i);
   if(isC(S)){owe(S,p,d.land,'kho',`tiền đất ${t.n}`);if(o.p!==p&&d.imp)owe(S,p,d.imp,o.p,`dùng công trình ở ${t.n}`)}
   else if(o.p!==p&&!o.mort)owe(S,p,d.land+d.imp,o.p,`thuê đất ${t.n}`)}
  else if(o.p!==p){const d=due(S,i);if(d.imp)owe(S,p,d.imp,o.p,`đi ${t.n}`)}
  break;
 case 'util':
  if(work(S,0)){log(S,`${P.name} dùng ${t.n} miễn phí.`)}
  else if(!o){S.own[i]={p,imp:0,mort:false};push(S,'own',{p,tile:i});log(S,`${P.name} đến ${t.n} đầu tiên, được giữ quyền thu ${M(t.fee)} mỗi lượt khách.`)}
  else if(o.p!==p)owe(S,p,due(S,i).imp,o.p,`dùng ${t.n}`);
  break;
 case 'need':if(isC(S))log(S,`Làng bỏ thuế nhu yếu: ${P.name} không phải nộp.`);else owe(S,p,t.amt,'kho',t.n.toLowerCase());break;
 case 'lux':if(P.cash>=LUXC){S.prompt={t:'lux',seat:p,tile:i};return}break;
 case 'legacy':give(S,p,t.amt,'của để dành');break;
 case 'card':drawCard(S);return;
 case 'forbid':if(work(S,2)){log(S,`Đất cấm đã mở cửa cho cả làng.`)}else{toJail(S,p)}break;
 case 'jail':if(work(S,2))give(S,p,SCHOOL,'học bổng trường làng');break}
 pump(S)}
function drawCard(S){const p=S.cur;if(!S.deck.length){S.deck=shuffle(S.disc);S.disc=[]}const c=S.deck.pop();if(CARDS[c].e!=='free')S.disc.push(c);else S.disc.push(c);
 S.phase='wait';S.prompt={t:'card',seat:p,card:c};push(S,'card',{p,c});log(S,`${nm(S,p)} gặp chuyện: ${CARDS[c].n}.`)}
function doCard(S){const p=S.cur,P=S.players[p],c=CARDS[S.prompt.card],v=c.v;S.prompt=null;const others=live(S).filter(i=>i!==p);
 switch(c.e){
 case 'cash':if(v>0)give(S,p,v);else owe(S,p,-v,'bank',c.n.toLowerCase());break;
 case 'each':others.forEach(i=>owe(S,i,v,p,'mừng '+P.name));break;
 case 'payeach':others.forEach(i=>owe(S,p,v,i,'khao làng'));break;
 case 'go':{const n=((v-P.pos)%N+N)%N||N;walk(S,p,n);land(S);return}
 case 'back':P.pos=(P.pos-v+N)%N;push(S,'move',{p,path:[P.pos]});land(S);return;
 case 'ferry':{let n=1;while(T[(P.pos+n)%N].k!=='ferry')n++;walk(S,p,n);land(S);return}
 case 'jail':if(work(S,2)){log(S,'Làng không còn nhà giam, chỉ bị nhắc nhở.')}else toJail(S,p);break;
 case 'free':P.free++;break;
 case 'perimp':{let n=0;for(const k in S.own)if(S.own[k].p===p)n+=S.own[k].imp;owe(S,p,n*v,'bank','sửa nhà sau bão');break}
 case 'perlot':{let n=0;for(const k in S.own)if(S.own[k].p===p&&T[k].k==='lot')n++;owe(S,p,n*v,'kho','đo lại ruộng');break}
 case 'build':{const c2=Object.keys(S.own).map(Number).filter(k=>canBuild(S,p,k)).sort((a,b)=>T[a].price-T[b].price);if(c2.length){S.own[c2[0]].imp++;push(S,'build',{p,tile:c2[0]});log(S,`${P.name} được dựng giúp công trình ở ${T[c2[0]].n}.`)}break}
 case 'tithe':owe(S,p,Math.floor(P.cash/10),'kho','nộp sưu');break;
 case 'robin':{const a=live(S).sort((x,y)=>S.players[y].cash-S.players[x].cash);const r=a[0],q=a[a.length-1];if(r!==q)owe(S,r,Math.min(v,S.players[r].cash),q,'góp gạo');break}
 case 'allpay':live(S).forEach(i=>owe(S,i,v,'kho','sửa đê'));break;
 case 'skip':P.skip=1;log(S,`${P.name} sẽ nghỉ một lượt.`);break}
 pump(S)}
function acquire(S,p,i,cost,to){const P=S.players[p];P.cash-=cost;P.paid+=cost;S.own[i]={p,imp:0,mort:false};push(S,'pay',{p,to:'kho',v:cost});push(S,'own',{p,tile:i});toKho(S,isC(S)?cost:0)}
/* ---- đấu giá ---- */
/* giá sàn bằng nửa giá gốc; người đủ tiền mà không mua thì không được đấu lại */
const floorBid=i=>Math.max(10,Math.ceil(T[i].price/10)*5);
const minBid=q=>Math.max(q.min||10,q.bid+5);
/* ván lưu từ bản trước đang dở cuộc đấu giá */
const fixAuc=S=>{const q=S.prompt;if(q&&q.t==='auction'&&!q.hist){q.hist=[];q.min=10;q.all=[...q.alive];q.skip=null}};
function startAuction(S,i,skip){const a=live(S),k=a.indexOf(S.cur);const all=[...a.slice(k+1),...a.slice(0,k+1)].filter(p=>p!==skip);S.prompt={t:'auction',tile:i,bid:0,min:floorBid(i),who:null,alive:[...all],all,skip:skip===undefined?null:skip,hist:[],seat:all[0]};push(S,'auction',{tile:i});log(S,`Đấu giá ${T[i].n}, giá sàn ${M(floorBid(i))}.`);if(!all.length){S.prompt=null;log(S,`Không ai mua ${T[i].n}.`);pump(S);return}skipPoor(S)}
function skipPoor(S){const q=S.prompt;while(q&&q.t==='auction'&&q.seat!==q.who&&S.players[q.seat].cash<minBid(q)){const x=q.seat;push(S,'fold',{p:x});log(S,`${nm(S,x)} không đủ tiền, bỏ đấu giá.`);advanceBid(S,x,true);if(S.prompt!==q)return}}
function advanceBid(S,x,drop){const q=S.prompt;const k=q.alive.indexOf(x);let nx=q.alive[(k+1)%q.alive.length];if(drop){q.alive=q.alive.filter(y=>y!==x)}
 if(!q.alive.length||(q.alive.length===1&&q.who===q.alive[0])){const i=q.tile;S.prompt=null;
  if(q.who!=null){push(S,'sold',{p:q.who,tile:i,v:q.bid});log(S,`${nm(S,q.who)} thắng đấu giá ${T[i].n} với ${M(q.bid)}.`);acquire(S,q.who,i,q.bid)}else{push(S,'nosale',{tile:i});log(S,`Không ai mua ${T[i].n}.`)}
  pump(S);return}
 q.seat=nx}

/* ---- hành động: trả về lỗi (chuỗi) hoặc null ---- */
function act(S,seat,a){if(!S||S.phase==='over'||!a||typeof a.a!=='string')return 'Không hợp lệ.';const P=S.players[seat];if(!P||P.out)return 'Không hợp lệ.';fixAuc(S);
 const q=S.prompt,mine=seat===S.cur;const i=Number.isInteger(a.i)&&a.i>=0&&a.i<N?a.i:-1;const o=i>=0?S.own[i]:null;
 /* quản lý tài sản: trong lượt mình, hoặc khi đang phải trả nợ */
 const manage=(mine&&(S.phase==='roll'||S.phase==='end')&&!q)||(q&&q.t==='debt'&&q.seat===seat);
 switch(a.a){
 case 'roll':{if(!mine||S.phase!=='roll'||q)return 'Chưa tới lúc tung.';const d=[1+ri(6),1+ri(6)],sum=d[0]+d[1],eq=d[0]===d[1];push(S,'dice',{p:seat,d});log(S,`${P.name} tung ${d[0]} + ${d[1]} = ${sum}.`);
  if(P.jail){if(eq){P.jail=0;log(S,`${P.name} tung đôi nên được ra.`)}
   else if(P.jail>=3){P.jail=0;S.move=sum;owe(S,seat,BAIL,'kho','tiền chuộc');S.after='walk';S.phase='wait';pumpWalk(S);return null}
   else{P.jail++;log(S,`${P.name} vẫn bị giữ.`);S.phase='end';return null}}
  else S.dbl=eq;
  walk(S,seat,sum);land(S);return null}
 case 'bail':if(!mine||S.phase!=='roll'||q||!P.jail)return 'Không hợp lệ.';if(P.cash<BAIL)return 'Không đủ tiền chuộc.';settle(S,{p:seat,amt:BAIL,to:'kho',why:'tiền chuộc'});P.jail=0;push(S,'free',{p:seat});return null;
 case 'buy':if(!q||q.t!=='buy'||q.seat!==seat)return 'Không hợp lệ.';{const t=T[q.tile];if(P.cash<t.price)return 'Không đủ tiền.';log(S,`${P.name} mua ${t.n} giá ${M(t.price)}.`);S.prompt=null;acquire(S,seat,q.tile,t.price);pump(S);return null}
 case 'decline':if(!q||q.t!=='buy'||q.seat!==seat)return 'Không hợp lệ.';startAuction(S,q.tile,P.cash>=T[q.tile].price?seat:undefined);return null;
 case 'bid':{if(!q||q.t!=='auction'||q.seat!==seat)return 'Chưa tới lượt bạn trả giá.';const v=Math.floor(+a.v||0);if(q.who===seat)return 'Bạn đang trả cao nhất rồi.';if(v<q.min)return `Giá sàn là ${M(q.min)}.`;if(v<q.bid+5)return 'Giá phải cao hơn ít nhất 5 triệu.';if(v>P.cash)return 'Không đủ tiền.';q.bid=v;q.who=seat;q.hist.push({p:seat,v});if(q.hist.length>12)q.hist.shift();push(S,'bid',{p:seat,v});log(S,`${P.name} trả ${M(v)}.`);advanceBid(S,seat,false);skipPoor(S);return null}
 case 'fold':if(!q||q.t!=='auction'||q.seat!==seat)return 'Không hợp lệ.';if(q.who===seat)return 'Bạn đang trả cao nhất, không bỏ được.';push(S,'fold',{p:seat});log(S,`${P.name} bỏ đấu giá.`);advanceBid(S,seat,true);skipPoor(S);return null;
 case 'lux':if(!q||q.t!=='lux'||q.seat!==seat)return 'Không hợp lệ.';S.prompt=null;if(a.v){if(P.cash<LUXC){S.prompt=q;return 'Không đủ tiền.'}P.cash-=LUXC;P.paid+=LUXC;P.lux++;push(S,'pay',{p:seat,to:'kho',v:LUXC});log(S,`${P.name} sắm đồ ở ${T[q.tile].n} (tính ${M(LUXV)} cuối ván).`);toKho(S,LUXC)}pump(S);return null;
 case 'card':if(!q||q.t!=='card'||q.seat!==seat)return 'Không hợp lệ.';doCard(S);return null;
 case 'build':if(!manage||(q&&q.t==='debt'))return 'Chỉ xây trong lượt của bạn.';if(i<0||!canBuild(S,seat,i))return 'Không xây được ở đây.';{const c=ZONES[T[i].z].cost;if(P.cash<c)return 'Không đủ tiền.';P.cash-=c;P.paid+=c;o.imp++;push(S,'build',{p:seat,tile:i});log(S,`${P.name} dựng công trình thứ ${o.imp} ở ${T[i].n} (${M(c)}).`);return null}
 case 'unbuild':if(!manage)return 'Không hợp lệ.';if(!o||o.p!==seat||!o.imp)return 'Không có công trình.';{const c=Math.floor(ZONES[T[i].z].cost/2);o.imp--;P.cash+=c;push(S,'unbuild',{p:seat,tile:i});push(S,'gain',{p:seat,v:c});log(S,`${P.name} bán công trình ở ${T[i].n}, thu ${M(c)}.`);return null}
 case 'mort':if(!manage)return 'Không hợp lệ.';if(!o||o.p!==seat||o.mort||!T[i].price)return 'Không cầm được.';if(o.imp)return 'Bán công trình trước đã.';o.mort=true;{const c=Math.floor(T[i].price/2);P.cash+=c;push(S,'gain',{p:seat,v:c});log(S,`${P.name} cầm ${T[i].n}, được ${M(c)}.`);return null}
 case 'redeem':if(!manage||(q&&q.t==='debt'))return 'Không hợp lệ.';if(!o||o.p!==seat||!o.mort)return 'Không hợp lệ.';{const c=Math.ceil(T[i].price*.55);if(P.cash<c)return 'Không đủ tiền chuộc.';P.cash-=c;o.mort=false;push(S,'pay',{p:seat,to:'bank',v:c});log(S,`${P.name} chuộc ${T[i].n} (${M(c)}).`);return null}
 case 'paydebt':if(!q||q.t!=='debt'||q.seat!==seat)return 'Không hợp lệ.';if(P.cash<q.amt)return 'Vẫn chưa đủ tiền.';S.prompt=null;(S.after==='walk'?pumpWalk:pump)(S);return null;
 case 'broke':if(!q||q.t!=='debt'||q.seat!==seat)return 'Không hợp lệ.';if(P.cash>=q.amt)return 'Bạn vẫn đủ tiền trả.';if(assetsLeft(S,seat))return 'Vẫn còn tài sản để bán hoặc cầm.';S.after=null;goBroke(S);return null;
 case 'trade':{if(!mine||q||!(S.phase==='roll'||S.phase==='end'))return 'Chỉ đổi trong lượt của bạn.';const to=a.to;const Q=S.players[to];if(!Number.isInteger(to)||to===seat||!Q||Q.out)return 'Chọn người để đổi.';
  const ok=(l,p)=>Array.isArray(l)&&l.length<=8&&new Set(l).size===l.length&&l.every(k=>Number.isInteger(k)&&S.own[k]&&S.own[k].p===p&&!S.own[k].imp);
  const give=a.give||[],get=a.get||[],cash=Math.trunc(+a.cash||0);if(!ok(give,seat)||!ok(get,to))return 'Đất có công trình thì không đổi được.';if(!give.length&&!get.length)return 'Chọn ít nhất một thửa.';
  if(cash>0&&cash>P.cash)return 'Bạn không đủ tiền.';if(cash<0&&-cash>Q.cash)return 'Người kia không đủ tiền.';
  S.prompt={t:'trade',seat:to,from:seat,give:[...give],get:[...get],cash};push(S,'trade',{p:seat,to});log(S,`${P.name} đề nghị đổi với ${Q.name}.`);return null}
 case 'accept':{if(!q||q.t!=='trade'||q.seat!==seat)return 'Không hợp lệ.';const F=S.players[q.from];S.prompt=null;
  if((q.cash>0&&F.cash<q.cash)||(q.cash<0&&P.cash<-q.cash)||!q.give.every(k=>S.own[k]&&S.own[k].p===q.from)||!q.get.every(k=>S.own[k]&&S.own[k].p===seat))return 'Điều kiện đã thay đổi.';
  F.cash-=q.cash;P.cash+=q.cash;q.give.forEach(k=>{S.own[k].p=seat;push(S,'own',{p:seat,tile:k})});q.get.forEach(k=>{S.own[k].p=q.from;push(S,'own',{p:q.from,tile:k})});log(S,`${P.name} đồng ý đổi với ${F.name}.`);return null}
 case 'reject':if(!q||q.t!=='trade'||q.seat!==seat)return 'Không hợp lệ.';S.prompt=null;log(S,`${P.name} từ chối đổi.`);return null;
 case 'cancel':if(!q||q.t!=='trade'||q.from!==seat)return 'Không hợp lệ.';S.prompt=null;log(S,`${P.name} rút lại đề nghị đổi.`);return null;
 case 'call':if(S.mode!=='vote'||!mine||S.phase!=='roll'||q)return 'Chưa họp làng được.';if(P.called===P.lap)return 'Mỗi vòng chỉ được gọi họp một lần.';P.called=P.lap;
  S.prompt={t:'vote',by:seat,to:isC(S)?'lord':'commons',votes:{[seat]:true}};push(S,'vote',{p:seat});log(S,`${P.name} gọi họp làng: ${isC(S)?'quay lại Luật Chủ Đất':'theo Luật Làng Chung'}?`);tally(S);return null;
 case 'vote':if(!q||q.t!=='vote'||q.votes[seat]!==undefined)return 'Không hợp lệ.';q.votes[seat]=!!a.v;log(S,`${P.name} ${a.v?'thuận':'không thuận'}.`);tally(S);return null;
 case 'end':if(!mine||S.phase!=='end'||q)return 'Chưa xong lượt.';nextTurn(S);return null}
 return 'Không hợp lệ.'}
function pumpWalk(S){const d=S.dues[0];if(d&&S.players[d.p].cash<d.amt){S.prompt={t:'debt',seat:d.p,amt:d.amt,to:d.to,why:d.why};S.phase='wait';return}
 if(d){S.dues.shift();settle(S,d)}S.after=null;const n=S.move;S.move=0;walk(S,S.cur,n);land(S)}
function tally(S){const q=S.prompt,a=live(S);const yes=a.filter(i=>q.votes[i]===true).length,no=a.filter(i=>q.votes[i]===false).length,need=Math.floor(a.length/2)+1;
 if(yes>=need){S.law=q.to;S.prompt=null;push(S,'law',{law:S.law});log(S,S.law==='commons'?'Họp làng thông qua: từ nay tiền đất là của chung (Luật Làng Chung).':'Họp làng thông qua: quay lại Luật Chủ Đất.');if(isC(S))spend(S);checkEnd(S)}
 else if(no>a.length-need){S.prompt=null;push(S,'novote',{});log(S,'Họp làng không thông qua.')}}
/* loại người vắng (chủ phòng online) */
function kick(S,p){const P=S.players[p];if(P.out||S.phase==='over')return;fixAuc(S);P.out=true;for(const k in S.own)if(S.own[k].p===p)delete S.own[k];log(S,`${P.name} bị loại khỏi ván.`);push(S,'broke',{p,to:'bank'});S.dues=S.dues.filter(d=>d.p!==p&&d.to!==p);
 if(checkEnd(S))return;const q=S.prompt;
 if(q){if(q.t==='vote'){delete q.votes[p];tally(S)}
  else if(q.t==='trade'&&(q.seat===p||q.from===p))S.prompt=null;
  else if(q.t==='auction'){q.all=q.all.filter(x=>x!==p);q.hist=q.hist.filter(x=>x.p!==p);if(q.who===p){const l=q.hist[q.hist.length-1];q.who=l&&q.alive.includes(l.p)?l.p:null;q.bid=q.who===null?0:l.v}if(q.seat===p)advanceBid(S,p,true);else{q.alive=q.alive.filter(x=>x!==p);if(!q.alive.length||(q.alive.length===1&&q.alive[0]===q.who)){const z=q.alive[0];if(z===undefined){S.prompt=null;pump(S)}else{const i=q.tile;S.prompt=null;push(S,'sold',{p:z,tile:i,v:q.bid});log(S,`${nm(S,z)} thắng đấu giá ${T[i].n} với ${M(q.bid)}.`);acquire(S,z,i,q.bid);pump(S)}}else if(q.seat===q.who){const k=q.alive.indexOf(q.seat);q.seat=q.alive[(k+1)%q.alive.length]}}if(S.prompt===q)skipPoor(S)}
  else if(q.seat===p){S.prompt=null;S.after=null}
  else if(q.t==='debt'&&(q.to===p||!S.dues.length||S.dues[0].p!==q.seat||S.dues[0].to!==q.to))S.prompt=null}
 if(S.cur===p&&S.phase!=='over'){S.dues=[];S.prompt=null;S.after=null;nextTurn(S)}
 else if(!S.prompt&&S.phase==='wait')pump(S)}

/* ---- máy chơi ---- */
function zoneNeed(S,p,i){const t=T[i];if(t.k!=='lot')return 0;const l=zoneLots(t.z),m=l.filter(k=>S.own[k]&&S.own[k].p===p).length;return m/l.length}
function value(S,p,i){const t=T[i];let v=t.price;if(t.k==='lot')v*=1+(isC(S)?-.35:zoneNeed(S,p,i)*.8);else v*=isC(S)?.5:1+ferries(S,p)*.3;return v*(S.own[i]&&S.own[i].mort?.6:1)}
function bot(S,seat){const P=S.players[seat],q=S.prompt;if(!P||P.out||S.phase==='over')return null;const keep=Math.min(90,30+S.turn*6);
 if(q){
  if(q.t==='vote'){if(q.votes[seat]!==undefined)return null;const w=worth(S,seat),a=live(S).map(i=>worth(S,i)),avg=a.reduce((x,y)=>x+y,0)/a.length;const yes=q.to==='commons'?w<avg*1.02:w>avg*1.1;return{a:'vote',v:yes}}
  if(q.seat!==seat)return null;
  switch(q.t){
  case 'buy':return P.cash>=T[q.tile].price&&(P.cash-T[q.tile].price>=keep*.6||zoneNeed(S,seat,q.tile)>=.5)&&value(S,seat,q.tile)>=T[q.tile].price*.6?{a:'buy'}:{a:'decline'};
  case 'auction':{const mx=Math.min(P.cash-Math.min(keep,40),Math.floor(value(S,seat,q.tile)*(.75+Math.random()*.3)));const b=Math.max(q.min||10,q.bid+(Math.random()<.5?5:10));return b<=mx?{a:'bid',v:b}:{a:'fold'}}
  case 'lux':return{a:'lux',v:P.cash>LUXC+keep+60};
  case 'card':return{a:'card'};
  case 'trade':{const val=l=>l.reduce((s,k)=>s+value(S,seat,k),0);const g=val(q.give)+q.cash,l=val(q.get);const brk=q.get.some(k=>T[k].k==='lot'&&!isC(S)&&zoneLots(T[k].z).every(x=>x===k||q.get.includes(x)||(S.own[x]&&S.own[x].p===q.from)||q.give.includes(x)&&false));return g>=l*(brk?1.7:1.15)?{a:'accept'}:{a:'reject'}}
  case 'debt':{if(P.cash>=q.amt)return{a:'paydebt'};const mineL=Object.keys(S.own).map(Number).filter(k=>S.own[k].p===seat);
   const plain=mineL.filter(k=>T[k].price&&!S.own[k].mort&&!S.own[k].imp).sort((x,y)=>T[x].price-T[y].price);if(plain.length)return{a:'mort',i:plain[0]};
   const im=mineL.filter(k=>S.own[k].imp).sort((x,y)=>T[x].price-T[y].price);if(im.length)return{a:'unbuild',i:im[0]};return{a:'broke'}}}
  return null}
 if(S.cur!==seat)return null;
 if(S.phase==='roll'){
  if(S.mode==='vote'&&P.called!==P.lap&&P.lap>=1){const w=worth(S,seat),a=live(S).map(i=>worth(S,i)),avg=a.reduce((x,y)=>x+y,0)/a.length;if((!isC(S)&&w<avg*.8)||(isC(S)&&w>avg*1.5&&Math.random()<.2))return{a:'call'}}
  if(P.jail&&P.cash>BAIL+120&&P.jail>=2)return{a:'bail'};return{a:'roll'}}
 if(S.phase==='end'){const b=Object.keys(S.own).map(Number).filter(k=>canBuild(S,seat,k)&&P.cash-ZONES[T[k].z].cost>=keep+20).sort((x,y)=>ZONES[T[y].z].imp/ZONES[T[y].z].cost-ZONES[T[x].z].imp/ZONES[T[x].z].cost);if(b.length)return{a:'build',i:b[0]};
  const r=Object.keys(S.own).map(Number).filter(k=>S.own[k].p===seat&&S.own[k].mort&&P.cash-Math.ceil(T[k].price*.55)>=keep+60);if(r.length)return{a:'redeem',i:r[0]};
  return{a:'end'}}
 return null}
/* ai phải làm gì tiếp theo */
function actors(S){if(S.phase==='over')return[];const q=S.prompt;if(!q)return[S.cur];if(q.t==='vote')return live(S).filter(i=>q.votes[i]===undefined);return[q.seat]}

const E={minBid,floorBid,M,T,N,ZONES,CARDS,WORKS,goal,START,WAGE,BAIL,LUXC,LUXV,MAXIMP,SCHOOL,DIV_EACH,FARE,JAIL,POOR,create,act,bot,actors,worth,gini,due,landRent,impRent,canBuild,ownsZone,zoneLots,wage,work,live,kick,isC};
root.DCD=E;if(typeof module!=='undefined'&&module.exports)module.exports=E;
})(typeof window!=='undefined'?window:globalThis);
