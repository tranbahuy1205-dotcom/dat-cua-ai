/* Bàn cờ 3D: hòn đất nổi, đường đá vòng quanh, làng ở giữa (three.js) */
(function(){
'use strict';
const COL=['#c0392b','#2563a8','#2e8b57','#d08a12','#7d4aa0','#0794a5'];
const KIND={gate:'#b8412f',card:'#33507a',need:'#c8a878',ferry:'#2f8f9d',util:'#5aa9d6',jail:'#70767c',lux:'#8c4a7e',legacy:'#caa02c',park:'#4f8f46',forbid:'#8f3434',poor:'#8d7558'};
const B=window.BOARD={ok:false,busy:0};
let shade=true,pulse=0,R,scene,cam,root,raf=0,dirty=true,tiles=[],pos=[],nrm=[],pawns=[],marks=[],dice=[],works=[],coins=[],sun,hemi,water,ground,hooks={},E=null,cur=null,last=0;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const view={tx:0,tz:0,dist:30,pitch:.95,t:{tx:0,tz:0,dist:30,pitch:.95},follow:false,top:false};
const tweens=[];
function tween(ms,fn,ease){return new Promise(res=>{if(document.hidden||B.fast){fn(1);dirty=true;return res()}ms/=(B.speed||1);const w={t0:performance.now(),ms,fn,ease:ease||(x=>x),res};tweens.push(w);setTimeout(()=>endTween(w),ms*2+400)})}
/* màn hình ẩn thì trình duyệt ngừng vẽ: kết thúc chuyển động ngay để ván không kẹt */
function endTween(w){const i=tweens.indexOf(w);if(i<0)return;tweens.splice(i,1);w.fn(1);dirty=true;w.res()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)tweens.slice().forEach(endTween);dirty=true});
const wait=ms=>new Promise(r=>setTimeout(r,document.hidden||B.fast?0:ms));
const out=x=>1-Math.pow(1-x,3),inout=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2,back=x=>1+2.7*Math.pow(x-1,3)+1.7*Math.pow(x-1,2);
const mat=(c,o)=>new THREE.MeshLambertMaterial({color:c,flatShading:!o||o.flatShading!==false});
let VC=null;
/* gộp mọi mảnh trong nhóm thành một khối, màu ghi vào từng đỉnh: cả nhóm chỉ tốn một lần vẽ */
function fuse(objs,inv,skip){const P=[],Nn=[],C=[];let n=0;objs.forEach(o=>o.traverse(m=>{if(!m.isMesh||m===skip)return;let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(m.matrixWorld);if(inv)g.applyMatrix4(inv);if(m.material.flatShading)g.computeVertexNormals();const k=g.attributes.position.count,c=new Float32Array(k*3),q=m.material.color;for(let i=0;i<k;i++){c[i*3]=q.r;c[i*3+1]=q.g;c[i*3+2]=q.b}P.push(g.attributes.position.array);Nn.push(g.attributes.normal.array);C.push(c);n+=k}));
 const cat=l=>{const a=new Float32Array(n*3);let o=0;l.forEach(x=>{a.set(x,o);o+=x.length});return new THREE.BufferAttribute(a,3)};const g=new THREE.BufferGeometry();g.setAttribute('position',cat(P));g.setAttribute('normal',cat(Nn));g.setAttribute('color',cat(C));VC=VC||new THREE.MeshLambertMaterial({vertexColors:true,side:2});return g}
const solid=(o,sh,skip)=>{o.updateMatrixWorld(true);return mesh(fuse([o],o.matrixWorld.clone().invert(),skip),VC,0,0,0,sh)};
const blob=r=>{const m=new THREE.Mesh(new THREE.CircleGeometry(r,20),new THREE.MeshBasicMaterial({color:'#000',transparent:true,opacity:.22,depthWrite:false}));m.rotation.x=-Math.PI/2;return m};
function mesh(g,m,x,y,z,sh){const o=new THREE.Mesh(g,m);o.position.set(x||0,y||0,z||0);o.castShadow=sh!==false;o.receiveShadow=true;return o}

/* ---- đường đi ---- */
let curve=[];
/* đường uốn lượn 9 nhịp: cùng diện tích mà ô to hơn so với vòng tròn trơn */
function layout(n){const a=11.6,b=9.7,e=2/2.9,W=9,A=2.5,base=t=>[-a*Math.sign(Math.sin(t))*Math.pow(Math.abs(Math.sin(t)),e),b*Math.sign(Math.cos(t))*Math.pow(Math.abs(Math.cos(t)),e)];
 const M=6000,Q=[],D=[0];for(let i=0;i<=M;i++){Q.push(base(i/M*Math.PI*2));if(i)D.push(D[i-1]+Math.hypot(Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1]))}
 const P=[],L=[0];for(let i=0;i<=M;i++){const x=Q[i][0],z=Q[i][1],g=[x/(a*a),z/(b*b)],l=Math.hypot(g[0],g[1]),d=A*(1-Math.cos(D[i]/D[M]*W*Math.PI*2))/2;P.push([x-g[0]/l*d,z-g[1]/l*d]);if(i)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]))}
 const tot=L[M],at=d=>{d=((d%tot)+tot)%tot;let lo=0,hi=M;while(hi-lo>1){const m=(lo+hi)>>1;L[m]<=d?lo=m:hi=m}const r=(d-L[lo])/(L[lo+1]-L[lo]||1);return[P[lo][0]+(P[lo+1][0]-P[lo][0])*r,P[lo][1]+(P[lo+1][1]-P[lo][1])*r]};
 const off=tot*.861;pos=[];nrm=[];curve=[];for(let k=0;k<160;k++){const c=at(k*tot/160);curve.push(V(c[0],0,c[1]))}
 for(let k=0;k<n;k++){const d=off+k*tot/n,c=at(d),u=at(d-.15),w=at(d+.15);pos.push(V(c[0],0,c[1]));const v=V(-(w[1]-u[1]),0,w[0]-u[0]).normalize();const o=c[0]/(a*a)*v.x+c[1]/(b*b)*v.z;if(o<0)v.negate();nrm.push(v)}}
