export const reduce=matchMedia('(prefers-reduced-motion: reduce)');
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const night=()=>document.documentElement.dataset.scheme==='night';
export function context(canvas,options){const gl=canvas.getContext('webgl2',{antialias:true,...options});if(!gl)document.documentElement.classList.add('no-gl');return gl}
export function program(gl,vs,fs){const p=gl.createProgram();for(const[type,src]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\nprecision highp float;precision highp int;\n'+src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const cache={};return{p,u:n=>cache[n]??=gl.getUniformLocation(p,n)}}
export async function image(url){const i=new Image;i.src=url;await i.decode();return i}
export function texture(gl,source,mip=true){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);for(const a of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);if(mip)gl.generateMipmap(gl.TEXTURE_2D);return t}
export function bind(gl,unit,t,loc){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(loc,unit)}
export function buffer(gl,data,loc,size,{usage=gl.STATIC_DRAW,divisor=0,target=gl.ARRAY_BUFFER}={}){const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,data,usage);if(target===gl.ARRAY_BUFFER){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(loc,divisor)}return b}
export function fit(gl,max=1.75){const c=gl.canvas,d=Math.min(devicePixelRatio,max),w=Math.round(c.clientWidth*d),h=Math.round(c.clientHeight*d);if(c.width!==w||c.height!==h){c.width=w;c.height=h}gl.viewport(0,0,w,h);return w/Math.max(1,h)}
// A draw callback can return false to rest until the next input or visual change.
export function loop(canvas, draw) {
  let visible = false;
  let pending = null;
  let previous = null;
  let time = 0;

  function wake() {
    if (visible && !document.hidden && pending === null) {
      pending = requestAnimationFrame(frame);
    }
  }

  function rest() {
    if (pending !== null) cancelAnimationFrame(pending);
    pending = null;
    previous = null;
  }

  function frame(now) {
    pending = null;
    const still = reduce.matches;
    const dt = still ? 0 : previous === null ? 1 / 60 : Math.min(.25, (now - previous) / 1000);
    time += dt;
    const keepDrawing = draw(time, dt, now) !== false;
    if (still || !keepDrawing) {
      rest();
      return;
    }
    previous = now;
    wake();
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
    else rest();
  }).observe(canvas);
  for (const event of ['scroll', 'resize']) addEventListener(event, wake, { passive: true });
  const onPointer = () => { if (!reduce.matches) wake(); };
  for (const event of ['pointermove', 'pointerdown']) addEventListener(event, onPointer, { passive: true });
  document.documentElement.addEventListener('pointerleave', onPointer);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) rest();
    else wake();
  });
  reduce.addEventListener('change', wake);
  new MutationObserver(wake).observe(document.documentElement, { attributeFilter: ['data-scheme'] });
  return wake;
}
export const perspective=(f,a,n,r)=>{const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0])};
export const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o};
export function lookAt(e,c){const n=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},x=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],z=n(e.map((v,i)=>v-c[i])),s=n(x([0,1,0],z)),u=x(z,s);return new Float32Array([s[0],u[0],z[0],0,s[1],u[1],z[1],0,s[2],u[2],z[2],0,-d(s,e),-d(u,e),-d(z,e),1])}
