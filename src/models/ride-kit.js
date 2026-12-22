// What the rides are built from (22 December 2026): rounded boxes, soft glows for lamps and beacons, lettering, the sky that shines back in
// paint, chrome and glass, and a saddle with a blanket for the animals. Forward is −z and the ground is y = 0, as for all the rides.

// A box with rounded corners and edges: a box whose outermost strips are bent round balls of radius r in the corners.
export function roundBox(T,w,h,d,r=.08,seg=2){
 r=Math.min(r,w/2-.001,h/2-.001,d/2-.001);const n=2*seg+1,g=new T.BoxGeometry(1,1,1,n,n,n),p=g.attributes.position,m=g.attributes.normal,half=[w/2-r,h/2-r,d/2-r],v=new T.Vector3();
 for(let i=0;i<p.count;i++){const at=[],dir=[];for(let k=0;k<3;k++){const t=p.getComponent(i,k)*n,e=Math.max(0,(Math.abs(t)-.5)/seg),s=t<0?-1:1;at.push(s*half[k]);dir.push(s*Math.tan(e*Math.PI/4));}
  v.set(...dir).normalize();p.setXYZ(i,at[0]+v.x*r,at[1]+v.y*r,at[2]+v.z*r);m.setXYZ(i,v.x,v.y,v.z);}
 g.deleteAttribute('uv');g.clearGroups();return g;
}

// A picture drawn on a canvas, as a texture.
export function drawn(T,w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}

// A round soft glow that always faces the camera: a lamp that is lit. set(strength 0..1).
let glowTex=null;
export function glow(T,colour,size=1){
 glowTex||=drawn(T,64,64,q=>{const g=q.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=g;q.fillRect(0,0,64,64);});
 const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:colour,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:0}));s.scale.setScalar(size);s.visible=false;s.raycast=()=>{};
 s.set=k=>{s.visible=k>.01;s.material.opacity=k;};return s;
}

// The sky round the rides, for the shine in paint, chrome and glass: a bright horizon, blue above, grass below and two big soft windows of
// light. Made once, from the renderer (rideEnv), and then given to every glossy material by polish().
let env=null,room=null,inside=false;const shiny=new Set();
function shineOf(T,renderer,a,b,c0){
 const s=new T.Scene(),g=new T.SphereGeometry(10,24,16),p=g.attributes.position,col=new Float32Array(p.count*3),c=new T.Color(),top=new T.Color(a),hor=new T.Color(b),low=new T.Color(c0);
 for(let i=0;i<p.count;i++){const y=p.getY(i)/10;c.copy(hor);if(y>0)c.lerp(top,Math.min(1,y*1.6));else c.lerp(low,Math.min(1,-y*6));c.toArray(col,i*3);}
 g.setAttribute('color',new T.BufferAttribute(col,3));s.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
 for(const [x,y,z,w,h] of [[-6,6,-3,4,3],[5,7,4,5,2.5],[0,8,-6,6,2]]){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(5,5,5),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m);}
 const maker=new T.PMREMGenerator(renderer),t=maker.fromScene(s,.02).texture;maker.dispose();return t;
}
export function rideEnv(T,renderer){return env||=shineOf(T,renderer,'#4f9be8','#f4fbff','#5d7a4a');}
// In the garage there is a room round the car, not a sky over grass: the paint mirrors light walls and a grey floor.
export function shineRoom(T,renderer,on){
 if(!env||on===inside)return;inside=on;if(on)room||=shineOf(T,renderer,'#d9d5cf','#fffaf2','#8b8886');for(const m of shiny)m.envMap=on?room:env;
}
export function polish(T,root){
 root.traverse(o=>{for(const m of [].concat(o.material||[])){if(!env||!m.isMeshStandardMaterial||m.envMap||m.transparent&&m.opacity<.05)continue;const gloss=1-m.roughness+m.metalness*.5;if(gloss<.38)continue;
  m.envMap=inside?room:env;m.userData.shine=Math.min(.95,.08+gloss*.55);m.envMapIntensity=m.userData.shine;shiny.add(m);m.needsUpdate=true;}});return root;
}
// The shine follows the light of the day (0 night .. 1 day).
let shone=1;
export function shineLevel(k){if(Math.abs(k-shone)<.02)return;shone=k;for(const m of shiny)m.envMapIntensity=m.userData.shine*k;}