/* ---- mặt ô ---- */
function face(i,img){const t=E.T[i],c=document.createElement('canvas');const px=B.small?384:512;c.width=c.height=px;const g=c.getContext('2d');g.scale(px/256,px/256);g.imageSmoothingQuality='high';
 const z=t.z&&E.ZONES[t.z];const mix=(c,k)=>{const n=parseInt(c.slice(1),16),f=v=>Math.round(v+(255-v)*k);return`rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`};const base=z?mix(z.c,.72):KIND[t.k]||'#c8a878';
 g.fillStyle=base;g.fillRect(0,0,256,256);
 if(z){g.lineWidth=30;g.strokeStyle=z.c;g.beginPath();g.arc(128,128,114,0,7);g.stroke()}
 else{g.lineWidth=10;g.strokeStyle='rgba(255,255,255,.55)';g.beginPath();g.arc(128,128,116,0,7);g.stroke()}
 if(!z){g.fillStyle='rgba(255,252,243,.92)';g.beginPath();g.arc(128,86,52,0,7);g.fill()}
 if(img)g.drawImage(img,128-(z?54:42),z?34:44,z?108:84,z?108:84);
 g.textAlign='center';g.fillStyle=z?'#1b1610':'#fff';g.lineJoin='round';g.lineWidth=6;g.strokeStyle=z?'rgba(255,255,255,.92)':'rgba(20,16,10,.6)';const tx=(s,x,y)=>{g.strokeText(s,x,y);g.fillText(s,x,y)};const w=t.n.split(' ');let lines=[t.n];g.font='800 30px "Be Vietnam Pro",Arial,sans-serif';
 if(g.measureText(t.n).width>158&&w.length>1){const m=Math.ceil(w.length/2);lines=[w.slice(0,m).join(' '),w.slice(m).join(' ')]}
 let fs=lines.length>1?30:35;g.font=`800 ${fs}px "Be Vietnam Pro",Arial,sans-serif`;while(Math.max(...lines.map(s=>g.measureText(s).width))>182&&fs>18){fs--;g.font=`800 ${fs}px "Be Vietnam Pro",Arial,sans-serif`}
 const y0=lines.length>1?164:177;lines.forEach((s,k)=>tx(s,128,y0+k*fs*.98));
 const sub=t.price?E.M(t.price):t.amt&&t.k==='need'?'−'+E.M(t.amt):t.k==='legacy'?'+'+E.M(t.amt):t.fee?'':'';
 if(sub){g.font='800 25px "Be Vietnam Pro",Arial,sans-serif';g.lineWidth=5;g.fillStyle=z?'#4a2a10':'#fff';tx(sub,128,lines.length>1?222:209)}
 const t2=new THREE.CanvasTexture(c);t2.colorSpace=THREE.SRGBColorSpace;t2.anisotropy=R.capabilities.getMaxAnisotropy();t2.generateMipmaps=true;return t2}
const loadImg=u=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u});

/* ---- mô hình ---- */
function hut(roof,s){const g=new THREE.Group();g.add(mesh(new THREE.BoxGeometry(.5,.34,.42),mat('#ecd3a4'),0,.17,0));const r=mesh(new THREE.ConeGeometry(.47,.34,4),mat(roof),0,.5,0);r.rotation.y=Math.PI/4;g.add(r);g.add(mesh(new THREE.BoxGeometry(.12,.2,.02),mat('#5a3b22'),0,.1,.215));g.scale.setScalar(s||1);return g}
function tree(s,c){const g=new THREE.Group();g.add(mesh(new THREE.CylinderGeometry(.07,.1,.5,5),mat('#7a4a2b'),0,.25,0));g.add(mesh(new THREE.IcosahedronGeometry(.36,0),mat(c||'#4f8f46'),0,.72,0));g.add(mesh(new THREE.IcosahedronGeometry(.24,0),mat('#629f50'),.2,.95,.06));g.scale.setScalar(s);return g}
function palm(s){const g=new THREE.Group();const t=mesh(new THREE.CylinderGeometry(.05,.09,1.3,6),mat('#8a6a45'),0,.65,0);t.rotation.z=.08;g.add(t);for(let i=0;i<6;i++){const l=mesh(new THREE.BoxGeometry(.6,.03,.14),mat('#5a9c4e'),0,1.3,0);l.rotation.set(0,i*Math.PI/3,-.5);l.translateX(.28);g.add(l)}g.scale.setScalar(s);return g}
function bigHouse(roof,w,d,h){const g=new THREE.Group();g.add(mesh(new THREE.BoxGeometry(w+.5,.14,d+.4),mat('#b9a98c'),0,.07,0));g.add(mesh(new THREE.BoxGeometry(w,h,d),mat('#e9c98f'),0,.14+h/2,0));
 for(let i=0;i<5;i++)g.add(mesh(new THREE.CylinderGeometry(.06,.06,h,6),mat('#7a3b22'),-w/2+i*w/4,.14+h/2,d/2+.08));
 const s=new THREE.Shape();const W=w/2+.45,H=.75;s.moveTo(-W,0);s.quadraticCurveTo(-W*.5,.12,-W*.28,H);s.lineTo(W*.28,H);s.quadraticCurveTo(W*.5,.12,W,0);s.lineTo(-W,0);
 const r=mesh(new THREE.ExtrudeGeometry(s,{depth:d+.5,bevelEnabled:false}),mat(roof),0,.14+h,-(d+.5)/2);g.add(r);g.add(mesh(new THREE.BoxGeometry(w*.62,.08,.1),mat('#6b2a1e'),0,.14+h+H+.03,0));return g}
