/** GLSL for the enhanced site. */

// simplex noise, Ashima Arts and Ian McEwan (MIT)
const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x/289.)*289.;} vec4 mod289(vec4 x){return x-floor(x/289.)*289.;}
vec4 permute(vec4 x){return mod289((x*34.+1.)*x);}
float snoise(vec3 v){const vec2 C=vec2(1./6.,1./3.);vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-.5;i=mod289(i);
vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
vec4 j=p-49.*floor(p/49.);vec4 x_=floor(j/7.);vec4 y_=floor(j-7.*x_);vec4 x=x_*(2./7.)+(.5/7.-1.);vec4 y=y_*(2./7.)+(.5/7.-1.);
vec4 h=1.-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));
vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
vec3 g0=vec3(a0.xy,h.x);vec3 g1=vec3(a0.zw,h.y);vec3 g2=vec3(a1.xy,h.z);vec3 g3=vec3(a1.zw,h.w);
vec4 n=1.79284291400159-.85373472095314*vec4(dot(g0,g0),dot(g1,g1),dot(g2,g2),dot(g3,g3));g0*=n.x;g1*=n.y;g2*=n.z;g3*=n.w;
vec4 m=max(.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m*=m;
return 105.*dot(m*m,vec4(dot(g0,x0),dot(g1,x1),dot(g2,x2),dot(g3,x3)));}`;

export const QUAD = /* glsl */ `out vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

/** One step of the dust: each grain is pulled to its place in the shape, and pushed by the pointer. */
export const DUST_STEP = /* glsl */ `
precision highp float;
in vec2 vUv;
layout(location=0) out vec4 oPos;
layout(location=1) out vec4 oVel;
uniform sampler2D tPos,tVel,tA,tB,tLaneA,tLaneB;
uniform float uFlow;
uniform vec3 offA,offB,uRay,uEye;
uniform vec2 uScale,uSpin;
uniform float uT,uTime,uDt,uHold,uPush,uShock,uStart;
uniform vec3 uShockAt;
vec3 hash3(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(443.897,441.423,437.195));q+=dot(q,q.yzx+19.19);return fract((q.xxy+q.yzz)*q.zyx);}
vec3 place(vec4 s,vec3 off,float scale,float a){float c=cos(a),n=sin(a);return off+scale*vec3(c*s.x+n*s.z,s.y,c*s.z-n*s.x);}
// a grain that rides a lane is stored as (lane, start, laps a second, 10 or 20 + stray); see Moving in shapes.ts
vec3 ball(vec3 r){float z=r.x*2.-1.,a=r.y*6.2832;return vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z)*r.z*.5;}
vec4 ride(vec4 s,sampler2D lanes,vec3 r,out bool lapped){
  lapped=false;if(s.w<9.)return s;
  bool loop=s.w>=20.;float f=fract(s.y+uFlow*s.z);
  lapped=!loop&&f<s.z*uDt*1.6;
  float u=loop?f+.5/256.:(f*255.+.5)/256.;
  float tone=texelFetch(lanes,ivec2(min(255,int(f*256.)),int(s.x*float(textureSize(lanes,0).y))),0).w;
  return vec4(texture(lanes,vec2(u,s.x)).xyz+ball(r)*fract(s.w),tone);
}
void main(){
  vec4 P=texture(tPos,vUv);
  vec3 vel=texture(tVel,vUv).xyz;
  vec3 r=hash3(vUv*97.);
  bool lapA,lapB;
  vec4 A=ride(texture(tA,vUv),tLaneA,r,lapA),B=ride(texture(tB,vUv),tLaneB,r,lapB);
  // grains leave one after another, so a shape pours into the next
  float m=smoothstep(r.x*.62,r.x*.62+.38,uT);
  vec3 goal=mix(place(A,offA,uScale.x,uSpin.x),place(B,offB,uScale.y,uSpin.y),m);
  float moving=4.*m*(1.-m);
  vec3 pos=P.xyz;
  if(uStart>.5||(m>.99?lapB:m<.01&&lapA)){oPos=vec4(goal,m>.5?B.w:A.w);oVel=vec4(0.);return;}
  // a slow current: sines folded into each other, far cheaper than noise
  vec3 q=goal*.9+uTime*.21;
  vec3 flow=sin(q.yzx*1.3+1.7*sin(q.zxy*.7+r.x))+.5*sin(q.zxy*2.3-uTime*.3+2.*sin(q.yzx*1.1));
  goal+=flow*(.009+moving*.95);
  vec3 f=(goal-pos)*mix(26.,9.,moving);
  // the pointer is a line through the scene: brush past it, or hold to gather
  vec3 w=pos-uEye;vec3 near=uEye+uRay*dot(w,uRay);vec3 d=pos-near;float l=length(d)+1e-4;
  f+=d/l*uPush*22.*exp(-l*l*2.2);
  vec3 orbit=cross(uRay,d/l);
  f+=uHold*(-d/l*min(l*5.,15.)+orbit*17.*exp(-l*.35))*(.5+r.y)-uHold*(goal-pos)*20.;
  float s=length(pos-uShockAt);float shell=exp(-pow((s-uShock*11.)*1.3,2.))*exp(-uShock*2.2);
  f+=(pos-uShockAt)/(s+.2)*shell*130.*(.4+r.z);
  vel=(vel+f*uDt)*exp(-uDt*mix(6.5,3.6,max(moving,uHold)));
  pos+=vel*uDt;
  pos.y=max(pos.y,.02);
  oPos=vec4(pos,m>.5?B.w:A.w);oVel=vec4(vel,0.);
}`;

