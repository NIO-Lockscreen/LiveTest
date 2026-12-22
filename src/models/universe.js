import { createRainbowTrail } from './rainbow-trail.js';
// The universe behind the car (22 December 2026, a reward for flying with SUPER three times): a piece of the Milky Way lies over the road where it has
// driven, dark blue and violet with stars twinkling in it, stars and small planets float up out of it, and three planets with happy faces
// circle round the car. Two draw calls: the band (the rainbow trail's, with a paint of its own) and all the stars and planets, each a flat square facing the
// camera with its ball, stripes, ring and face drawn in the shader.
export function createUniverse({T,scene,max=72,rate=16}){
 const NOISE=`float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}`;
 const milk=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:{value:0},light:{value:1}},
  vertexShader:`attribute vec4 color;attribute float side;varying float vA,vS;varying vec2 vP;void main(){vA=color.a;vS=side;vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float time,light;varying float vA,vS;varying vec2 vP;${NOISE}
   void main(){vec2 p=vP*.55;float n=noise(p+time*.12)*.6+noise(p*2.3-time*.09)*.3+noise(p*5.1)*.1,m=noise(p*1.3+9.-time*.07),e=abs(vS);
    vec3 c=mix(vec3(.018,.012,.1),vec3(.2,.035,.5),smoothstep(.25,.7,n));c=mix(c,vec3(.85,.08,.5),smoothstep(.5,.85,m)*.75);c=mix(c,vec3(.04,.5,.95),smoothstep(.55,.85,n)*smoothstep(.6,.2,m)*.8);
    c+=vec3(.75,.55,1.)*pow(max(0.,1.-e*1.25),3.)*(.25+.5*n); // the bright middle of the Milky Way
    // Stars: at most one in each little square, each with its own size and its own time to twinkle.
    for(float k=0.;k<2.;k++){vec2 g=vP*(1.9+k*2.3),i=floor(g),q=vec2(hash(i+k*7.),hash(i+3.7+k))*.7+.15;float h=hash(i+11.3),d=length(fract(g)-q),t=.55+.45*sin(time*(2.+h*4.)+h*40.);c+=step(.5,h)*smoothstep(.05+.13*h,.0,d)*t*vec3(1.6,1.5,1.3);}
    float a=vA*1.15*smoothstep(1.,.62,e+(n-.5)*.35);if(a<.01)discard;gl_FragColor=vec4(c*light,min(1.,a));
    #include <colorspace_fragment>
   }`});
 const band=createRainbowTrail({T,scene,name:'Melkevei',material:milk,colours:Array(4).fill('#ffffff'),width:2.7,life:3.4,length:60,hover:.26});
 const quad=new T.InstancedBufferGeometry();quad.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));quad.setIndex([0,1,2,0,2,3]);quad.instanceCount=0;
 const attr=(n,k)=>{const a=new T.InstancedBufferAttribute(new Float32Array(max*k),k).setUsage(T.DynamicDrawUsage);quad.setAttribute(n,a);return a;},place=attr('place',4),kind=attr('kind',4),tone=attr('tone',3),deep=attr('deep',3);
 // place: where and how big. kind: 0 a star, 1 a planet, 2 one with a ring, 3 a moon; its own number; how much of it shows; whether it has a face.
 const sky=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0},light:{value:1}},
  vertexShader:`attribute vec4 place,kind;attribute vec3 tone,deep;varying vec2 vU;varying vec4 vK;varying vec3 vC,vD;
   void main(){vU=position.xy*1.75;vK=kind;vC=tone;vD=deep;vec4 p=modelViewMatrix*vec4(place.xyz,1.);vK.z*=smoothstep(.7,2.4,-p.z);p.xy+=vU*place.w;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`uniform float time,light;varying vec2 vU;varying vec4 vK;varying vec3 vC,vD;${NOISE}
   void main(){float r=length(vU),a=0.,s=vK.y;vec3 c=vC;
    if(vK.x<.5){ // a star with four long points, and a glow round it
     float w=time*(1.+s)+s*30.;vec2 u=abs(mat2(cos(.3*sin(w)),sin(.3*sin(w)),-sin(.3*sin(w)),cos(.3*sin(w)))*vU);float q=pow(u.x,.55)+pow(u.y,.55),t=.75+.25*sin(w*4.);
     float core=smoothstep(1.12,.72,q),halo=max(0.,1.-r/1.7);a=max(core,halo*halo*.5)*t;c=mix(vC,vec3(1.),smoothstep(1.05,.5,q));
    }else{
     float R=vK.x>1.5&&vK.x<2.5?.72:1.;vec2 u=vU/R;float d=length(u);
     if(d<1.03){
      vec3 n=vec3(u,sqrt(max(0.,1.-d*d)));float y=n.y*.94+n.x*.34,spin=time*.35+s*9.;
      float lon=atan(n.x,n.z)+spin,b=vK.x>2.5?0.:.5+.5*sin(y*9.+s*17.+1.1*noise(vec2(lon*2.,y*4.)));
      c=mix(vC,vD,smoothstep(.35,.7,b));if(vK.x>2.5){float k=0.;for(float i=0.;i<4.;i++){vec2 q=vec2(hash(vec2(i,s)),hash(vec2(s,i+3.)))*1.4-.7;k=max(k,smoothstep(.27,.2,length(u-q)));}c=mix(vC,vD,k*.8);}
      float lit=clamp(dot(n,normalize(vec3(-.5,.65,.6)))*.75+.45,.28,1.12);
      if(vK.w>.5){ // the face: two eyes that blink now and then, a smile and rosy cheeks
       float bl=step(.04,fract(time*.27+s)),ex=abs(u.x);vec2 e=vec2(ex-.3,(u.y-.1)*mix(6.,1.,bl));float eye=smoothstep(.135,.105,length(e*vec2(1.25,.9))),gl=smoothstep(.05,.03,length(vec2(ex-.27,u.y-.16)))*bl;
       float sm=smoothstep(.055,.03,abs(length(u-vec2(0.,-.1))-.2))*step(u.y,-.16),ck=smoothstep(.15,.05,length(vec2(ex-.55,u.y+.12)));
       c=mix(c,vec3(1.,.16,.3),ck*.6);c=mix(c,vec3(.03,.015,.08),max(eye,sm));c=mix(c,vec3(1.),gl);lit=mix(lit,1.,.45);
      }
      c*=lit;c+=vC*pow(1.-n.z,3.)*.7;a=smoothstep(1.03,.97,d);
     }else{float g=max(0.,1.-(d-1.)/.6);a=g*g*.38;c=vC;} // the air round it shines a little
     if(vK.x>1.5&&vK.x<2.5){ // the ring: in front of the planet below, behind it above
      vec2 q=vec2(u.x*.94+u.y*.34,-u.x*.34+u.y*.94);q.y*=3.3;float l=length(q),g=smoothstep(1.32,1.4,l)*smoothstep(2.3,2.2,l)*(.75+.25*sin(l*26.));if(q.y>0.&&d<1.)g=0.;c=mix(c,mix(vD,vec3(1.,.93,.75),.6),g);a=max(a,g*.95);
     }
    }
    a*=vK.z;if(a<.01)discard;gl_FragColor=vec4(c*light,min(1.,a));
    #include <colorspace_fragment>
   }`});
 const mesh=new T.Mesh(quad,sky);mesh.name='Planeter';mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.visible=false;mesh.renderOrder=3;scene.add(mesh);
 const pair=(a,b)=>[new T.Color(a),new T.Color(b)],PLANETS=[pair('#ffb14d','#e8703a'),pair('#57c8ff','#2f6fe0'),pair('#ff8fc8','#c94f9e'),pair('#8ee07a','#3f9e6a'),pair('#c9a2ff','#7d52d6'),pair('#ff7a6b','#b83a4e')],STARS=['#ffe27a','#9fd8ff','#ffb3ea','#c9b0ff','#ffffff'].map(c=>pair(c,c)),MOON=pair('#e9e6dc','#a9a59b');
 // The three that circle round the car: how far out, how high, how fast and how big, and where in the circle they start.
 const ROUND=[{k:2,c:PLANETS[0],r:2.55,y:2.35,v:.85,s:.52,a:0},{k:1,c:PLANETS[1],r:2.35,y:1.7,v:.85,s:.4,a:2.1},{k:1,c:PLANETS[2],r:2.45,y:2.05,v:.85,s:.34,a:4.2}];
 const bits=[],pool=[],was={x:0,z:0,set:false};let on=false,carry=0,seed=7,time=0,shown=0,rest=1;
 const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
 function clear(){while(bits.length)pool.push(bits.pop());quad.instanceCount=0;mesh.visible=false;carry=0;was.set=false;shown=0;band.clear();}
 function setOn(value){if(!!value===on)return;on=!!value;clear();band.setOn(on);}
 function put(n,x,y,z,s,k,id,a,face,c){place.setXYZW(n,x,y,z,s);kind.setXYZW(n,k,id,a,face);tone.setXYZ(n,c[0].r,c[0].g,c[0].b);deep.setXYZ(n,c[1].r,c[1].g,c[1].b);}
 function update(dt,pos,facing,light=1,lift=0,top=1.5){ // top: how high the ride is
  if(!on)return;time+=dt;milk.uniforms.time.value=sky.uniforms.time.value=time;milk.uniforms.light.value=light;sky.uniforms.light.value=light;
  band.update(dt,pos,facing);band.mesh.position.y=lift*.8;
  const h=Math.hypot(facing.x,facing.z)||1,fx=facing.x/h,fz=facing.z/h;let vx=was.set?(pos.x-was.x)/Math.max(dt,.004):0,vz=was.set?(pos.z-was.z)/Math.max(dt,.004):0;const v=Math.hypot(vx,vz);if(v>45)vx=vz=0;was.x=pos.x;was.z=pos.z;was.set=true;
  carry+=dt*(v>1?rate:rate*.3);while(carry>=1){carry--;if(bits.length>=max-ROUND.length)continue;
   const b=pool.pop()||{},side=(rnd()-.5)*2.3,t=rnd();b.k=t<.76?0:t<.88?1:t<.95?2:3;b.c=b.k===0?STARS[Math.floor(rnd()*5)]:b.k===3?MOON:PLANETS[Math.floor(rnd()*6)];b.s=b.k?.13+rnd()*.16:.12+rnd()*.17;b.id=rnd();b.ph=rnd()*6.28;b.age=0;b.life=1.8+rnd()*1.8;
   b.x=pos.x-fx*2.3-fz*side;b.y=.35+lift*.8+rnd()*.7;b.z=pos.z-fz*2.3+fx*side;const f=.35+rnd()*.4;b.vx=vx*f+(rnd()-.5)*1.3;b.vy=.5+rnd()*1;b.vz=vz*f+(rnd()-.5)*1.3;bits.push(b);}
  let n=0;for(let i=0;i<bits.length;i++){const b=bits[i];b.age+=dt;if(b.age>=b.life){pool.push(b);continue;}bits[n]=b;const d=Math.exp(-dt*.9);b.vx*=d;b.vz*=d;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;const f=b.age/b.life,k=Math.min(1,b.age*4);
   put(n++,b.x+Math.sin(b.age*2+b.ph)*.1,b.y,b.z,b.s*(1-Math.pow(1-k,3))*(f>.75?1-(f-.75)*2.4:1),b.k,b.id,f>.7?(1-f)/.3:1,0,b.c);}
  bits.length=n;rest+=((v>1?0:1)-rest)*(1-Math.exp(-dt*2)); // parked: they circle higher up and closer in, clear of Sofia beside the car
  shown=Math.min(1,shown+dt*1.6);const grow=1-Math.pow(1-shown,3);
  for(const o of ROUND){const a=time*o.v+o.a;const R=o.r*(1-.38*rest);put(n++,pos.x+Math.cos(a)*R,o.y+lift+Math.sin(a*2+o.a)*.28+(top-.4)*rest,pos.z+Math.sin(a)*R,o.s*grow,o.k,o.a*.13+.1,1,1,o.c);}
  quad.instanceCount=n;mesh.visible=true;for(const a of [place,kind,tone,deep]){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true;}
 }
 return {setOn,update,clear,mesh,band,bits,isOn:()=>on};
}