function pawn(i){const g=new THREE.Group(),c=COL[i%6];
 const body=mesh(new THREE.LatheGeometry([[.001,0],[.3,0],[.31,.06],[.22,.1],[.2,.2],[.14,.46],[.1,.56]].map(p=>new THREE.Vector2(p[0],p[1])),16),mat(c,{flatShading:false,roughness:.55}));g.add(body);
 g.add(mesh(new THREE.SphereGeometry(.13,14,12),mat('#f0cfa8',{flatShading:false}),0,.66,0));
 const hat=mesh(new THREE.ConeGeometry(.34,.24,20,1),mat('#f2e2b4',{flatShading:false}),0,.82,0);g.add(hat);const band=mesh(new THREE.TorusGeometry(.2,.022,6,24),mat(c,{flatShading:false}),0,.79,0);band.rotation.x=Math.PI/2;g.add(band);
 const ring=mesh(new THREE.TorusGeometry(.42,.035,8,32),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.9}),0,.03,0,false);ring.rotation.x=Math.PI/2;ring.visible=false;const s=solid(g,false);s.receiveShadow=false;g.clear();g.add(s);g.add(ring);const sh=blob(.36);sh.position.y=.012;g.add(sh);g.userData.ring=ring;g.userData.sh=sh;g.scale.setScalar(1.4);return g}
function die(){const m=[];[3,4,1,6,2,5].forEach(n=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#fffaf0';g.fillRect(0,0,128,128);g.fillStyle=n===1?'#b8412f':'#22201c';
  ({1:[[1,1]],2:[[0,0],[2,2]],3:[[0,0],[1,1],[2,2]],4:[[0,0],[0,2],[2,0],[2,2]],5:[[0,0],[0,2],[1,1],[2,0],[2,2]],6:[[0,0],[0,1],[0,2],[2,0],[2,1],[2,2]]})[n].forEach(p=>{g.beginPath();g.arc(32+p[0]*32,32+p[1]*32,n===1?16:11,0,7);g.fill()});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;m.push(new THREE.MeshLambertMaterial({map:t}))});const o=new THREE.Mesh(new THREE.BoxGeometry(.9,.9,.9),m);o.visible=false;return o}
/* mặt +x=3 −x=4 +y=1 −y=6 +z=2 −z=5 → quay để mặt n ngửa lên */
const UP={1:[0,0,0],6:[Math.PI,0,0],2:[-Math.PI/2,0,0],5:[Math.PI/2,0,0],3:[0,0,Math.PI/2],4:[0,0,-Math.PI/2]};

/* ---- dựng cảnh ---- */
B.init=async(el,engine,h)=>{E=engine;hooks=h||{};B.el=el;
 try{R=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){B.ok=false;el.innerHTML='<p class="no3d">Máy này không bật được hình 3D. Bạn vẫn chơi được bằng bảng bên cạnh.</p>';return}
 B.ok=true;B.small=Math.min(screen.width,screen.height)<700;const dpr=devicePixelRatio||1;B.still=Math.min(Math.max(dpr,1.5),B.small?2.25:2);/* chạy và đứng cùng độ nét; chỉ máy quá chậm mới hạ, không dưới mức gốc của màn hình (điện thoại: 1,75) */B.ratio=B.still;B.floor=Math.min(B.still,Math.max(1,Math.min(dpr,1.75)));R.setPixelRatio(B.ratio);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.shadowMap.autoUpdate=false;R.outputColorSpace=THREE.SRGBColorSpace;el.appendChild(R.domElement);
 scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(34,1,.5,140);root=new THREE.Group();scene.add(root);
 hemi=new THREE.HemisphereLight('#fff7e0','#6a7a58',1.5);scene.add(hemi);sun=new THREE.DirectionalLight('#fff1d0',2.1);sun.position.set(-9,18,10);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);const sc=sun.shadow.camera;sc.left=-16.5;sc.right=16.5;sc.top=15;sc.bottom=-15;sc.far=60;sun.shadow.bias=-.0012;sun.shadow.normalBias=.04;scene.add(sun);
 water=mesh(new THREE.CircleGeometry(46,48),mat('#6fb0c4',{flatShading:false,roughness:.4}),0,-1.6,0,false);water.rotation.x=-Math.PI/2;root.add(water);
 const isl=new THREE.CylinderGeometry(EX,14,1.5,64);ground=mesh(isl,[mat('#8a6a45'),mat('#8fb26a',{flatShading:false}),mat('#8a6a45')],0,-.78,0);ground.scale.z=EZ/EX;root.add(ground);
 layout(E.N);
 const road=new THREE.CatmullRomCurve3(curve,true);const rd=mesh(new THREE.TubeGeometry(road,300,.8,8,true),mat('#cdb48a',{flatShading:false}),0,0,0,false);rd.scale.y=.1;root.add(rd);
 const imgs=await Promise.all(E.T.map(t=>loadImg(ICO.uri(t.i))));try{await Promise.race([document.fonts.load('800 30px "Be Vietnam Pro"','Đất'),wait(1500)])}catch(e){}
 const cg=new THREE.CylinderGeometry(1.06,1.14,.28,40,1,true),tg=new THREE.CircleGeometry(1.06,40);tg.rotateX(-Math.PI/2);
 E.T.forEach((t,i)=>{const z=t.z&&E.ZONES[t.z];root.add(mesh(cg,mat(z?z.c:KIND[t.k]||'#c8a878',{flatShading:false}),pos[i].x,.14,pos[i].z))});
 tiles=E.T.map((t,i)=>{const fx=face(i,imgs[i]);const o=mesh(tg,new THREE.MeshLambertMaterial({map:fx,emissiveMap:fx,emissive:'#ffffff',emissiveIntensity:.42}),pos[i].x,.282,pos[i].z,false);o.receiveShadow=false;o.userData.i=i;root.add(o);return o});
 props();
 marks=E.T.map((t,i)=>{const g=new THREE.Group();g.position.copy(pos[i]);root.add(g);return g});
 village();bake();
 dice=[die(),die()];dice.forEach(d=>root.add(d));
 for(let i=0;i<24;i++){const c=mesh(new THREE.CylinderGeometry(.22,.22,.08,14),mat('#e0b23f',{flatShading:false,metalness:.3,roughness:.45}),2.9+(i%4)*.46-.7,.04+Math.floor(i/8)*.085,-.2+Math.floor((i%8)/4)*.46);c.visible=false;root.add(c);coins.push(c)}
 input(R.domElement);new ResizeObserver(size).observe(el);size();loop();dirty=true};