// A saddle for an animal: a blanket with a golden hem laid over its back (found by feeling for the skin with rays, so it fits any of them), a
// strap round the belly, a leather seat with a knob to hold on to, and two stirrups. Gives the place to sit, in the animal's own body.
export const BLANKETS={cat:'#5b7fe0',dog:'#d8352d',duck:'#ffd34d',pig:'#7b4cc2',unicorn:'#ec6aa8',trex:'#f07b22'};
export function saddleUp(T,group,name){
 const V=(x,y,z)=>new T.Vector3(x,y,z),ray=new T.Raycaster();group.updateMatrixWorld(true);
 const box=new T.Box3(),solid=[];group.traverseVisible(o=>{if(o.isMesh&&!o.material.transparent&&!o.userData.fuzz){box.expandByObject(o);solid.push(o);}});const fluff=group.userData.fluff||0; // on a furry one it lies on the skin, this much further out, over the locks
 const inv=new T.Matrix4().copy(group.matrixWorld).invert(),toLocal=p=>p.applyMatrix4(inv),lb=box.clone().applyMatrix4(inv),zc=(lb.min.z+lb.max.z)/2+(lb.max.z-lb.min.z)*(name==='trex'?-.1:.06);
 const cast=(from,dir,list)=>{const o=from.clone().applyMatrix4(group.matrixWorld),d=dir.clone().transformDirection(group.matrixWorld);ray.set(o,d);const h=ray.intersectObjects(list,false)[0];return h?{p:toLocal(h.point.clone()),o:h.object}:null;};
 const topHit=cast(V(0,lb.max.y+3,zc),V(0,-1,0),solid.filter(o=>o.geometry.type!=='ConeGeometry'&&o.geometry.type!=='TorusGeometry'));if(!topHit)return null;
 const body=topHit.o.parent,skin=solid.filter(o=>o.parent===body&&o.geometry.type!=='TorusGeometry'&&o.geometry.type!=='ConeGeometry');
 const side=cast(V(4,topHit.p.y-.5,zc),V(-1,0,0),skin),r=side?Math.min(1.1,Math.max(.45,side.p.x)):.6,cy=topHit.p.y-r*.95;
 const root=new T.Group();root.name='sal';root.applyMatrix4(new T.Matrix4().copy(body.matrixWorld).invert().multiply(group.matrixWorld));body.add(root);
 // the skin at an angle a round the body (0: the top) at z, lift metres off it
 const at=(a,z,lift)=>{const d=V(Math.sin(a),Math.cos(a),0),h=cast(V(0,cy,z).addScaledVector(d,4),d.clone().negate(),skin),p=h?h.p:V(0,cy,z).addScaledVector(d,r);return p.addScaledVector(d,lift+fluff);};
 const sheet=(a0,a1,na,z0,z1,nz,lift,colour)=>{const pos=[],col=[],idx=[],c=new T.Color();for(let i=0;i<=na;i++)for(let j=0;j<=nz;j++){const p=at(a0+(a1-a0)*i/na,z0+(z1-z0)*j/nz,lift);pos.push(p.x,p.y,p.z);c.set(colour(i/na,j/nz));col.push(c.r,c.g,c.b);}
  for(let i=0;i<na;i++)for(let j=0;j<nz;j++){const p=i*(nz+1)+j;idx.push(p,p+1,p+nz+1,p+1,p+nz+2,p+nz+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide}));m.castShadow=m.receiveShadow=true;root.add(m);return m;};
 const L=.62,A=1.22,hem='#ffd34d',main=BLANKETS[name]||'#5b7fe0';
 sheet(-A,A,22,zc-L,zc+L,12,.035,(u,v)=>u<.07||u>.93||v<.1||v>.9?hem:(Math.round(u*22)+Math.round(v*12))%6===0?'#ffffff':main);
 sheet(A-.1,Math.PI*2-A+.1,18,zc-.07,zc+.07,1,.02,()=>'#6b3a1e');
 const leather=new T.MeshStandardMaterial({color:'#9a5529',roughness:.42}),dark=new T.MeshStandardMaterial({color:'#6b3a1e',roughness:.5}),brass=new T.MeshStandardMaterial({color:'#f0c040',roughness:.25,metalness:.8}),ball=new T.SphereGeometry(1,16,12);
 const part=(g,m,x,y,z,sx=1,sy=1,sz=1)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;root.add(o);return o;},ty=topHit.p.y;
 part(ball,leather,0,ty+.07,zc,.36,.11,.44);part(ball,leather,0,ty+.17,zc+.38,.31,.16,.09);part(new T.CylinderGeometry(.045,.06,.24,10),dark,0,ty+.2,zc-.38);part(ball,brass,0,ty+.34,zc-.38,.085,.07,.085);
 for(const s of [-1,1]){const p=at(s*(A-.12),zc-.1,.05),q=part(new T.CylinderGeometry(.018,.018,.34,6),dark,p.x,p.y-.1,p.z);q.castShadow=false;const t=part(new T.TorusGeometry(.1,.022,6,16),brass,p.x+s*.02,p.y-.36,p.z);t.rotation.y=Math.PI/2;}
 const seat=new T.Group();seat.position.set(0,ty+.08,zc);root.add(seat);return seat;
}