export const DUST_VERTEX = /* glsl */ `
uniform sampler2D tPos,tVel;uniform float uSize,uFocus,uAlpha,uTime,uMirror;uniform vec3 c1,c2,c3;
out vec3 vColor;out float vAlpha;
void main(){
  vec4 P=texture(tPos,position.xy);vec3 vel=texture(tVel,position.xy).xyz;
  vec4 mv=viewMatrix*vec4(P.xyz,1.);
  float rnd=fract(sin(dot(position.xy,vec2(12.9898,78.233)))*43758.5);
  float tone=P.w;
  vec3 c=tone<=1.?mix(c3*.32,mix(c2,c1,smoothstep(.55,1.,tone)),tone):tone<2.5?vec3(.50,.40,.92):tone<3.5?vec3(.26,.60,.88):tone<4.5?vec3(.90,.62,.22):vec3(.95,.16,.09);
  float bright=tone<=1.?.05+tone*tone*.42:.36;
  vec3 face=normalize(vec3(rnd-.5,fract(rnd*61.7)-.5,fract(rnd*271.3)-.5));
  float turn=uTime*(.35+fract(rnd*17.)*.9)+rnd*40.+dot(cameraPosition,face)*1.6;
  float glint=pow(max(0.,sin(turn)),28.);
  bright*=.75+glint*5.*step(.55,fract(rnd*93.));
  // out-of-focus grains grow and fade, like a lens would draw them
  float blur=min(3.,abs(-mv.z-uFocus)*.3);
  float size=uSize*(.55+rnd*rnd*1.5)*(1.+blur);
  gl_PointSize=clamp(size/-mv.z,1.,22.);
  float small=min(1.,(size/-mv.z));
  vAlpha=uAlpha*uMirror*bright*small*small*smoothstep(.35,1.5,-mv.z)/((1.+blur)*(1.+blur*.8));
  vColor=c*(1.+min(.8,length(vel)*.1));
  gl_Position=projectionMatrix*mv;
}`;
export const DUST_FRAGMENT = /* glsl */ `
in vec3 vColor;in float vAlpha;out vec4 o;
void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.35,d);if(a<.01)discard;o=vec4(vColor*a*vAlpha,1.);}`;

/** Ripples: the wave equation on a small grid. */
export const WAVES = /* glsl */ `
precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D tH;uniform vec2 uPx;uniform vec3 uDrop;uniform vec3 uDrip;
void main(){vec2 s=texture(tH,vUv).xy;
 float n=texture(tH,vUv+vec2(uPx.x,0.)).x+texture(tH,vUv-vec2(uPx.x,0.)).x+texture(tH,vUv+vec2(0.,uPx.y)).x+texture(tH,vUv-vec2(0.,uPx.y)).x;
 float v=(s.y+(n*.25-s.x)*1.85)*.988;float h=s.x+v;
 h+=uDrop.z*exp(-dot(vUv-uDrop.xy,vUv-uDrop.xy)*9000.);h+=uDrip.z*exp(-dot(vUv-uDrip.xy,vUv-uDrip.xy)*16000.);
 vec2 e=smoothstep(vec2(0.),vec2(.06),vUv)*smoothstep(vec2(0.),vec2(.06),1.-vUv);o=vec4(h*e.x*e.y,v*e.x*e.y,0.,1.);}`;

export const WATER_VERTEX = /* glsl */ `
uniform mat4 textureMatrix;out vec4 vProj;out vec3 vWorld;
void main(){vec4 w=modelMatrix*vec4(position,1.);vWorld=w.xyz;vProj=textureMatrix*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*w;}`;
export const WATER_FRAGMENT = /* glsl */ `
uniform sampler2D tDiffuse,tH;uniform vec3 color,uTint;uniform float uTime,uSpan;in vec4 vProj;in vec3 vWorld;out vec4 o;
void main(){
  vec2 u=vWorld.xz/uSpan+.5;float e=1./256.;
  float inside=step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);
  vec2 g=vec2(texture(tH,u+vec2(e,0.)).x-texture(tH,u-vec2(e,0.)).x,texture(tH,u+vec2(0.,e)).x-texture(tH,u-vec2(0.,e)).x)*inside;
  float far=length(vWorld-cameraPosition);
  // a slow swell, flattened with distance so it never shimmers
  vec2 q=vWorld.xz;
  vec2 bend=q+.8*sin(q.yx*.63+uTime*.21);
  vec2 swell=(sin(bend.yx*vec2(1.07,.83)+uTime*vec2(.31,-.23))+.6*sin(bend*vec2(1.9,2.3)-uTime*.27+bend.yx*.7))*.0052*exp(-far*.02);
  vec2 n=g*1.4+swell;
  vec3 view=normalize(cameraPosition-vWorld);
  float fres=.06+.94*pow(1.-max(0.,normalize(vec3(-n.x*2.,1.,-n.y*2.)).y*view.y),3.);
  vec2 p=vProj.xy/vProj.w+n*vec2(.55,.8);
  // the reflection softens and sinks away as it comes towards the camera
  float near=max(0.,vWorld.z)*14./max(14.,cameraPosition.z);float soft=.0015+near*.0016;
  float jit=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5;
  vec3 c=vec3(0.);
  for(int i=-3;i<=3;i++){float k=float(i)+jit;c+=texture(tDiffuse,p+vec2(k*.35,k)*soft).rgb*(.25-.0357*abs(k));}
  c*=exp(-near*.34);
  float slope=min(1.,length(g)*14.);
  c=c*mix(.34,.86,fres)+uTint*slope*slope*pow(max(0.,dot(normalize(vec3(-g.x*9.,1.,-g.y*9.)),normalize(view+vec3(0.,.6,-.4)))),14.)*.5;
  c*=mix(1.,.55,smoothstep(16.,50.,far));
  o=vec4(c,1.);
}`;