/* chỗ đặt mô hình cạnh từng ô: gần ô của mình nhất, không đè ô khác, nhà cửa, mô hình khác */
let spots=[];
const EX=15.2,EZ=13.1;
function place(){spots=[];const R0=1.06,RM=.82,house=i=>E.T[i].k==='lot'||E.T[i].k==='ferry'||E.T[i].k==='util'?[pos[i].x+nrm[i].x*(E.T[i].k==='lot'?1.62:1.2),pos[i].z+nrm[i].z*(E.T[i].k==='lot'?1.62:1.2),E.T[i].k==='lot'?.75:.3]:null;
 const mid=[[0,-3.1,2.6],[-3.6,1.2,2.1],[3.5,-1.6,1.7],[1.9,3.1,2.2],[-2.3,-1,1],[-3.6,2.9,1.2],[3.6,1.1,1.4],[0,.6,1.2]];
 for(const pass of[0,1])E.T.forEach((t,i)=>{if((t.z?0:1)!==pass)return;let best=null;for(let d=1.8;d<=3.4;d+=.1)for(let a=0;a<48;a++){const x=pos[i].x+Math.cos(a/24*Math.PI)*d,z=pos[i].z+Math.sin(a/24*Math.PI)*d;
  if((x/(EX-.9))**2+(z/(EZ-.9))**2>1)continue;let ok=true,own=Math.hypot(x-pos[i].x,z-pos[i].z);
  for(let k=0;k<pos.length&&ok;k++){const q=Math.hypot(pos[k].x-x,pos[k].z-z);if(q<R0+RM-.12||(k!==i&&q<own+.12))ok=false;const hs=house(k);if(ok&&hs&&Math.hypot(hs[0]-x,hs[1]-z)<hs[2]+RM*.75)ok=false}
  if(ok&&spots.some(s=>s&&Math.hypot(s[0]-x,s[1]-z)<RM*1.75))ok=false;if(ok&&mid.some(m=>Math.hypot(m[0]-x,m[1]-z)<m[2]+.35))ok=false;if(!ok)continue;
  /* ưu tiên gần, hơi lùi về phía sau ô để không che chữ */
  let s=d+(z-pos[i].z)*.12;for(let k=0;k<pos.length;k++)s+=4*Math.max(0,1.62-Math.hypot(pos[k].x-x,pos[k].z-(z-.75)));s+=1.2*Math.max(0,Math.abs(x)-12.9);spots.forEach(o=>{if(o)s+=3*Math.max(0,2-Math.hypot(o[0]-x,o[1]-z))});if(!best||s<best[2])best=[x,z,s]}
 spots[i]=best})}
function props(){place();E.T.forEach((t,i)=>{const s=spots[i];if(!s)return;const g=MODELS.make(t.i);g.position.set(s[0],0,s[1]);g.scale.setScalar(1.12);root.add(g);
 const base=mesh(new THREE.CylinderGeometry(.86,.9,.05,24),mat(t.z?E.ZONES[t.z].c:KIND[t.k]||'#c8a878',{flatShading:false}),s[0],.0,s[1],false);root.add(base);
 /* lối nhỏ nối ô với mô hình */
 const dx=s[0]-pos[i].x,dz=s[1]-pos[i].z,l=Math.hypot(dx,dz),b=mesh(new THREE.BoxGeometry(.34,.04,l),mat('#e0cda0',{flatShading:false}),pos[i].x+dx/2,.0,pos[i].z+dz/2,false);b.rotation.y=Math.atan2(dx,dz);root.add(b)})}
