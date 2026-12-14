/* Heights Arcade: Bowling (low-poly 3D, three.js r128). Ten frames, standard scoring. */
(function(){
window.HA_GAMES=window.HA_GAMES||{};
const LANE_W=1.06,HALF=LANE_W/2,HEAD=18.29,PIT=19.35,KICK=0.77,BR=0.109,PR=0.061,BM=7,PM=1.55;
const PIN_SPOTS=[];for(let r=0;r<4;r++)for(let i=0;i<=r;i++)PIN_SPOTS.push([(i-r/2)*0.3048,HEAD+r*0.2635]);

const CSS=`.bw-ui{position:absolute;inset:0;pointer-events:none;font-family:Nunito,sans-serif;color:#1d1840}
.bw-card{position:absolute;left:8px;right:8px;top:8px;display:grid;grid-template-columns:repeat(9,minmax(0,1fr)) minmax(0,1.45fr);background:rgba(255,255,255,.94);border-radius:14px;overflow:hidden;box-shadow:0 4px 0 rgba(29,24,64,.12)}
.bw-f{border-left:1px solid #e3dcef;text-align:center;padding:2px 0 4px}.bw-f:first-child{border-left:0}
.bw-f.on{background:#fff3b0}.bw-n{font-size:11px;color:#5d5680}.bw-r{font:800 14px/1.2 "Baloo 2";letter-spacing:2px;min-height:17px}.bw-t{font:800 16px/1.1 "Baloo 2";color:#e8584a;min-height:18px}
.bw-msg{position:absolute;left:0;right:0;top:34%;text-align:center;font:800 clamp(44px,13vw,110px)/1 "Baloo 2";color:#fff;opacity:0;transform:scale(.6);transition:opacity .2s,transform .35s cubic-bezier(.2,1.6,.4,1)}
.bw-msg.on{opacity:1;transform:scale(1)}.bw-msg{text-shadow:0 3px 0 rgba(29,24,64,.35)}.bw-msg.x{color:#ffcf40;text-shadow:0 3px 0 #9c2f2a,0 0 24px rgba(255,243,176,.9)}.bw-msg.s{color:#fff6e6;text-shadow:0 3px 0 #5b3fd1,0 0 20px rgba(255,215,176,.9)}
.bw-sub{display:block;font:800 20px Nunito;color:#fff;text-shadow:0 2px 0 rgba(29,24,64,.4);margin-top:6px}
.bw-hint{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom));width:max-content;max-width:calc(100% - 24px);text-align:center;font-weight:800;font-size:15px;color:#fff;background:rgba(29,24,64,.8);border-radius:16px;padding:8px 14px}.bw-hint:empty{display:none}
@media(max-width:520px){.bw-r{font-size:12px;letter-spacing:1px}.bw-t{font-size:13px}.bw-n{font-size:10px}}`;

window.HA_GAMES.bowling={start(box,api){
 const T=window.THREE;
 if(!document.getElementById('bw-css')){const s=document.createElement('style');s.id='bw-css';s.textContent=CSS;document.head.appendChild(s)}
 const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputEncoding=T.sRGBEncoding;
 box.appendChild(renderer.domElement);const cv=renderer.domElement;
 const ui=document.createElement('div');ui.className='bw-ui';ui.innerHTML='<div class="bw-card"></div><div class="bw-msg"></div><div class="bw-hint"></div>';box.appendChild(ui);
 const cardEl=ui.querySelector('.bw-card'),msgEl=ui.querySelector('.bw-msg'),hintEl=ui.querySelector('.bw-hint');

 const scene=new T.Scene();scene.background=new T.Color(0x4a2f3a);scene.fog=new T.Fog(0x4a2f3a,22,45);
 const cam=new T.PerspectiveCamera(45,1,0.05,80);
 function resize(){const w=box.clientWidth,h=box.clientHeight;renderer.setSize(w,h,false);cv.style.width='100%';cv.style.height='100%';cam.aspect=w/h;cam.fov=w/h<0.8?52:42;cam.updateProjectionMatrix()}
 const ro=new ResizeObserver(resize);ro.observe(box);resize();

 // ---- lights ----
 scene.add(new T.HemisphereLight(0xffe1c4,0x6a4050,0.6));
 const key=new T.DirectionalLight(0xffe0b0,0.6);key.position.set(1.5,7,15.5);key.target.position.set(0,0,18.8);scene.add(key,key.target);
 key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-1.6,right:1.6,top:2.2,bottom:-2.2,near:1,far:14});key.shadow.bias=-0.0015;
 const laneLight=new T.DirectionalLight(0xffe7c4,0.3);laneLight.position.set(0,6,2);laneLight.target.position.set(0,0,9);scene.add(laneLight,laneLight.target);
 const pinSpot=new T.PointLight(0xffe7b0,1.0,6,2);pinSpot.position.set(0,2.2,18.6);scene.add(pinSpot);
 const neonA=new T.PointLight(0xff9a6b,0.6,9,2),neonB=new T.PointLight(0xffcf40,0.6,9,2);neonA.position.set(-1.4,1.2,15);neonB.position.set(1.4,1.2,15);scene.add(neonA,neonB);

 // ---- lane ----
 const lc=document.createElement('canvas');lc.width=256;lc.height=2048;const g=lc.getContext('2d');
 for(let i=0;i<39;i++){const sh=200+((i*37)%17)-8;g.fillStyle=`rgb(${sh+30},${sh-25},${sh-95})`;g.fillRect(i*256/39,0,256/39+1,2048)}
 g.fillStyle='rgba(80,40,10,.25)';for(let i=0;i<39;i++)g.fillRect(i*256/39,0,1,2048);
 const zToV=z=>2048-(z/19.4)*2048;
 g.fillStyle='#c4704f';for(const [b,z] of [[5,4.6],[10,4.9],[15,5.2],[20,5.5],[25,5.2],[30,4.9],[35,4.6]]){const x=(39-b)*256/39,y=zToV(z);g.beginPath();g.moveTo(x,y-26);g.lineTo(x-4,y);g.lineTo(x+4,y);g.fill()}
 for(const b of [3,5,8,11,14,19,25,28,31,34,36]){g.beginPath();g.arc((39-b)*256/39,zToV(2.1),2.5,0,7);g.fill()}
 g.fillStyle='rgba(255,255,255,.18)';g.fillRect(0,zToV(17.4)-260,256,260);
 const laneTex=new T.CanvasTexture(lc);laneTex.encoding=T.sRGBEncoding;laneTex.anisotropy=8;
 const lane=new T.Mesh(new T.BoxGeometry(LANE_W,0.1,19.4),new T.MeshStandardMaterial({map:laneTex,roughness:0.28,metalness:0.05}));lane.position.set(0,-0.05,9.7);lane.receiveShadow=true;scene.add(lane);
 const foul=new T.Mesh(new T.BoxGeometry(LANE_W+0.5,0.002,0.03),new T.MeshBasicMaterial({color:0xe8584a}));foul.position.set(0,0.001,0);scene.add(foul);
 const dark=new T.MeshStandardMaterial({color:0x8a5a3c,roughness:0.55});
 for(const s of [-1,1]){
  const gut=new T.Mesh(new T.CylinderGeometry(0.12,0.12,19.4,8,1,true,0,Math.PI),new T.MeshStandardMaterial({color:0x7a5a6a,side:T.DoubleSide,roughness:0.4,flatShading:true}));gut.rotation.x=Math.PI/2;gut.rotation.y=Math.PI;gut.position.set(s*(HALF+0.12),0,9.7);scene.add(gut);
  const cap=new T.Mesh(new T.BoxGeometry(0.3,0.12,24),dark);cap.position.set(s*(KICK+0.15),0.0,11);cap.receiveShadow=true;scene.add(cap);
  const strip=new T.Mesh(new T.BoxGeometry(0.03,0.03,24),new T.MeshBasicMaterial({color:s<0?0xff9a6b:0xffcf40}));strip.position.set(s*(KICK+0.02),0.075,11);scene.add(strip);
  const wall=new T.Mesh(new T.BoxGeometry(0.06,1.2,2.6),new T.MeshStandardMaterial({color:0x7a4a3a,roughness:0.6}));wall.position.set(s*KICK,0.5,18.9);wall.receiveShadow=true;scene.add(wall);
  const wstrip=new T.Mesh(new T.BoxGeometry(0.02,0.04,2.6),new T.MeshBasicMaterial({color:s<0?0xff9a6b:0xffcf40}));wstrip.position.set(s*(KICK-0.035),1.08,18.9);scene.add(wstrip);
 }
 const deck=new T.Mesh(new T.BoxGeometry(LANE_W+0.48,0.1,0.8),new T.MeshStandardMaterial({color:0x2a1a24}));deck.position.set(0,-0.3,19.9);scene.add(deck);
 const floor=new T.Mesh(new T.PlaneGeometry(40,60),new T.MeshStandardMaterial({color:0x6a3f4a,roughness:0.95}));floor.rotation.x=-Math.PI/2;floor.position.set(0,-0.08,10);scene.add(floor);
 // masking unit with neon sign
 const mc=document.createElement('canvas');mc.width=1024;mc.height=256;const m=mc.getContext('2d');m.fillStyle='#5b3fd1';m.fillRect(0,0,1024,256);m.fillStyle='#4a2f8a';for(let i=0;i<1024;i+=64)m.fillRect(i,0,32,256);
 m.font='800 110px "Baloo 2",Nunito,sans-serif';m.textBaseline='middle';m.shadowBlur=18;const w1=m.measureText('HEIGHTS ').width,w2=m.measureText('LANES').width,x0=(1024-w1-w2)/2;m.shadowColor='#ff9a6b';m.fillStyle='#fff6e6';m.fillText('HEIGHTS ',x0,130);m.shadowColor='#ffcf40';m.fillStyle='#ffcf40';m.fillText('LANES',x0+w1,130);
 const maskTex=new T.CanvasTexture(mc);maskTex.encoding=T.sRGBEncoding;
 const mask=new T.Mesh(new T.PlaneGeometry(3.2,0.8),new T.MeshBasicMaterial({map:maskTex}));mask.position.set(0,1.55,20.3);mask.rotation.y=Math.PI;scene.add(mask);
 const back=new T.Mesh(new T.PlaneGeometry(6,3),new T.MeshStandardMaterial({color:0x7a4a3a}));back.position.set(0,0.6,20.35);back.rotation.y=Math.PI;scene.add(back);
 // cliff walls with arched sunset windows
 const wc=document.createElement('canvas');wc.width=1024;wc.height=256;{const q=wc.getContext('2d');q.fillStyle='#8a5a3c';q.fillRect(0,0,1024,256);
  q.fillStyle='#7a4a3a';for(let y=0;y<256;y+=32)for(let x=(y/32%2)*48;x<1024;x+=96)q.fillRect(x,y,90,28);
  for(let i=0;i<5;i++){const x=40+i*200,w=120,top=40,bot=210;const sg=q.createLinearGradient(0,top,0,bot);sg.addColorStop(0,'#5a4fa8');sg.addColorStop(0.45,'#ff9a6b');sg.addColorStop(0.8,'#ffe1a6');sg.addColorStop(1,'#ffcf40');
   q.fillStyle='#fff6e6';q.beginPath();q.moveTo(x-8,bot+8);q.lineTo(x-8,top+w/2);q.arc(x+w/2,top+w/2,w/2+8,Math.PI,0);q.lineTo(x+w+8,bot+8);q.fill();
   q.fillStyle=sg;q.beginPath();q.moveTo(x,bot);q.lineTo(x,top+w/2);q.arc(x+w/2,top+w/2,w/2,Math.PI,0);q.lineTo(x+w,bot);q.fill();
   q.fillStyle='#fff3b0';q.beginPath();q.arc(x+w*0.65,bot-38,16,0,7);q.fill();q.fillStyle='#6bbf59';q.beginPath();q.ellipse(x+w*0.3,bot-70,18,5,0,0,7);q.fill();
   q.fillStyle='#fff6e6';q.fillRect(x+w/2-3,top,6,bot-top);q.fillRect(x,top+w/2+20,w,6)}}
 const wallTex=new T.CanvasTexture(wc);wallTex.encoding=T.sRGBEncoding;
 for(const s of [-1,1]){const wm=new T.Mesh(new T.PlaneGeometry(20,4.2),new T.MeshBasicMaterial({map:wallTex,color:0xf2e2d8}));wm.position.set(s*3.2,1.7,10);wm.rotation.y=-s*Math.PI/2;scene.add(wm)}
 const ceil=new T.Mesh(new T.PlaneGeometry(7,26),new T.MeshStandardMaterial({color:0x7a4a3a,side:T.DoubleSide}));ceil.rotation.x=Math.PI/2;ceil.position.set(0,3.8,9);scene.add(ceil);
 for(let z=2;z<19;z+=3.5){const lamp=new T.Mesh(new T.SphereGeometry(0.12,8,6),new T.MeshBasicMaterial({color:0xfff3b0}));lamp.position.set(0,3.3,z);scene.add(lamp);const cord=new T.Mesh(new T.CylinderGeometry(0.005,0.005,0.5,4),new T.MeshBasicMaterial({color:0x4a4e69}));cord.position.set(0,3.55,z);scene.add(cord)}
 // neighbouring lanes for atmosphere
 for(const s of [-1,1]){const n=new T.Mesh(new T.BoxGeometry(LANE_W,0.1,19.4),new T.MeshStandardMaterial({color:0x8a5a30,roughness:0.4}));n.position.set(s*1.95,-0.05,9.7);scene.add(n)}

 // ---- pins ----
 const prof=[[0,0],[0.026,0],[0.034,0.03],[0.05,0.09],[0.0605,0.14],[0.055,0.19],[0.035,0.25],[0.023,0.28],[0.026,0.32],[0.03,0.35],[0.022,0.375],[0,0.381]].map(([r,y])=>new T.Vector2(r,y));
 const pinGeo=new T.LatheGeometry(prof,10);const pinMat=new T.MeshStandardMaterial({color:0xfff6e6,roughness:0.35,flatShading:true});
 const stripeGeo=new T.CylinderGeometry(0.0255,0.0285,0.014,10);const stripeMats=[0xff8fa3,0x7fd6c2,0xb79cf0,0xffb36b,0x5bc0eb].map(c=>new T.MeshStandardMaterial({color:c,roughness:0.4,flatShading:true}));
 const pins=PIN_SPOTS.map((_,pi)=>{const stripeMat=stripeMats[pi%stripeMats.length];const grp=new T.Group();const body=new T.Mesh(pinGeo,pinMat);body.castShadow=true;body.receiveShadow=true;grp.add(body);
  for(const y of [0.262,0.29]){const st=new T.Mesh(stripeGeo,stripeMat);st.position.y=y;st.scale.setScalar(y>0.28?0.92:1.02);grp.add(st)}
  scene.add(grp);return {grp,x:0,z:0,y:0,vx:0,vz:0,vy:0,state:'up',tilt:0,w:0,dx:0,dz:1,yaw:0,spin:0,wob:0,wobT:0,active:true}});
 // ---- ball ----
 const ballMesh=new T.Group();const bgeo=new T.IcosahedronGeometry(BR,2);{const pos=bgeo.attributes.position,col=[],c1=new T.Color(0x9b5de5),c2=new T.Color(0x7a48c8),c3=new T.Color(0xffcf40),c4=new T.Color(0xff8fa3),v=new T.Vector3();
  for(let i=0;i<pos.count;i+=3){v.set(0,0,0);for(let k=0;k<3;k++)v.add(new T.Vector3().fromBufferAttribute(pos,i+k));v.divideScalar(3).normalize();
   const swirl=Math.sin(Math.atan2(v.z,v.x)*2+v.y*5);const c=Math.abs(v.y-0.25*swirl)<0.13?c3:Math.abs(v.x+0.3*swirl)<0.09?c4:(v.x+v.z>0?c1:c2);for(let k=0;k<3;k++)col.push(c.r,c.g,c.b)}
  bgeo.setAttribute('color',new T.Float32BufferAttribute(col,3))}
 const ballBody=new T.Mesh(bgeo,new T.MeshStandardMaterial({vertexColors:true,roughness:0.2,metalness:0.1,flatShading:true}));ballBody.castShadow=true;ballMesh.add(ballBody);
 const holeMat=new T.MeshBasicMaterial({color:0x0b1433});for(const [a,b] of [[0.32,-0.22],[0.32,0.22],[-0.05,0]]){const h=new T.Mesh(new T.CircleGeometry(0.013,8),holeMat);const v=new T.Vector3(Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b)).normalize();h.position.copy(v.clone().multiplyScalar(BR*0.995));h.lookAt(v.clone().multiplyScalar(2));ballBody.add(h)}
 scene.add(ballMesh);
 const blob=new T.Mesh(new T.CircleGeometry(BR*1.1,16),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.35}));blob.rotation.x=-Math.PI/2;scene.add(blob);
 const trail=[...Array(36)].map(()=>{const m=new T.Mesh(new T.CircleGeometry(0.045,10),new T.MeshBasicMaterial({color:0xff8fa3,transparent:true,opacity:0,depthWrite:false}));m.rotation.x=-Math.PI/2;scene.add(m);return m});let trailI=0,trailZ=0;
 function dropTrail(){const m=trail[trailI++%trail.length];m.position.set(ball.x,0.004,ball.z);m.material.color.set(ball.spin>0?0xff8fa3:0xffcf40);m.material.opacity=Math.min(0.75,0.25+Math.abs(ball.spin)*0.7)}
 const sparks=[...Array(80)].map(()=>{const m=new T.Mesh(new T.OctahedronGeometry(0.025,0),new T.MeshBasicMaterial({color:0xfff3b0,transparent:true,opacity:0,depthWrite:false}));m.visible=false;scene.add(m);return {m,v:new T.Vector3(),life:0}});
 function sparkle(n){const cols=[0xfff3b0,0xffcf40,0xffd7b0,0xff8fa3,0xffffff];for(let i=0;i<n;i++){const s=sparks[i];s.m.position.set((Math.random()-0.5)*0.9,0.1+Math.random()*0.5,HEAD+0.3+(Math.random()-0.5)*0.6);s.v.set((Math.random()-0.5)*0.8,0.5+Math.random()*1.1,(Math.random()-0.5)*0.4);s.life=1.4+Math.random()*0.8;s.m.material.color.set(cols[i%cols.length]);s.m.visible=true;s.m.scale.setScalar(0.6+Math.random()*0.9)}}
 const guide=new T.Mesh(new T.PlaneGeometry(0.03,5),new T.MeshBasicMaterial({color:0xfff6e6,transparent:true,opacity:0.45}));guide.rotation.x=-Math.PI/2;scene.add(guide);

 // ---- game state ----
 const ball={x:0,y:BR,z:0.3,vx:0,vz:0,spin:0,roll:0,gutter:false,live:false,drop:0};
 const frames=[[],[],[],[],[],[],[],[],[],[]];let f=0,phase='aim',settleAt=0,passT=0,standingBefore=10,shake=0,strikes=0,spares=0,over=false;
 function rackAll(){pins.forEach((p,i)=>{Object.assign(p,{x:PIN_SPOTS[i][0],z:PIN_SPOTS[i][1],y:0,vx:0,vz:0,vy:0,state:'up',tilt:0,w:0,yaw:Math.random()*6,spin:0,wob:0,active:true});p.grp.visible=true})}
 function clearFallen(){pins.forEach(p=>{if(p.state!=='up'){p.active=false;p.grp.visible=false}else{p.vx=p.vz=p.vy=0;p.wob=0;p.y=0}})}
 function resetBall(){Object.assign(ball,{x:0,y:BR,z:0.3,vx:0,vz:0,spin:0,gutter:false,live:false,drop:0});phase='aim';standingBefore=pins.filter(p=>p.active&&p.state==='up').length;hint()}
 rackAll();resetBall();

 // ---- scoring ----
 function total(upto){const r=frames.flat();let s=0,i=0;const out=[];for(let fr=0;fr<10;fr++){const fa=frames[fr];if(!fa.length)break;
   if(fr<9){if(fa[0]===10){if(r[i+1]==null||r[i+2]==null)break;s+=10+r[i+1]+r[i+2];i+=1}else{if(fa.length<2)break;if(fa[0]+fa[1]===10){if(r[i+2]==null)break;s+=10+r[i+2]}else s+=fa[0]+fa[1];i+=2}}
   else{const need=(fa[0]===10||fa[0]+fa[1]===10)?3:2;if(fa.length<need)break;s+=fa.reduce((a,b)=>a+b,0)}
   out[fr]=s}
  return upto?out:s}
 function marks(fa,tenth){const o=[];for(let k=0;k<fa.length;k++){const v=fa[k];
   if(!tenth){if(k===0&&v===10){o.push('','X');break}o.push(k===1&&fa[0]+v===10?'/':v===0?'-':v)}
   else{const fresh=k===0||(k===1&&fa[0]===10)||(k===2&&((fa[0]===10&&fa[1]===10)||(fa[0]!==10&&fa[0]+fa[1]===10)));
    if(fresh)o.push(v===10?'X':v===0?'-':v);else o.push(fa[k-1]+v===10?'/':v===0?'-':v)}}
  return o.join(' ')}
 function card(){const tot=total(true);cardEl.innerHTML=frames.map((fa,i)=>`<div class="bw-f${i===f&&!over?' on':''}"><div class="bw-n">${i+1}</div><div class="bw-r">${marks(fa,i===9)}</div><div class="bw-t">${tot[i]??''}</div></div>`).join('')}
 card();
 function hint(){hintEl.textContent=phase==='aim'?(f===0&&!frames[0].length?'Drag sideways to line up, then swipe up to roll. Curve your swipe like ( or ) to put spin on it.':'Frame '+(f+1)+' · Curve your swipe to spin it'):''}
 let msgTimer=0;function msg(text,cls,sub){msgEl.className='bw-msg '+(cls||'');msgEl.innerHTML='';msgEl.append(text);if(sub){const s=document.createElement('span');s.className='bw-sub';s.textContent=sub;msgEl.append(s)}requestAnimationFrame(()=>msgEl.classList.add('on'));clearTimeout(msgTimer);msgTimer=setTimeout(()=>msgEl.classList.remove('on'),1500)}

 // ---- input ----
 let drag=null,keySpin=0;
 function pt(e){const r=cv.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top,t:performance.now()}}
 cv.addEventListener('pointerdown',e=>{if(phase!=='aim'||drag)return;const p=pt(e);drag={id:e.pointerId,start:p,bx:ball.x,pts:[p],launch:null};cv.setPointerCapture&&cv.setPointerCapture(e.pointerId)});
 cv.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const p=pt(e);drag.pts.push(p);if(drag.pts.length>60)drag.pts.shift();
  const W=box.clientWidth,H=box.clientHeight;const dx=p.x-drag.start.x,dy=p.y-drag.start.y;
  if(!drag.launch){if(dy<-H*0.04&&Math.abs(dy)>Math.abs(dx)*0.6){drag.launch=drag.pts[Math.max(0,drag.pts.length-3)]}else{ball.x=Math.max(-HALF+BR+0.02,Math.min(HALF-BR-0.02,drag.bx-dx/W*1.4))}}});
 function endDrag(e){if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;if(!d.launch)return;
  const H=box.clientHeight,pts=d.pts.filter(p=>p.t>=d.launch.t);if(pts.length<3)return;
  const end=pts[pts.length-1];let i=pts.length-1;while(i>0&&end.t-pts[i-1].t<120)i--;const st=pts[Math.max(0,i-1)];
  const dt=Math.max(0.016,(end.t-st.t)/1000),up=(st.y-end.y)/dt/H;if(up<0.2||d.launch.y-end.y<H*0.08)return;
  const n=pts.length,a=pts[0],m1=pts[Math.floor(n/3)],m2=pts[Math.floor(2*n/3)],b=pts[n-1];
  const ang=Math.atan2(b.x-a.x,a.y-b.y),a1=Math.atan2(m1.x-a.x,a.y-m1.y+0.01),a2=Math.atan2(b.x-m2.x,m2.y-b.y+0.01);
  throwBall(up,ang,a2-a1)}
 cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',()=>drag=null);
 function onKey(e){if(phase!=='aim')return;if(e.key==='ArrowLeft')ball.x=Math.min(HALF-BR,ball.x+0.03);else if(e.key==='ArrowRight')ball.x=Math.max(-HALF+BR,ball.x-0.03);else if(e.key==='ArrowUp'||e.key==='ArrowDown'){keySpin=Math.max(-1,Math.min(1,keySpin+(e.key==='ArrowUp'?0.25:-0.25)));hintEl.textContent=keySpin?'Spin: '+(keySpin>0?'hook right':'hook left')+' '+Math.round(Math.abs(keySpin)*100)+'%':'No spin'}else if(e.key===' '||e.key==='Enter'){e.preventDefault();throwBall(2,0,keySpin/2.4)}}
 addEventListener('keydown',onKey);
 function throwBall(up,ang,curve){
  const speed=Math.max(6,Math.min(10.5,5.2+up*1.6));ball.vz=speed;ball.vx=-speed*Math.tan(Math.max(-0.5,Math.min(0.5,ang)))*0.11;
  const c=Math.abs(curve)<0.06?0:curve;ball.spin=-Math.max(-1,Math.min(1,c*2.0));ball.live=true;phase='roll';passT=0;trailZ=0;
  hintEl.textContent=Math.abs(ball.spin)<0.1?'':(ball.spin<0?'Hooking right':'Hooking left')+' · spin '+Math.round(Math.abs(ball.spin)*100)+'%';api.sfx('roll');
 }

 // ---- physics ----
 function cpos(p){const s=Math.sin(p.tilt)*0.17;return [p.x+p.dx*s,p.z+p.dz*s]}
 function tip(p,vx,vz,speed){if(p.state!=='up')return;const L=Math.hypot(vx,vz)||1;p.state='tip';p.dx=vx/L;p.dz=vz/L;p.w=3+speed*2.5;p.spin=(Math.random()-0.5)*8;if(speed>2.2)p.vy=Math.min(1.6,speed*0.25)}
 function collide(ax,az,ra,ma,a,bx,bz,rb,mb,b,e,isBall){
  const dx=bx-ax,dz=bz-az,d=Math.hypot(dx,dz),min=ra+rb;if(d>=min||d===0)return;
  const nx=dx/d,nz=dz/d,over=min-d,tm=ma+mb;
  a.x-=nx*over*mb/tm;a.z-=nz*over*mb/tm;b.x+=nx*over*ma/tm;b.z+=nz*over*ma/tm;
  const rv=(b.vx-a.vx)*nx+(b.vz-a.vz)*nz;if(rv>0)return;
  const j=-(1+e)*rv/(1/ma+1/mb);
  const jitter=(Math.random()-0.5)*0.25;
  a.vx-=j*nx/ma;a.vz-=j*nz/ma;b.vx+=j*(nx+jitter*nz)/mb;b.vz+=j*(nz-jitter*nx)/mb;
  const sp=-rv;
  if(b.state==='up'&&sp>0.22)tip(b,b.vx,b.vz,sp);else if(b.state==='up'){b.wob=Math.min(0.25,sp);b.wobT=0}
  if(!isBall&&a.state==='up'&&sp>0.22)tip(a,a.vx,a.vz,sp);
  if(isBall&&sp>1){api.sfx('pins');shake=Math.min(0.06,shake+0.02)}else if(sp>0.6)api.sfx('hit');
 }
 function step(dt){
  if(ball.live){
   if(!ball.gutter){if(ball.z>8)ball.vx+=ball.spin*Math.min(1,(ball.z-8)/3)*1.6*dt;if(ball.z>trailZ+0.3&&Math.abs(ball.spin)>0.1&&ball.z<HEAD-0.3){trailZ=ball.z;dropTrail()}if(ball.vz<1.6)ball.vz=1.6;ball.x+=ball.vx*dt;ball.z+=ball.vz*dt;
    if(Math.abs(ball.x)>HALF&&ball.z<HEAD-0.15){ball.gutter=true;ball.vx=0;ball.spin=0;ball.x=Math.sign(ball.x)*(HALF+0.12)}}
   else{ball.z+=ball.vz*dt;ball.x+=(Math.sign(ball.x)*(HALF+0.12)-ball.x)*Math.min(1,dt*10);ball.y=Math.max(BR-0.08,ball.y-dt*0.8)}
   if(Math.abs(ball.x)>KICK-BR){ball.x=Math.sign(ball.x)*(KICK-BR);ball.vx*=-0.5}
   if(ball.z>PIT){ball.drop+=dt;ball.y-=dt*2}
   ball.roll+=ball.vz*dt/BR;
   if(!ball.gutter)for(const p of pins)if(p.active&&p.y<0.3){const [cx,cz]=cpos(p);collide(ball.x,ball.z,BR,BM,ball,cx,cz,p.state==='up'?PR:0.055,PM,p,0.55,true)}
  }
  for(let i=0;i<pins.length;i++){const a=pins[i];if(!a.active)continue;for(let k=i+1;k<pins.length;k++){const b=pins[k];if(!b.active||Math.abs(a.y-b.y)>0.2)continue;
   const [ax,az]=cpos(a),[bx,bz]=cpos(b);collide(ax,az,a.state==='up'?PR:0.055,PM,a,bx,bz,b.state==='up'?PR:0.055,PM,b,0.45,false)}}
  for(const p of pins){if(!p.active)continue;
   if(p.state==='tip'){p.w+=18*Math.sin(p.tilt+0.25)*dt;p.tilt+=p.w*dt;if(p.tilt>=Math.PI/2){p.tilt=Math.PI/2;p.state='down';p.w=0}}
   if(p.state!=='up'){p.yaw+=p.spin*dt;p.spin*=1-dt*1.5}
   const fr=p.state==='up'?4:p.y>0.01?0.2:1.6,sp=Math.hypot(p.vx,p.vz);if(sp>0){const k=Math.max(0,sp-fr*dt)/sp;p.vx*=k;p.vz*=k}
   p.x+=p.vx*dt;p.z+=p.vz*dt;
   if(p.vy||p.y>0){p.y+=p.vy*dt;p.vy-=9.8*dt;if(p.y<0){p.y=0;p.vy=p.vy<-1?-p.vy*0.25:0}}
   if(Math.abs(p.x)>KICK-0.05){p.x=Math.sign(p.x)*(KICK-0.05);p.vx=-p.vx*0.6}
   if(p.z>PIT||(Math.abs(p.x)>HALF+0.04&&p.z<PIT)){if(p.state==='up')tip(p,p.vx||0.01,p.vz||0.01,0.5);if(p.z>PIT){p.y-=dt*1.5;p.vy=Math.min(p.vy,0)}else p.y=Math.max(-0.07,p.y-dt)}
   if(p.y<-0.6){p.active=false;p.grp.visible=false;p.state='down'}
   if(p.wob>0){p.wobT+=dt;p.wob*=1-dt*2.5;if(p.wob<0.005)p.wob=0}
   if(p.z<HEAD-0.6&&p.state!=='up')p.z=Math.max(p.z,HEAD-0.8)}
 }
 function moving(){return pins.some(p=>p.active&&(Math.hypot(p.vx,p.vz)>0.05||p.state==='tip'||Math.abs(p.vy)>0.05))}

 // ---- roll result ----
 function finishRoll(){
  const standing=pins.filter(p=>p.active&&p.state==='up').length,k=standingBefore-standing;const fa=frames[f];fa.push(k);
  const first=fa.length===1,tenth=f===9;let label='',cls='',sub='';
  const fresh=first||(tenth&&(fa[fa.length-2]===10||(fa.length===3&&fa[0]+fa[1]===10)));
  if(k===10&&fresh){label='STRIKE!';cls='x';strikes++;api.sfx('strike')}
  else if(standing===0){label='SPARE!';cls='s';spares++;api.sfx('strike')}
  else if(ball.gutter&&k===0){label='Gutter ball'}
  else{label=k===0?'Missed':k+(k===1?' pin':' pins')}
  if(cls)sparkle(cls==='x'?70:40);
  let next='same',reset=false;
  if(!tenth){if(fa[0]===10||fa.length===2){next='frame';reset=true}}
  else{if(fa.length===1){reset=k===10}
   else if(fa.length===2){if(fa[0]===10){reset=fa[1]===10||standing===0}else if(fa[0]+fa[1]===10)reset=true;else next='over'}
   else next='over'}
  if(next==='frame'){f++}
  card();
  if(next==='over'){over=true;card();sub='Final score '+total();msg(label,cls,sub);phase='over';hintEl.textContent='';setTimeout(()=>api.finish(total(),`${strikes} strike${strikes===1?'':'s'}, ${spares} spare${spares===1?'':'s'}`),2200);return}
  if(!label.includes('!'))sub=(standing&&!reset)?standing+' left standing':'';
  msg(label,cls,sub);phase='wait';
  setTimeout(()=>{if(reset)rackAll();else clearFallen();resetBall();if(next==='frame'&&f<10)hint()},1600);
 }

 // ---- render loop ----
 const qd=new T.Quaternion(),wv=new T.Vector3();let raf=0,rollT=0,last=performance.now();const tmpQ=new T.Quaternion(),yQ=new T.Quaternion(),ax=new T.Vector3(),camPos=new T.Vector3(0,1.8,-2.9),look=new T.Vector3(0,0,11);
 function frame(now){raf=requestAnimationFrame(frame);const dt=Math.min(0.033,(now-last)/1000);last=now;
  if(phase==='roll'||phase==='settle'){for(let i=0;i<10;i++)step(dt/10)}
  rollT=phase==='roll'?rollT+dt:0;if(phase==='roll'&&(ball.z>PIT+0.3||ball.drop>0.4||rollT>8)){phase='settle';settleAt=now}
  if(phase==='roll'&&ball.z>HEAD-0.5)passT+=dt;
  if(phase==='settle'&&((!moving()&&now-settleAt>600)||now-settleAt>3500)){pins.forEach(p=>{if(p.state==='tip'){p.state='down';p.tilt=Math.PI/2}});finishRoll()}
  // ball mesh
  ballMesh.visible=ball.z<PIT+0.5&&phase!=='wait'||phase==='aim';ballMesh.position.set(ball.x,ball.y,ball.z);
  blob.visible=!ball.gutter&&ballMesh.visible;blob.position.set(ball.x,0.002,ball.z);
  guide.visible=phase==='aim';guide.position.set(ball.x,0.003,ball.z+2.8);
  for(const p of pins){if(!p.active)continue;ax.set(p.dz,0,-p.dx).normalize();const wob=p.wob?Math.sin(p.wobT*22)*p.wob*0.6:0;tmpQ.setFromAxisAngle(ax.lengthSq()?ax:ax.set(1,0,0),p.tilt+wob);yQ.setFromAxisAngle(new T.Vector3(0,1,0),p.yaw);p.grp.quaternion.copy(tmpQ).multiply(yQ);p.grp.position.set(p.x,p.y,p.z)}
  if(ball.live&&!ball.gutter){const side=ball.spin*28*(ball.z<8?1:Math.max(0.25,1-(ball.z-8)/8));wv.set(ball.vz/BR,0,-side);const a=wv.length()*dt;if(a>0){qd.setFromAxisAngle(wv.normalize(),a);ballBody.quaternion.premultiply(qd)}}
  else if(phase==='aim'){ballBody.quaternion.identity()}
  for(const m of trail)if(m.material.opacity>0)m.material.opacity=Math.max(0,m.material.opacity-dt*0.25);
  // camera
  let tp,tl;
  if(phase==='aim'){const port=cam.aspect<0.8;tp=new T.Vector3(ball.x*0.4,port?1.8:1.55,port?-2.9:-2.9);tl=new T.Vector3(ball.x*0.3,0,port?11:9.5)}
  else if(phase==='roll'||phase==='settle'||phase==='wait'||phase==='over'){const cz=Math.min(ball.z-2.4,14.4);tp=new T.Vector3(ball.x*0.3,0.85-Math.max(0,cz-10)*0.03,Math.max(-2.3,cz));tl=new T.Vector3(0,0.12,Math.min(ball.z+5,18.7))}
  camPos.lerp(tp,phase==='aim'?0.2:0.12);look.lerp(tl,0.12);
  cam.position.copy(camPos);if(shake>0){cam.position.x+=(Math.random()-0.5)*shake;cam.position.y+=(Math.random()-0.5)*shake;shake=Math.max(0,shake-dt*0.15)}
  cam.lookAt(look);
  for(const s of sparks)if(s.life>0){s.life-=dt;s.m.position.addScaledVector(s.v,dt);s.v.y-=0.25*dt;s.m.rotation.y+=dt*4;s.m.rotation.x+=dt*3;s.m.material.opacity=Math.min(1,s.life)*(0.6+0.4*Math.sin(s.life*20));if(s.life<=0)s.m.visible=false}
  renderer.render(scene,cam)}
 raf=requestAnimationFrame(frame);
 return {stop(){cancelAnimationFrame(raf);ro.disconnect();removeEventListener('keydown',onKey);clearTimeout(msgTimer);renderer.dispose();scene.traverse(o=>{o.geometry&&o.geometry.dispose();if(o.material){o.material.map&&o.material.map.dispose();o.material.dispose()}});box.innerHTML=''}};
}};
})();