/** A dark studio wall with one soft light on it. */
export const WALL_FRAGMENT = /* glsl */ `
in vec3 vDir;out vec4 o;uniform vec3 uTint;uniform float uGlow,uTime;uniform vec2 uAt;
void main(){vec3 d=normalize(vDir);
 vec2 p=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)))-uAt;
 float g=exp(-dot(p*vec2(1.,1.7),p*vec2(1.,1.7))*3.2);
 float haze=.86+.14*sin(d.x*4.1+uTime*.05+2.*sin(d.y*3.3-uTime*.04));
 float low=exp(-abs(d.y)*26.)*exp(-p.x*p.x*1.6);
 o=vec4(uTint*(g*g*.034*haze+g*.006+low*.012)*uGlow+uTint*.0012,1.);}`;
export const WALL_VERTEX = /* glsl */ `out vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`;

/** Lens and film: slight fringing, a curve, a vignette, grain. */
export const FILM = /* glsl */ `
precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D tDiffuse;uniform float uTime,uFade,uDim;uniform vec3 uText;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float lum(vec2 u){float l=dot(texture(tDiffuse,u).rgb,vec3(.3,.59,.11));return l/(1.+l);}
vec3 tap(vec2 u,vec2 k){return min(vec3(texture(tDiffuse,u+k).r,texture(tDiffuse,u).g,texture(tDiffuse,u-k).b),vec3(6.));}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 c=vUv-.5;float r=dot(c,c);vec2 k=c*r*.005;
 // edges are smoothed along their own direction (after Timothy Lottes' FXAA)
 vec2 px=1./vec2(textureSize(tDiffuse,0));
 float nw=lum(vUv+px*vec2(-1.,-1.)),ne=lum(vUv+px*vec2(1.,-1.)),sw=lum(vUv+px*vec2(-1.,1.)),se=lum(vUv+px),mid=lum(vUv);
 float lo=min(mid,min(min(nw,ne),min(sw,se))),hi=max(mid,max(max(nw,ne),max(sw,se)));
 vec2 dir=vec2(sw+se-nw-ne,nw+sw-ne-se);
 dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+max((nw+ne+sw+se)*.03,.008)),-6.,6.)*px*step(.06,hi-lo);
 vec3 x=.5*(tap(vUv-dir*.1667,k)+tap(vUv+dir*.1667,k));
 // darker where there is text: above x, and between z and y
 x*=1.-.85*max(smoothstep(uText.x-.05,uText.x+.07,vUv.y),smoothstep(uText.y+.09,uText.y-.04,vUv.y)*smoothstep(uText.z-.05,uText.z+.07,vUv.y));
 x=aces(x*1.05*(1.-uDim))*(1.-r*.62);x=pow(x,vec3(1./2.2));
 x+=(h(gl_FragCoord.xy+fract(uTime)*641.)-.5)*.028;
 o=vec4(x*uFade,1.);}`;

/** Added to the chrome: written by the pen, glowing where the metal is still hot, and eaten away as it turns to dust. */
export const METAL_VERTEX_HEAD = `attribute float birth;varying float vBirth;varying vec3 vObj;\n`;
export const METAL_FRAGMENT_HEAD = /* glsl */ `varying float vBirth;varying vec3 vObj;uniform float uWrite,uGone;${NOISE}\n`;
export const METAL_CUT = /* glsl */ `
float age=uWrite-vBirth;if(age<0.)discard;
float eaten=snoise(vObj*1.7)*.5+.5+snoise(vObj*7.)*.12-uGone*1.35+.12;if(uGone>.001&&eaten<0.)discard;`;
export const METAL_GLOW = /* glsl */ `
float heat=exp(-age*34.)*step(uWrite,1.35);float edge=uGone>.001?exp(-eaten*26.)*.9:0.;
totalEmissiveRadiance+=mix(vec3(1.,.22,.03),vec3(1.,.82,.5),heat)*heat*5.+diffuseColor.rgb*edge*2.;`;