B.missing=()=>E.T.filter((t,i)=>!spots[i]).map(t=>t.n);B.modelAt=i=>{const v=V(spots[i][0],.5,spots[i][1]).project(cam);return[(v.x+1)/2*B.el.clientWidth,(1-v.y)/2*B.el.clientHeight]};
function village(){const free=(x,z)=>pos.every(p=>Math.hypot(p.x-x,p.z-z)>1.75)&&spots.every(s=>!s||Math.hypot(s[0]-x,s[1]-z)>1.35)&&pos.every((p,i)=>!E.T[i].z||Math.hypot(p.x+nrm[i].x*1.62-x,p.z+nrm[i].z*1.62-z)>1.3);const add=(o,x,z,ry,chk)=>{if(chk&&!free(x,z))return o;o.position.set(x,0,z);o.rotation.y=ry||0;root.add(o);return o};
 add(bigHouse('#a8432f',3.2,1.5,.8),0,-3.1);
 const pond=mesh(new THREE.CylinderGeometry(1.7,1.8,.1,32),mat('#5aa0b8',{flatShading:false,roughness:.3}),-3.6,.02,1.2,false);pond.scale.z=.75;root.add(pond);for(let i=0;i<5;i++){const l=mesh(new THREE.CylinderGeometry(.2,.2,.03,10),mat('#4f9d4a'),-3.6+Math.cos(i*1.4)*.95,.09,1.2+Math.sin(i*1.4)*.6,false);root.add(l);if(i%2)root.add(mesh(new THREE.IcosahedronGeometry(.1,0),mat('#f39ab5'),l.position.x,.18,l.position.z))}
 const by=tree(2.1,'#437f3c');add(by,-5.6,-2.2);
 [[5.9,-2.9,1],[6.2,1.6,.9],[-6.3,2.6,.9],[-1.3,5.2,.8],[-6.6,.2,.7],[6.9,-.8,.8],[-2.6,-5.2,.8],[3,-5,.9]].forEach(p=>add(tree(p[2]),p[0],p[1],p[0],1));
 [[-4.6,-4,.5,'#b8925a'],[4.9,-3.9,-.4,'#b8925a'],[5.3,3.1,-.7,'#a98450'],[-5.4,4.2,.6,'#a98450'],[6,.3,-1.2,'#b8925a']].forEach(p=>{const t=hut(p[3],1.5);add(t,p[0],p[1],p[2],1)});
 /* ruộng lúa */
 [[3.6,1.1,1.9,1.2],[5.1,2,0,0],[-1.4,-.9,0,0]].filter(p=>p[2]).forEach(p=>{for(let r=0;r<2;r++)for(let c=0;c<2;c++){const f=mesh(new THREE.BoxGeometry(p[2]/2-.08,.1,p[3]/2-.08),mat((r+c)%2?'#7fb552':'#a8c95a'),p[0]+(c-.5)*p[2]/2,.03,p[1]+(r-.5)*p[3]/2,false);root.add(f);for(let s=0;s<6;s++)root.add(mesh(new THREE.ConeGeometry(.05,.22,4),mat('#5f9a3f'),f.position.x+(s%3-1)*.22,.16,f.position.z+(s<3?-.12:.12),false))}});
 /* đường từ đình ra ao */
 {const pa=new THREE.CatmullRomCurve3([V(0,0,-2.2),V(.4,0,-.6),V(-.3,0,1),V(.2,0,3.4)]);const pt=mesh(new THREE.TubeGeometry(pa,40,.34,6),mat('#cdb48a',{flatShading:false}),0,.0,0,false);pt.scale.y=.1;root.add(pt)}
 [[3.9,-4.5,.8],[-4.3,4.6,.8],[4.3,4.3,.8]].forEach(p=>add(palm(p[2]),p[0],p[1],p[0],1));
 for(let i=0;i<26;i++){const a=i/26*Math.PI*2+.1;const t=i%3?tree(.75+(i%4)*.1):palm(.85);add(t,Math.cos(a)*(13.6+i%3*.4),Math.sin(a)*(11.6+i%3*.35),a,1)}
 /* 4 công trình chung, ẩn cho tới khi quỹ làng dựng */
 const w1=new THREE.Group();w1.add(mesh(new THREE.CylinderGeometry(.55,.6,.5,18,1,true),mat('#b9b3a6',{side:2}),0,.25,0));w1.add(mesh(new THREE.CylinderGeometry(.5,.5,.06,18),mat('#4d9ecb'),0,.36,0));[-.55,.55].forEach(x=>w1.add(mesh(new THREE.BoxGeometry(.08,1.3,.08),mat('#7a4a2b'),x,.65,0)));const rf=mesh(new THREE.ConeGeometry(.95,.45,4),mat('#a8432f'),0,1.5,0);rf.rotation.y=Math.PI/4;w1.add(rf);add(w1,-2.3,-1);
 const w2=new THREE.Group();for(let i=0;i<5;i++)w2.add(mesh(new THREE.BoxGeometry(.36,.08,1),mat('#9a6f43'),i*.4-.8,.3,0));[-.9,.9].forEach(x=>[-.45,.45].forEach(z=>w2.add(mesh(new THREE.CylinderGeometry(.06,.06,.6,6),mat('#6b4a2b'),x,.3,z))));w2.add(mesh(new THREE.BoxGeometry(1,.22,.4),mat('#7a4a2b'),0,.16,.95));add(w2,-3.6,2.9);
 const w3=bigHouse('#2f5f9a',1.9,1.1,.7);w3.add(mesh(new THREE.CylinderGeometry(.03,.03,1.4,6),mat('#6b4a2b'),1.4,.7,.4));w3.add(mesh(new THREE.BoxGeometry(.5,.3,.03),mat('#c0392b'),1.67,1.25,.4));add(w3,3.5,-1.6,-.3);
 const w4=new THREE.Group();['#c8553d','#d3a02a','#2e8b57'].forEach((c,k)=>{const s=new THREE.Group();[-.35,.35].forEach(x=>[-.3,.3].forEach(z=>s.add(mesh(new THREE.CylinderGeometry(.035,.035,.8,5),mat('#7a4a2b'),x,.4,z))));const t=mesh(new THREE.ConeGeometry(.7,.36,4),mat(c),0,.98,0);t.rotation.y=Math.PI/4;s.add(t);s.add(mesh(new THREE.BoxGeometry(.75,.1,.5),mat('#e0c08a'),0,.4,0));s.position.set(k*1.25-1.25,0,(k%2)*.5);w4.add(s)});add(w4,1.9,3.1);
 works=[w1,w2,w3,w4]}
