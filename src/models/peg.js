// The PEG backpack and tube, taken from Sofiatur's meal.js (23 November 2026): Sofia eats with a spoon or through her PEG tube, both just as ordinary.
const ease=k=>k*k*(3-2*k),mix=(a,b,k)=>a+(b-a)*k,turn=(from,to,k)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*k;

import {createStarWall} from './star-wall.js';
import {createDish,createBite,createPhone,createCart,dishById,FOOD_CART,FLOOR_FOOD,pickFood} from './food.js';
import {createVacuum} from './vacuum.js';
// Small builders shared with Ludvig's things at the table (friends.js, 25 November 2026): materials, meshes on a parent, rods between two points, an arm aimed at a point.
export function meshKit(T){
 const std=(color,roughness=.8)=>new T.MeshStandardMaterial({color,roughness}),flat=color=>new T.MeshBasicMaterial({color});
 function add(g,m,x,y,z,parent){const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;}
 const box=(w,h,d,m,x,y,z,p)=>add(new T.BoxGeometry(w,h,d),m,x,y,z,p),cyl=(rt,rb,h,m,x,y,z,p,seg=24)=>add(new T.CylinderGeometry(rt,rb,h,seg),m,x,y,z,p),ball=(r,m,x,y,z,p)=>add(new T.SphereGeometry(r,16,10),m,x,y,z,p);
 const Y=new T.Vector3(0,1,0),va=new T.Vector3(),vb=new T.Vector3();
 function rod(a,b,r,m,p){va.set(...a);vb.set(...b);const len=va.distanceTo(vb)||1e-4,o=cyl(r,r,len,m,0,0,0,p,8);o.position.copy(va).add(vb).multiplyScalar(.5);o.quaternion.setFromUnitVectors(Y,vb.sub(va).normalize());return o;}
 function place(o,a,b){va.set(...a);vb.set(...b);const len=va.distanceTo(vb)||1e-4;o.position.copy(va).add(vb).multiplyScalar(.5);o.quaternion.setFromUnitVectors(Y,vb.sub(va).normalize());o.scale.set(1,len,1);}
 return {std,flat,add,box,cyl,ball,rod,place};}
// An arm (a shoulder group, the arm hanging along −y) pointed along dx, dy, dz in the body's own coordinates.
export function aimArm(arm,dx,dy,dz){const l=Math.hypot(dx,dy,dz)||1;arm.rotation.set(Math.atan2(-dz/l,-dy/l),0,Math.asin(Math.max(-1,Math.min(1,dx/l))));}
// The PEG backpack, built in the space game's sizes and scaled to a child: bottom in the middle at the origin, the front towards +z. Sofia's is made after
// the photo of hers; Ludvig's (friends.js) is the same backpack in his own colours. light: the pump's lamp (its colour is set while it runs); handle: the carrying strap.
export const PEG_COLOURS={front:'#d62f35',pocket:'#c9262d',sides:'#3b7fd8',sidePocket:'#2a4f8f',loops:'#f4d22a',cord:'#2b7fe6'};
export function createPegBag(T,col=PEG_COLOURS){const {std,flat,box,ball,rod}=meshKit(T);
 const bag=new T.Group(),bagParts=new T.Group();bag.add(bagParts);bagParts.scale.setScalar(.62);
 {const P=bagParts,blue=std(col.sides),red=std(col.front),black=std('#1c1c22'),yellow=std(col.loops),cord=std(col.cord);
  const bx=(hx,hy,hz,m,x,y,z)=>box(hx*2,hy*2,hz*2,m,x,y,z,P),bl=(sx,sy,sz,m,x,y,z)=>{const o=ball(1,m,x,y,z,P);o.scale.set(sx,sy,sz);return o;};
  bx(.17,.21,.1,blue,0,.29,0);bl(.17,.1,.1,blue,0,.5,0);bl(.17,.08,.1,blue,0,.08,0);bx(.014,.1,.075,black,.175,.18,.01);bx(.012,.11,.06,std(col.sidePocket),-.175,.2,.01);
  bx(.115,.21,.03,red,0,.31,.085);bl(.115,.07,.04,red,0,.52,.075);for(const x of [-1,1])bx(.01,.21,.012,black,x*.12,.31,.1);bx(.08,.012,.012,black,0,.585,.095);
  bx(.088,.066,.026,std(col.pocket),0,.13,.11);bx(.088,.007,.008,black,0,.197,.132);bx(.012,.03,.006,red,.064,.168,.14);
  const loops=[.46,.35,.24].flatMap(y=>[[-.075,y,.118],[.075,y,.118]]);for(const p of loops)bx(.024,.013,.013,yellow,...p);
  for(let r=0;r<2;r++){const a=loops[r*2],b=loops[r*2+1],c=loops[r*2+2],e=loops[r*2+3];rod([a[0],a[1],.124],[e[0],e[1],.124],.007,cord,P);rod([b[0],b[1],.124],[c[0],c[1],.124],.007,cord,P);}
  rod([-.075,.46,.124],[.075,.46,.124],.007,cord,P);rod([-.075,.24,.124],[-.13,.16,.12],.007,cord,P);bx(.018,.025,.015,black,-.135,.14,.12);}
 const light=flat('#3a3a40');ball(.022*.62,light,.06*.62,.6*.62,.06*.62,bag);
 const handle=new T.Group();bag.add(handle);{const black=std('#1c1c22');for(const [a,b] of [[[-.1,.56,0],[-.05,.72,0]],[[-.05,.72,0],[.05,.72,0]],[[.05,.72,0],[.1,.56,0]]])rod(a.map(v=>v*.62),b.map(v=>v*.62),.011,black,handle);}
 return {bag,light,handle};}
// The lamp on the pump: amber while it waits to be started, green while it runs and when it is done, dark otherwise.
export const pumpLight=(step,time)=>step==='ready'?(Math.sin(time*6)>0?'#ffb43d':'#7a5a20'):step==='pump'?(Math.sin(time*5)>-.3?'#5be37a':'#2a7a3a'):step==='beep'?'#5be37a':'#3a3a40';
// The tube from the backpack's side round to the button on the tummy (curve, in the body's coordinates), with drops of food running down it while the pump runs.
// dress(grow, flow, time): grow 0..1 is how far it has reached (the button clicks on at 1); flow: the drops run.
export function createPegTube(T,parent,curve,reduced=()=>false){const {std,flat,cyl,ball,place}=meshKit(T);
 const mat=std('#c8b4f0',.5),SEG=14,segs=[],group=new T.Group();parent.add(group);for(let i=0;i<SEG;i++)segs.push(cyl(.009,.009,1,mat,0,0,0,group,8));
 const end=curve.getPoint(1),plug=cyl(.018,.018,.01,std('#9a7fd8'),end.x,end.y,end.z,group,12);plug.rotation.x=Math.PI/2;
 const drops=Array.from({length:7},()=>ball(.012,flat('#fff3d2'),0,0,0,group));
 function dress(grow,flow,time){group.visible=grow>0;if(!(grow>0))return;for(let i=0;i<SEG;i++){const u0=i/SEG,u1=(i+1)/SEG,show=u0<grow;segs[i].visible=show;if(show)place(segs[i],curve.getPoint(u0).toArray(),curve.getPoint(Math.min(u1,grow)).toArray());}
  plug.visible=grow>=1;drops.forEach((d,i)=>{d.visible=flow;if(flow)d.position.copy(curve.getPoint(((reduced()?0:time*.42)+i/7)%1));});}
 return {group,dress,plug,drops};}
