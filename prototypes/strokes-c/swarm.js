// A fixed set of brush strokes that can hold several pictures ("states") and morph between any two of them.
// One stroke in one state = 8 floats: x, y, z, angle, curve, half length, half width, packed rgb.
import{context,program,fit}from'./gl.js?5';
export const rnd=(a=1,b=0)=>b+Math.random()*(a-b),hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const pack=c=>{const[r,g,b]=c.map(v=>Math.round(Math.min(1,Math.max(0,v))*255));return r+g*256+b*65536};
export const layersFor=n=>[Math.round(n*.1),Math.round(n*.28),n-Math.round(n*.1)-Math.round(n*.28)];
const blur=(src,w,h,r)=>{let a=src;for(let pass=0;pass<2;pass++){const o=new Float32Array(w*h);for(let y=0;y<h;y++){let s=0;for(let x=-r;x<=r;x++)s+=a[y*w+Math.min(w-1,Math.max(0,x))];for(let x=0;x<w;x++){o[y*w+x]=s/(2*r+1);s+=a[y*w+Math.min(w-1,x+r+1)]-a[y*w+Math.max(0,x-r)]}}const p=new Float32Array(w*h);for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=o[Math.min(h-1,Math.max(0,y))*w+x];for(let y=0;y<h;y++){p[y*w+x]=s/(2*r+1);s+=o[Math.min(h-1,y+r+1)*w+x]-o[Math.max(0,y-r)*w+x]}}a=p}return a};
// Direction of the brush (along edges, smoothed) and how much is going on at each pixel. Angles are in y-up space.
function flow(lum,w,h,r){const xx=new Float32Array(w*h),xy=new Float32Array(w*h),yy=new Float32Array(w*h);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,gx=lum[i+1]-lum[i-1],gy=lum[i-w]-lum[i+w];xx[i]=gx*gx;xy[i]=gx*gy;yy[i]=gy*gy}const a=blur(xx,w,h,r),b=blur(xy,w,h,r),c=blur(yy,w,h,r),ang=new Float32Array(w*h),mag=new Float32Array(w*h);for(let i=0;i<w*h;i++){ang[i]=.5*Math.atan2(2*b[i],a[i]-c[i])+Math.PI/2;mag[i]=Math.sqrt(a[i]+c[i])}return{ang,mag}}
export function analyse(img,w=480){const h=Math.round(w*img.height/img.width),lv=[.6,2.2,7].map(b=>{const c=new OffscreenCanvas(w,h).getContext('2d');c.filter=`blur(${b}px)`;c.drawImage(img,-4,-4,w+8,h+8);return c.getImageData(0,0,w,h).data}),lum=new Float32Array(w*h);for(let i=0;i<w*h;i++)lum[i]=(lv[1][i*4]*.3+lv[1][i*4+1]*.59+lv[1][i*4+2]*.11)/255;return{w,h,lv,...flow(lum,w,h,3)}}
const wrap=d=>{while(d>Math.PI/2)d-=Math.PI;while(d<-Math.PI/2)d+=Math.PI;return d};
export const cover=(img,rect,fx=.5,fy=.5)=>{const R=rect.w/rect.h,I=img.w/img.h;return I>R?{u0:(1-R/I)*fx,uw:R/I,v0:0,vh:1}:{u0:0,uw:1,v0:(1-I/R)*fy,vh:I/R}};
// Paint a picture into rect (world units, y up, centre x/y). depth(u,v) may push strokes away along the view ray.
export function paint(img,{n,rect,crop=cover(img,rect),depth=null,eye=2.2,back=null,lift=1.06,ragged=.03}){const out=new Float32Array(n*8),L=layersFor(n),S=Math.min(rect.h,rect.w*.8);let i=0;
L.forEach((m,l)=>{const gx=Math.round(Math.sqrt(m*rect.w/rect.h)),gy=Math.ceil(m/gx),order=[...Array(m).keys()];for(let k=m-1;k>0;k--){const j=Math.random()*(k+1)|0;[order[k],order[j]]=[order[j],order[k]]}
for(const k of order){let a,b,px,tries=0;do{a=l<2?((k%gx)+Math.random())/gx:Math.random();b=l<2?(Math.floor(k/gx)+Math.random())/gy:Math.random();const u=crop.u0+crop.uw*Math.min(.999,a),v=crop.v0+crop.vh*Math.min(.999,b);px=Math.floor(v*img.h)*img.w+Math.floor(u*img.w)}while(l===2&&tries++<9&&Math.random()>.06+img.mag[px]*11);
const u=crop.u0+crop.uw*a,v=crop.v0+crop.vh*b,m1=Math.min(1,img.mag[px]*9);let an=img.mag[px]>.004?img.ang[px]:.35*Math.sin(u*9+v*6)+.2*Math.sin(v*17);an+=rnd(.16,-.16);
let len=S*[.062,.03,.0165][l]*rnd(1.3,.7)*(l<2?1.15-.45*m1:1),wid=S*[.0215,.0084,.0037][l]*rnd(1.25,.75)*(l<2?1.1-.4*m1:1);
const at=(x,y)=>{const X=Math.min(img.w-1,Math.max(0,Math.round(x))),Y=Math.min(img.h-1,Math.max(0,Math.round(y)));return img.ang[Y*img.w+X]},sp=len/rect.w*crop.uw*img.w,cx=u*img.w,cy=v*img.h,curve=l<2&&m1>.1?Math.max(-.75,Math.min(.75,wrap(at(cx+Math.cos(an)*sp,cy-Math.sin(an)*sp)-at(cx-Math.cos(an)*sp,cy+Math.sin(an)*sp))*.8)):rnd(.18,-.18);
let x=rect.x+(a-.5)*rect.w,y=rect.y+(.5-b)*rect.h;if(ragged){const edge=Math.min(a,1-a,b,1-b);if(edge<.05){x+=rnd(1,-1)*ragged*rect.h;y+=rnd(1,-1)*ragged*rect.h*.6}}
let z=l*.005+Math.random()*.0045,q=px;if(depth){const d=depth(u,v,l);if(!l&&back)q=back(px);z+=d;const s=(eye-z)/eye;x*=s;y*=s;len*=s;wid*=s}
const lvl=img.lv[2-l],j=rnd(.035,-.035),g=c=>{const p=lvl[q*4+c]/255;return Math.pow(p,.86)*lift+j};let col=[g(0),g(1),g(2)];const mean=(col[0]+col[1]+col[2])/3;col=col.map(c=>mean+(c-mean)*1.14);
out.set([x,y,z,an,curve,len,wid,pack(col)],i);i+=8}});return out}
// Write words in paint over a painted field.
export function write(lines,{n,rect,field,ink,font='"Instrument Serif"',leading=.84,fill=.93,align='left'}){const out=new Float32Array(n*8),L=layersFor(n),W=900,H=Math.round(W*rect.h/rect.w),c=new OffscreenCanvas(W,H).getContext('2d',{willReadFrequently:true});c.font=`400 100px ${font}`;const wide=Math.max(...lines.map(s=>c.measureText(s).width)),fs=Math.min(W*fill/wide*100,H*fill/(lines.length*leading+.12));c.font=`400 ${fs}px ${font}`;c.textBaseline='alphabetic';c.fillStyle='#fff';const top=(H-fs*leading*lines.length)/2+fs*.72;lines.forEach((s,k)=>{const w=c.measureText(s).width;c.fillText(s,align==='center'?(W-w)/2:W*(1-fill)/2,top+k*fs*leading)});
const d=c.getImageData(0,0,W,H).data,mask=new Float32Array(W*H),dist=new Float32Array(W*H),inside=[];for(let i=0;i<W*H;i++){mask[i]=d[i*4+3]/255;dist[i]=mask[i]>.5?999:0}
for(let y=1;y<H;y++)for(let x=1;x<W-1;x++){const i=y*W+x;dist[i]=Math.min(dist[i],dist[i-1]+1,dist[i-W]+1,dist[i-W-1]+1.41,dist[i-W+1]+1.41)}for(let y=H-2;y>=0;y--)for(let x=W-2;x>0;x--){const i=y*W+x;dist[i]=Math.min(dist[i],dist[i+1]+1,dist[i+W]+1,dist[i+W+1]+1.41,dist[i+W-1]+1.41);if(dist[i]>.4)inside.push(i)}
const f=flow(blur(mask,W,H,2),W,H,Math.max(3,Math.round(fs*.03))),px=rect.w/W,pick=a=>a[Math.random()*a.length|0],mixc=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);let i=0;
L.forEach((m,l)=>{for(let k=0;k<m;k++){const letter=inside.length&&(l===2?Math.random()<.8:l===1?Math.random()<.5:false);let x,y,z,an,cu,len,wid,col;
if(letter){const p=inside[Math.random()*inside.length|0],X=p%W,Y=p/W|0,dd=dist[p];x=rect.x+(X/W-.5)*rect.w;y=rect.y+(.5-Y/H)*rect.h;an=f.ang[p]+rnd(.07,-.07);wid=Math.min(l===1?fs*.034:fs*.016,dd*.9+.5)*px*rnd(1.05,.75);len=Math.min(l===1?fs*.15:fs*.085,fs*.02+dd*(l===1?5:6))*px*rnd(1.2,.7);let lo=0,hi=0;const ca=Math.cos(an),sa=Math.sin(an),maxp=len/px;const ok=r=>{const A=Math.round(X+ca*r),B=Math.round(Y-sa*r);return A>0&&A<W&&B>0&&B<H&&dist[B*W+A]>.4};while(hi<maxp&&ok(hi+1.5))hi+=1.5;while(lo>-maxp&&ok(lo-1.5))lo-=1.5;const pad=fs*.011;x+=ca*(hi+lo)/2*px;y+=sa*(hi+lo)/2*px;len=((hi-lo)/2+pad)*px;wid=Math.min(wid,len*.6);cu=rnd(.12,-.12);const t=((Y-top+fs*.72)%(fs*leading))/(fs*leading);col=mixc(mixc(ink[0],ink[1],Math.max(0,Math.min(1,t*1.1+rnd(.25,-.25)))),ink[2],Math.random()<.16+.22*t?rnd(.75,.2):0);z=.012+l*.005+Math.random()*.004}
else{const a=Math.random(),b=Math.random(),e=Math.min(a,1-a,b,1-b)<.06;x=rect.x+(a-.5)*rect.w+(e?rnd(.05,-.05):0);y=rect.y+(.5-b)*rect.h+(e?rnd(.03,-.03):0);an=.28*Math.sin(a*5+b*3)+.16*Math.sin(b*13)+rnd(.14,-.14);cu=rnd(.3,-.3);len=[.1,.05,.02][l]*rnd(1.35,.6)*Math.min(1,rect.w);wid=[.021,.0075,.0022][l]*rnd(1.25,.7)*Math.min(1,rect.w);col=pick(field).map(v=>v+rnd(.03,-.03));z=l*.004+Math.random()*.0035}
out.set([x,y,z,an,cu,len,wid,pack(col)],i);i+=8}});return out}
const VS=`layout(location=0)in vec2 q;layout(location=1)in float grow;uniform highp sampler2D data;uniform int sa,sb,rows,total;uniform float prog,time,asp,intro,force,flight,holeAmt[2];uniform mat4 vp;uniform vec2 ptr;uniform vec4 hole[2];out vec2 vq;out vec3 col,wp,side,nrm;out float seed,dep;
uniform vec4 shipUv;
uniform float wavePhase, waveStrength;
vec4 F(int id,int s,int k){return texelFetch(data,ivec2((id%1024)*2+k,id/1024+s*rows),0);}
vec3 rgb(float p){return vec3(mod(p,256.),mod(floor(p/256.),256.),floor(p/65536.))/255.;}
void main(){int id=gl_InstanceID;uint h=uint(id)*2654435761u;h^=h>>15;h*=2246822519u;h^=h>>13;float s=float(h&0xffffu)/65535.,s2=float(h>>16)/65535.;
vec4 a0=F(id,sa,0),a1=F(id,sa,1),b0=F(id,sb,0),b1=F(id,sb,1);float k=clamp(prog*1.9-.9*(clamp(a0.x/asp+.5,0.,1.)*.5+s*.5),0.,1.),e=smoothstep(.12,.88,k),fly=sin(k*3.14159)*flight;
vec3 p=mix(a0.xyz,b0.xyz,e);vec2 dbl=mix(vec2(cos(2.*a0.w),sin(2.*a0.w)),vec2(cos(2.*b0.w),sin(2.*b0.w)),e)+1e-4;float a=atan(dbl.y,dbl.x)*.5;vec3 sz=mix(a1.xyz,b1.xyz,e);col=mix(rgb(a1.w),rgb(b1.w),e);
if (waveStrength > .001) {
  vec2 uv = b0.xy * shipUv.xy + shipUv.zw;
  // The water starts lower beneath the hull in the original ship image.
  float hull = smoothstep(.46, .55, uv.x) * (1. - smoothstep(.75, .82, uv.x));
  float waterline = .685 + .065 * hull;
  float water = smoothstep(waterline, waterline + .105, uv.y);
  if (water > 0.) {
    float swell = dot(uv, vec2(24., -10.)) - wavePhase;
    float ripple = dot(uv, vec2(43., 16.)) - wavePhase * 1.4;
    float lift = water * waveStrength * e;
    p.xy += lift * vec2(.012 * cos(swell) + .006 * cos(ripple),
                        .018 * sin(swell) + .006 * sin(ripple));
    a += lift * (.13 * cos(swell) + .06 * cos(ripple));
  }
}
float w=s*6.283+time*.35;p.xy+=fly*vec2(cos(w+p.y*3.),sin(w*1.3+p.x*3.))*(.05+.3*s2);p.z+=fly*(.04+.65*s2*s2);float tu=fly*(s*5.-2.5);
float ik=clamp(intro*2.-(float(id)/float(total)*.55+s*.45),0.,1.);ik=1.-pow(1.-ik,3.);sz.yz*=smoothstep(0.,.35,ik);p+=(1.-ik)*vec3((s-.5)*.9,-.25-.4*s2,.5*s2);
float f=exp(-dot(p.xy-ptr,p.xy-ptr)*42.)*force;p.z+=f*(.02+.1*s2);a+=f*(s-.5)*2.2;tu+=f*.9*(s-.4);
vec2 shift=vec2(0);for(int H=0;H<2;H++)if(holeAmt[H]>.001){vec4 c=vp*vec4(p,1.);vec2 hh=(c.xy/c.w+shift-hole[H].xy)*vec2(asp,1.),d=abs(hh)-hole[H].zw*vec2(asp,1.)+.08;float sd=length(max(d,0.))+min(max(d.x,d.y),0.)-.08;vec2 g=(d.x<0.&&d.y<0.)?(d.x>d.y?vec2(sign(hh.x),0.):vec2(0.,sign(hh.y))):normalize(max(d,0.)+1e-5)*sign(hh);float edge=.03+.1*s*s*s,push=max(0.,edge-sd)*holeAmt[H];shift+=g*push/vec2(asp,1.);float ta=atan(g.x,-g.y),m=clamp(push*7.,0.,1.)*.9;vec2 q2=mix(vec2(cos(2.*a),sin(2.*a)),vec2(cos(2.*ta),sin(2.*ta)),m)+1e-4;a=atan(q2.y,q2.x)*.5;sz.y*=1.-.3*m;p.z+=m*.01*s2;}
sz.yz*=smoothstep(.08,.4,(vp*vec4(p,1.)).w);float gr=clamp(grow,0.,1.),t=-1.+(q.x+1.)*gr;float an=a+sz.x*t;vec2 dm=vec2(cos(a+sz.x*t*.5),sin(a+sz.x*t*.5));vec3 dir=vec3(cos(an),sin(an),0.),sd3=normalize(vec3(-sin(an),cos(an),0.)*cos(tu)+vec3(0,0,1)*sin(tu));vec3 along=normalize(vec3(dm,sin(tu*.8)*.7));
float wd=sz.z*(.82+.18*cos(t*1.5+s*2.));if(gr<.01)wd=0.;p+=along*t*sz.y+sd3*q.y*wd;vq=vec2(t,q.y);seed=s+s2*3.;side=sd3;nrm=cross(normalize(dir+vec3(0,0,along.z)),sd3);wp=p;gl_Position=vp*vec4(p,1.);dep=gl_Position.w;gl_Position.xy+=shift*gl_Position.w;}`;
const FS=`in vec2 vq;in vec3 col,wp,side,nrm;in float seed,dep;uniform vec3 lamp,fogc;uniform float dark,fog,gloss;out vec4 o;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
void main(){vec2 b=vec2(vq.x*1.3+seed*91.,vq.y*4.5+seed*57.);float n=ns(b)*.65+ns(b*vec2(1.5,2.7))*.35,ay=abs(vq.y),ax=abs(vq.x);float dn=ns(b+vec2(0,.45))-ns(b-vec2(0,.45));
float al=smoothstep(1.,.84,ay+.24*(n-.45))*smoothstep(1.,.82,ax+.5*(n-.42)*smoothstep(.35,1.,ax));float a=(al-.42)/max(fwidth(al),1e-3)+.5;if(a<.06)discard;
float ridge=smoothstep(.45,.75,ay)-smoothstep(.75,1.,ay)*1.7;vec3 N=nrm.z<0.?-nrm:nrm;N=normalize(N-side*(dn*.85+sign(vq.y)*ridge*-.28));vec3 l=normalize(lamp-wp);float df=max(dot(N,l),0.),sp=pow(max(dot(N,normalize(l+vec3(0,0,1))),0.),34.),fall=1./(1.+.9*dot(lamp.xy-wp.xy,lamp.xy-wp.xy));
vec3 warm=mix(vec3(1.,.98,.94),vec3(1.,.84,.64),dark);vec3 c=col*(mix(.62,.42,dark)+warm*df*mix(.36,.12,dark)+warm*df*fall*mix(.2,.62,dark));c*=mix(.74,1.04,smoothstep(1.,.55,ay))*(.93+.14*n);c+=warm*sp*fall*gloss*(.25+n);
c=mix(c,fogc,fog*smoothstep(2.4,4.2,dep));o=vec4(c,clamp(a,0.,1.));}`;
export class Swarm{constructor(canvas,n,{gl,states=1}={}){this.n=n;this.gl=gl||context(canvas,{alpha:false});if(!this.gl)return;gl=this.gl;this.P=program(gl,VS,FS);this.rows=Math.ceil(n/1024);this.states=states;this.t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,2048,this.rows*states);for(const a of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,gl.NEAREST);
this.vao=gl.createVertexArray();gl.bindVertexArray(this.vao);const v=[];for(let i=0;i<=6;i++)v.push(i/3-1,-1,i/3-1,1);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null);gl.vertexAttrib1f(1,1)}
set(s,data){const gl=this.gl,full=new Float32Array(2048*this.rows*4);full.set(data);gl.bindTexture(gl.TEXTURE_2D,this.t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texSubImage2D(gl.TEXTURE_2D,0,0,this.rows*s,2048,this.rows,gl.RGBA,gl.FLOAT,full)}
grow(data){const gl=this.gl;gl.bindVertexArray(this.vao);if(!this.gb){this.gb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.gb);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,1,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(1,1)}else{gl.bindBuffer(gl.ARRAY_BUFFER,this.gb);gl.bufferSubData(gl.ARRAY_BUFFER,0,data)}}
draw(o){const gl=this.gl,u=this.P.u,f=(k,v)=>gl.uniform1f(u(k),v);gl.useProgram(this.P.p);gl.bindVertexArray(this.vao);if(!this.gb)gl.vertexAttrib1f(1,1);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.t);gl.uniform1i(u('data'),0);gl.uniform1i(u('sa'),o.a||0);gl.uniform1i(u('sb'),o.b??o.a??0);gl.uniform1i(u('rows'),this.rows);gl.uniform1i(u('total'),this.n);f('prog',o.prog||0);f('time',o.time||0);f('asp',o.asp);f('intro',o.intro??1);f('force',o.force||0);f('flight',o.flight??1);f('dark',o.dark||0);f('fog',o.fog||0);f('gloss',o.gloss??.16);
f('waveStrength', o.waveStrength ?? 0);
f('wavePhase', o.wavePhase ?? 0);
if (o.shipUv) gl.uniform4fv(u('shipUv'), o.shipUv);
const hs=[...(o.holes||[]),[[0,0,0,0],0],[[0,0,0,0],0]].slice(0,2);gl.uniform4fv(u('hole[0]'),hs.flatMap(h=>h[0]));gl.uniform1fv(u('holeAmt[0]'),hs.map(h=>h[1]));gl.uniform2f(u('ptr'),...(o.ptr||[9,9]));gl.uniform3f(u('lamp'),...o.lamp);gl.uniform3f(u('fogc'),...(o.fogc||[0,0,0]));gl.uniformMatrix4fv(u('vp'),false,o.vp);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,14,this.n)}}
// Lowers resolution, never content, when frames run long.
export function sizer(gl){let d=1.75,slow=0,seen=0,last=0;return()=>{const now=performance.now(),ms=now-last;last=now;if(ms<120&&seen++>40){slow=slow*.95+ms*.05;if(slow>24&&d>1){d=Math.max(1,d-.25);slow=0;seen=0}}return fit(gl,d)}}
export function begin(gl,c){gl.enable(gl.DEPTH_TEST);gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.clearColor(...c,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
export function pointer(){const s={x:.35,y:.2,f:0,tx:.35,ty:.2,tf:0,moved:0};addEventListener('pointermove',e=>{s.tx=e.clientX/innerWidth-.5;s.ty=.5-e.clientY/innerHeight;s.tf=e.pointerType==='mouse'?1:.5;s.moved=performance.now()},{passive:true});document.documentElement.addEventListener('pointerleave',()=>s.tf=0);s.step=dt=>{const k=dt?1-Math.exp(-dt*7):1;s.x+=(s.tx-s.x)*k;s.y+=(s.ty-s.y)*k;s.f+=(s.tf-s.f)*k};return s}
export function rebuild(fn){let t,w=innerWidth,h=innerHeight;addEventListener('resize',()=>{if(innerWidth===w&&Math.abs(innerHeight-h)<140)return;clearTimeout(t);t=setTimeout(()=>{w=innerWidth;h=innerHeight;fn()},180)})}

// Chalk underdrawing: thin strokes where the picture has edges.
export function sketch(img,{n,rect,crop=cover(img,rect),color}){const out=new Float32Array(n*8);for(let i=0;i<n;i++){let a,b,p,k=0;do{a=Math.random();b=Math.random();p=Math.floor((crop.v0+crop.vh*b)*(img.h-1))*img.w+Math.floor((crop.u0+crop.uw*a)*(img.w-1))}while(k++<40&&Math.random()>(img.mag[p]*9)**1.6);const v=rnd(.05,-.05);out.set([rect.x+(a-.5)*rect.w,rect.y+(.5-b)*rect.h,-.004-Math.random()*.003,img.ang[p]+rnd(.1,-.1),rnd(.12,-.12),rnd(.026,.01)*rect.h,rnd(.0011,.0005),pack(color.map(c=>c+v))],i*8)}return out}
// The strokes part around a piece of text: its rectangle in clip space and how strongly to part.
export function holesFor(els,pad=26){return els.map(el=>{const r=el.getBoundingClientRect(),vis=Math.min(1,Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0))/Math.min(r.height,innerHeight*.5));return[[((r.left+r.right)/2/innerWidth)*2-1,1-(r.top+r.bottom)/innerHeight,(r.width+pad*2)/innerWidth,(r.height+pad*2)/innerHeight],Math.min(1,vis*1.6)]}).filter(h=>h[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,2)}