/* gộp toàn bộ cảnh tĩnh: một khối đổ bóng, một khối nằm sát đất không đổ bóng */
function bake(){works=works.map(w=>{const s=solid(w,true);s.position.copy(w.position);s.rotation.copy(w.rotation);s.visible=false;root.remove(w);root.add(s);return s});root.updateMatrixWorld(true);
 const keep=new Set([water,ground,...tiles,...marks,...works]),cs=[],nc=[];root.children.slice().forEach(c=>{if(keep.has(c))return;(c.isMesh&&!c.castShadow?nc:cs).push(c)});
 [[cs,true],[nc,false]].forEach(([l,s])=>{if(!l.length)return;const g=fuse(l);l.forEach(o=>root.remove(o));root.add(mesh(g,VC,0,0,0,s))})}
/* ---- đồng bộ ---- */
function offs(S,i){const g=S.players.map((p,k)=>k).filter(k=>!S.players[k].out&&pawns[k]&&pawns[k].userData.at===pawns[i].userData.at);const n=g.length,k=g.indexOf(i);if(n<2)return[0,0];const a=k/n*Math.PI*2-.6;return[Math.cos(a)*.48,Math.sin(a)*.42]}
function seat(S,i,at){const p=pawns[i],o=offs(S,i),t=at===undefined?p.userData.at:at;return V(pos[t].x+o[0],.29,pos[t].z+o[1])}
B.sync=(S,quick)=>{if(!B.ok)return;cur=S;
 while(pawns.length<S.players.length){const k=pawns.length,p=pawn(k);p.userData.at=S.players[k].pos;root.add(p);pawns.push(p)}
 while(pawns.length>S.players.length)root.remove(pawns.pop());
 pawns.forEach((p,i)=>{p.visible=!S.players[i].out;p.userData.ring.visible=i===S.cur&&S.phase!=='over';if(!p.userData.moving)p.userData.at=S.players[i].pos});
 pawns.forEach((p,i)=>{if(p.userData.moving)return;const to=seat(S,i);if(quick)p.position.copy(to);else{const fr=p.position.clone();if(fr.distanceTo(to)>.01)tween(220,x=>p.position.lerpVectors(fr,to,x),out)}});
 E.T.forEach((t,i)=>{const o=S.own[i],key=o?o.p+'|'+o.imp+'|'+(o.mort?1:0):'';const g=marks[i];if(g.userData.k===key)return;shade=true;const pop=g.userData.k!==undefined&&!quick;g.userData.k=key;g.children.forEach(c=>c.geometry&&c.geometry.dispose());g.clear();g.scale.setScalar(1);const tm=new THREE.Group();
  tiles[i].material.color.set(o&&o.mort?'#7c7c7c':'#ffffff');tiles[i].material.emissiveIntensity=o&&o.mort?.06:.42;if(!o)return;const c=COL[S.players[o.p]?S.players[o.p].c%6:0],n=nrm[i];
  const fl=new THREE.Group();fl.add(mesh(new THREE.CylinderGeometry(.035,.035,.9,6),mat('#5a3b22'),0,.45,0));const fg=mesh(new THREE.BoxGeometry(.46,.28,.03),mat(c,{flatShading:false}),.24,.74,0);fl.add(fg);fl.position.set(n.x*1.2,0,n.z*1.2);tm.add(fl);
  const ring=mesh(new THREE.TorusGeometry(1.08,.075,8,44),mat(c,{flatShading:false}),0,.26,0,false);ring.rotation.x=Math.PI/2;tm.add(ring);
  const tx=-n.z,tz=n.x;for(let k=0;k<o.imp;k++){const h=hut(c,1.05+k*.1);h.position.set(n.x*1.62+tx*(k-(o.imp-1)/2)*.68,0,n.z*1.62+tz*(k-(o.imp-1)/2)*.68);h.rotation.y=Math.atan2(-n.x,-n.z);tm.add(h)}
  g.add(solid(tm,true));
  if(pop){g.scale.setScalar(.2);tween(420,x=>{g.scale.setScalar(.2+.8*back(x));if(x>=1)shade=true})}});
 works.forEach((w,k)=>{const on=S.works>k;if(on&&!w.visible){w.visible=true;shade=true;if(!quick){w.scale.setScalar(.01);tween(700,x=>{w.scale.setScalar(Math.max(.01,back(x)));if(x>=1)shade=true})}}else if(!on){if(w.visible)shade=true;w.visible=false}else w.scale.setScalar(1)});
 const nC=Math.min(24,Math.ceil(S.treasury/12));coins.forEach((c,k)=>{c.visible=k<nC});
 const C=S.law==='commons';hemi.color.set(C?'#fff9e6':'#eceae6');hemi.groundColor.set(C?'#7c8f5c':'#5c6258');sun.color.set(C?'#fff0c4':'#ffd9b0');sun.intensity=C?2.3:2;ground.material[1].color.set(C?'#93bd68':'#9aa36a');water.material.color.set(C?'#6fb6c9':'#7fa0ad');dirty=true};
B.reset=()=>{pawns.forEach(p=>root.remove(p));pawns=[];marks.forEach(g=>{g.clear();g.userData.k=undefined});works.forEach(w=>{w.visible=false});dice.forEach(d=>{d.visible=false});dirty=shade=true};
B.move=async(S,i,path,slow)=>{if(!B.ok||!pawns[i])return;const p=pawns[i];p.userData.moving=true;
 for(const t of path){const fr=p.position.clone();p.userData.at=t;const to=seat(S,i,t);const far=fr.distanceTo(to)>4,ms=far?600:path.length>8?115:150;if(hooks.step)hooks.step(far);
  await tween(ms,x=>{p.position.lerpVectors(fr,to,inout(x));p.position.y=.29+Math.sin(x*Math.PI)*(far?2.2:.55);p.userData.sh.position.y=.012-(p.position.y-.29)/1.4;if(view.follow){view.t.tx=p.position.x;view.t.tz=p.position.z}})}
 p.userData.moving=false;dirty=true};
B.roll=async d=>{if(!B.ok)return;const jobs=dice.map((o,k)=>{o.visible=true;const fr=V((k?2.2:-2.2),6,7),to=V(k?.75:-.75,.46,.6+(k?.25:0));const e=UP[d[k]],q1=new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0],e[1],e[2]));const yaw=new THREE.Quaternion().setFromAxisAngle(V(0,1,0),(Math.random()-.5)*.9);q1.premultiply(yaw);
  const ax=V(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();return tween(760,x=>{o.position.set(fr.x+(to.x-fr.x)*out(x),to.y+(1-x)*5.2*Math.abs(Math.cos(x*Math.PI*2.5)),fr.z+(to.z-fr.z)*out(x));const s=new THREE.Quaternion().setFromAxisAngle(ax,(1-out(x))*16);o.quaternion.copy(q1).multiply(s)})});
 if(view.follow){/* giữ góc nhìn */}await Promise.all(jobs);dirty=true};
B.hideDice=()=>{dice.forEach(d=>{d.visible=false});dirty=true};
B.pulse=i=>{if(!B.ok)return;const o=tiles[i];tween(500,x=>{o.position.y=.282+Math.sin(x*Math.PI)*.3})};
/* ---- góc nhìn ---- */
/* khoảng cách và điểm ngắm vừa đủ để thấy hết 36 ô */
let fitC={};
function fit(){const key=cam.aspect.toFixed(3)+view.top;if(fitC.key===key)return fitC.d;const c=new THREE.PerspectiveCamera(cam.fov,cam.aspect,.5,200),pt=view.top?1.5:.95,q=V(0,0,0);let best=null;
 const px=.97;
 for(let d=14;d<110&&!best;d+=.5){for(const tz of[0,.5,1,-.5,1.5,-1,2,2.5]){c.position.set(0,Math.sin(pt)*d,tz+Math.cos(pt)*d);c.lookAt(0,0,tz);c.updateMatrixWorld();c.updateProjectionMatrix();let ok=true,yt=-9,yb=9;
  for(let k=0;k<pos.length&&ok;k++)for(const s of[[-1.2,0],[1.2,0],[0,1.2],[0,-1.2]]){{const w=spots[k];if(w&&Math.abs(w[0])>11){q.set(w[0]+Math.sign(w[0])*.75,0,w[1]).project(c);if(Math.abs(q.x)>.995){ok=false;break}}}q.set(pos[k].x+s[0],s[1]<0?.9:0,pos[k].z+s[1]).project(c);if(Math.abs(q.x)>px||q.y>.9||q.y<-.83){ok=false;break}yt=Math.max(yt,q.y);yb=Math.min(yb,q.y)}
  /* canh giữa theo chiều dọc */
  if(ok){const o=Math.abs((yt+yb)/2);if(!best||o<best[2])best=[d,tz,o]}}}
 best=best||[60,0];fitC={key,d:best[0],tz:best[1]};return fitC.d}
B.overview=()=>{view.follow=false;view.t.tx=0;view.t.dist=fit();view.t.tz=fitC.tz;view.t.pitch=view.top?1.5:.95;dirty=true};
B.follow=i=>{if(!B.ok||!pawns[i])return;view.follow=true;const p=pawns[i].position;view.t.tx=p.x*.86;view.t.tz=p.z*.86;view.t.dist=Math.min(fit(),18);view.t.pitch=view.top?1.5:.9;dirty=true};
B.focus=i=>{if(view.follow)B.follow(i)};
B.isFollow=()=>view.follow;
B.toggleTop=()=>{view.top=!view.top;view.t.pitch=view.top?1.5:.95;if(!view.follow)B.overview();dirty=true;return view.top};
function size(){if(!B.ok)return;const w=B.el.clientWidth,h=B.el.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();if(!view.follow){B.overview();if(!view.init){view.init=true;view.dist=view.t.dist;view.tz=view.t.tz}}dirty=true}
function input(c){const pts=new Map();let moved=0,pinch=0;c.style.touchAction='none';
 c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);moved=0;pinch=0});
 c.addEventListener('pointermove',e=>{const a=pts.get(e.pointerId);if(!a){return}const dx=e.clientX-a[0],dy=e.clientY-a[1];
  if(pts.size===1){moved+=Math.abs(dx)+Math.abs(dy);if(moved>6){if(sharp&&B.ratio!==B.still){sharp=false;R.setPixelRatio(B.ratio);R.setSize(B.el.clientWidth,B.el.clientHeight,false)}drag=true;const k=view.dist/c.clientHeight*.62;view.follow=false;view.t.tx=Math.max(-12,Math.min(12,view.t.tx-dx*k));view.t.tz=Math.max(-10,Math.min(10,view.t.tz-dy*k*1.25));view.tx=view.t.tx;view.tz=view.t.tz;if(hooks.free)hooks.free()}}
  pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size===2){moved=99;const[p,q]=[...pts.values()];const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pinch){view.t.dist=Math.max(8,Math.min(fit()*1.15,view.t.dist*pinch/d))}pinch=d}dirty=true});
 const up=e=>{if(pts.has(e.pointerId)&&pts.size===1&&moved<=6&&e.type==='pointerup')pick(e);pts.delete(e.pointerId);pinch=0;if(!pts.size){drag=false;calm=performance.now();dirty=true}};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
 c.addEventListener('wheel',e=>{e.preventDefault();view.t.dist=Math.max(8,Math.min(fit()*1.15,view.t.dist*(1+Math.sign(e.deltaY)*.1)));dirty=true},{passive:false})}
function pick(e){const r=R.domElement.getBoundingClientRect(),m=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),rc=new THREE.Raycaster();rc.setFromCamera(m,cam);const h=rc.intersectObjects(tiles,false)[0];if(h&&hooks.tile){hooks.tile(h.object.userData.i);return}
 const q=V(0,0,0);let bi=-1,bd=46;spots.forEach((s,i)=>{if(!s)return;q.set(s[0],.5,s[1]).project(cam);const d=Math.hypot((q.x-m.x)/2*r.width,(q.y-m.y)/2*r.height);if(d<bd){bd=d;bi=i}});if(bi>=0&&bd<Math.max(16,r.width/view.dist*.55)&&hooks.tile)hooks.tile(bi)}
B.screen=i=>{const v=pawns[i]?pawns[i].position.clone():V(0,0,0);v.y+=1.6;v.project(cam);return[(v.x+1)/2*B.el.clientWidth,(1-v.y)/2*B.el.clientHeight]};
let slow=18,seen=0,calm=0,sharp=false,drag=false;
/* máy vẽ không kịp: giảm độ nét, rồi tắt bóng đổ */
function degrade(){if(sun.castShadow){sun.castShadow=false;dirty=true;return}if(B.ratio<=B.floor)return;B.ratio=Math.max(B.floor,B.ratio-.25);sharp=false;R.setPixelRatio(B.ratio);R.setSize(B.el.clientWidth,B.el.clientHeight,false);dirty=true}
B.quality=()=>({ratio:B.ratio,shadow:sun&&sun.castShadow,slow:Math.round(slow),sharp,w:R.domElement.width,css:B.el.clientWidth});
function loop(t){raf=requestAnimationFrame(loop);t=t||0;const raw=t-last,dt=Math.min(60,raw);last=t;
 for(let i=tweens.length-1;i>=0;i--){const w=tweens[i],x=Math.min(1,(performance.now()-w.t0)/w.ms);w.fn(w.ease(x));dirty=true;if(x>=1){tweens.splice(i,1);w.res()}}
 const k=1-Math.pow(.004,dt/1000);let mv=0;['tx','tz','dist','pitch'].forEach(n=>{const d=view.t[n]-view[n];if(Math.abs(d)>.002){view[n]+=d*k;mv=1}});
 if(mv)dirty=true;const busy=tweens.length>0||mv;if(busy&&!document.hidden&&raw>0&&raw<400){slow=slow*.92+raw*.08;if(t>6000&&++seen>45&&slow>30){seen=0;slow=18;degrade()}}else if(!busy)seen=Math.max(0,seen-1);
 if(B.ratio===B.still)calm=t;else if(busy){calm=t;if(sharp){sharp=false;R.setPixelRatio(B.ratio);R.setSize(B.el.clientWidth,B.el.clientHeight,false);dirty=true}}
 else if(!sharp&&t-calm>260&&!drag){sharp=true;R.setPixelRatio(B.still);R.setSize(B.el.clientWidth,B.el.clientHeight,false);dirty=true}
 if(!dirty)return;dirty=false;
 cam.position.set(view.tx,Math.sin(view.pitch)*view.dist,view.tz+Math.cos(view.pitch)*view.dist);cam.lookAt(view.tx,0,view.tz);if(shade){R.shadowMap.needsUpdate=true;shade=false}R.render(scene,cam)}
B.stats=()=>({calls:R.info.render.calls,tris:R.info.render.triangles,geo:R.info.memory.geometries});
B.bench=n=>{const gl=R.getContext();const px=new Uint8Array(4);const t=performance.now();for(let i=0;i<n;i++){R.shadowMap.needsUpdate=!!B.benchShadow;R.render(scene,cam);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)}return(performance.now()-t)/n};
B.colors=COL;
})();
