import {GATE_RECIPE} from './gate-recipe.js';

export const clamp = (n, low=0, high=1) => Math.min(high,Math.max(low,n));
export const noise = n => {const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
export const cellCovered = (index,coverage) => noise(index+19)*100<clamp(coverage,0,100);
export function curveAt(value,points){
  const sorted=[...points].sort((a,b)=>a.x-b.x);
  if(!sorted.length)return value;
  if(value<=sorted[0].x)return sorted[0].y;
  for(let i=1;i<sorted.length;i++)if(value<=sorted[i].x){const a=sorted[i-1],b=sorted[i];return a.y+(b.y-a.y)*(value-a.x)/(b.x-a.x||1)}
  return sorted.at(-1).y;
}
const makeCanvas=(width,height)=>{const c=document.createElement('canvas');c.width=width;c.height=height;return c};
const context=c=>c.getContext('2d',{willReadFrequently:false});
const loadImage=src=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=src});
function cover(ctx,image,w,h){const ratio=Math.max(w/image.width,h/image.height);ctx.drawImage(image,(w-image.width*ratio)/2,(h-image.height*ratio)/2,image.width*ratio,image.height*ratio)}
function polygon(ctx,x,y,r,sides,turn=-Math.PI/2){ctx.beginPath();for(let k=0;k<sides;k++){const a=turn+k*Math.PI*2/sides;ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}ctx.closePath();ctx.fill()}
function star(ctx,x,y,r){ctx.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,d=k%2?r*.42:r;ctx.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)}ctx.closePath();ctx.fill()}

function drawCell(ctx,mode,x,y,s,color,t,index,recipe,detail,atlas){
  const r=s*clamp(t*.48+.12),cx=x+s/2,cy=y+s/2;
  ctx.fillStyle=ctx.strokeStyle=color;ctx.lineWidth=Math.max(.5,s*.13);
  const line=(x1,y1,x2,y2)=>{ctx.beginPath();ctx.moveTo(x+x1*s,y+y1*s);ctx.lineTo(x+x2*s,y+y2*s);ctx.stroke()};
  if(mode==='mixed')mode=['characters','dots','cross','diamond'][Math.floor(noise(index)*4)];
  switch(mode){
    case 'dither': {const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];if(t>bayer[(Math.floor(y/s)%4)*4+Math.floor(x/s)%4]/16)ctx.fillRect(x,y,s,s);break}
    case 'mosaic':ctx.fillRect(x+.2,y+.2,s-.4,s-.4);break;
    case 'pixel':ctx.fillRect(x,y,s,s);break;
    case 'dots':ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();break;
    case 'cross':line(.5,0,.5,1);line(0,.5,1,.5);break;
    case 'diamond':polygon(ctx,cx,cy,r,4);break;
    case 'voxel':ctx.fillRect(x,y,s*.8,s*.8);ctx.globalAlpha*=.55;polygon(ctx,x+s*.75,y+s*.45,s*.42,4);ctx.globalAlpha=1;break;
    case 'lego':ctx.fillRect(x,y,s-.3,s-.3);ctx.fillStyle='rgba(255,255,255,.25)';ctx.beginPath();ctx.arc(cx,cy,s*.25,0,Math.PI*2);ctx.fill();break;
    case 'lines':line(.05,.5,.95*t,.5);break;
    case 'diagonal':line(0,1,1,0);break;
    case 'rings':ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();break;
    case 'hearts':ctx.beginPath();ctx.moveTo(cx,y+s*.9);ctx.bezierCurveTo(x-s*.2,y+s*.4,x+s*.2,y-s*.2,cx,y+s*.25);ctx.bezierCurveTo(x+s*.8,y-s*.2,x+s*1.2,y+s*.4,cx,y+s*.9);ctx.fill();break;
    case 'stars':star(ctx,cx,cy,r);break;
    case 'hexagons':polygon(ctx,cx+(Math.floor(y/s)%2?s*.25:0),cy,r,6,0);break;
    case 'triangles':polygon(ctx,cx,cy,s*.62,3,(index%2?1:-1)*Math.PI/2);break;
    case 'bubbles':ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();ctx.fillStyle='rgba(255,255,255,.5)';ctx.fillRect(cx-r*.4,cy-r*.5,s*.15,s*.15);break;
    case 'hatch':line(0,1,1,0);if(t>.35)line(0,.5,.5,0);if(t>.65)line(0,0,1,1);break;
    case 'contour':{
      const corners=[[0,0],[1,0],[1,1],[0,1]];
      for(let level=1;level<10;level++){
        const target=level/10,crossings=[];
        for(let edge=0;edge<4;edge++){const next=(edge+1)%4,a=detail[edge],b=detail[next];if((a<target)===(b<target))continue;const f=(target-a)/(b-a);crossings.push([corners[edge][0]+(corners[next][0]-corners[edge][0])*f,corners[edge][1]+(corners[next][1]-corners[edge][1])*f])}
        for(let point=0;point+1<crossings.length;point+=2)line(...crossings[point],...crossings[point+1]);
      }break;
    }
    case 'halfblocks':ctx.fillStyle=detail.top;ctx.fillRect(x,y,s,s/2);ctx.fillStyle=detail.bottom;ctx.fillRect(x,y+s/2,s,s/2);break;
    default:{
      const sets={binary:'01',standard:' .,:;irsXA253hMHGS#9B&@',blocks:'░▒▓█',custom:recipe.customChars||'01'};
      let chars=sets[recipe.charSet]||sets.standard;
      let glyph=chars[Math.min(chars.length-1,Math.floor(t*chars.length))];
      if(mode==='braille')glyph=String.fromCharCode(0x2800+Math.floor(t*255));
      if(mode==='hexdump')glyph=Math.floor(t*255).toString(16).padStart(2,'0');
      if(mode==='matrix'){glyph='01'[Math.floor(noise(index)*2)];ctx.fillStyle=`rgb(40,${Math.round(80+t*175)},70)`}
      if(mode==='disco')ctx.fillStyle=`hsl(${Math.round(noise(index)*360)} 85% ${30+t*40}%)`;
      const font=`${Math.max(1,Math.round(s*(.65+Math.round(t*8)/8*.5)*clamp(recipe.density/8,.25,2)*4)/4)}px monospace`;
      const key=glyph+'|'+ctx.fillStyle+'|'+font;
      let tile=atlas.tiles.get(key);
      if(!tile&&atlas.count<atlas.columns**2){const n=atlas.count++,ax=n%atlas.columns*atlas.size,ay=Math.floor(n/atlas.columns)*atlas.size;atlas.ctx.font=font;atlas.ctx.fillStyle=ctx.fillStyle;atlas.ctx.fillText(glyph,ax+atlas.size/2,ay+atlas.size/2);tile={x:ax,y:ay};atlas.tiles.set(key,tile)}
      if(tile)ctx.drawImage(atlas.canvas,tile.x,tile.y,atlas.size,atlas.size,x+(s-atlas.size)/2,y+(s-atlas.size)/2,atlas.size,atlas.size);
      else{ctx.font=font;ctx.fillText(glyph,cx,cy)}
    }
  }
}

function blurLayer(layer,recipe){
  if(recipe.blurType==='off'||!recipe.blurAmount)return layer;
  const {width:w,height:h}=layer,blurred=makeCanvas(w,h),ctx=context(blurred),amount=recipe.blurAmount/5;
  if(recipe.blurType==='directional'){
    const angle=recipe.blurAngle*Math.PI/180;ctx.globalAlpha=1/12;
    for(let i=0;i<12;i++){const d=(recipe.directionalBothSides?i/11-.5:i/11)*amount*3;ctx.drawImage(layer,Math.cos(angle)*d,Math.sin(angle)*d)}
  }else{ctx.filter=`blur(${amount}px)`;ctx.drawImage(layer,0,0);ctx.filter='none'}
  if(['tilt','tilt-shift','lens','progressive'].includes(recipe.blurType)){
    const sharp=makeCanvas(w,h),sc=context(sharp);sc.drawImage(layer,0,0);sc.globalCompositeOperation='destination-in';
    let gradient;
    if(recipe.blurType==='lens'){const cx=w*recipe.blurCenterX/100,cy=h*recipe.blurCenterY/100;gradient=sc.createRadialGradient(cx,cy,0,cx,cy,Math.max(w,h)*recipe.lensFocus/100);gradient.addColorStop(.5,'white');gradient.addColorStop(1,'transparent')}
    else if(recipe.blurType==='progressive'){gradient=sc.createLinearGradient(0,recipe.progressiveReverse?h:0,0,recipe.progressiveReverse?0:h);gradient.addColorStop(0,'white');gradient.addColorStop(clamp(recipe.progressivePosition/100,.01,.99),'white');gradient.addColorStop(1,'transparent')}
    else{const p=recipe.tiltPosition/100,focus=recipe.tiltFocus/200,feather=recipe.tiltFeather/100;gradient=sc.createLinearGradient(0,0,0,h);for(const [at,color]of [[0,'transparent'],[clamp(p-focus-feather),'transparent'],[clamp(p-focus),'white'],[clamp(p+focus),'white'],[clamp(p+focus+feather),'transparent'],[1,'transparent']])gradient.addColorStop(at,color)}
    sc.fillStyle=gradient;sc.fillRect(0,0,w,h);ctx.drawImage(sharp,0,0);
  }
  return blurred;
}

function postEffects(ctx,recipe,w,h,time){
  const enabled=Object.entries(recipe.pfx||{}).filter(([,v])=>v.enabled&&v.intensity>0);
  for(const [name,setting]of enabled){const a=clamp(setting.intensity/100);ctx.save();
    if(name==='scanLines'){ctx.fillStyle=`rgba(0,0,0,${a*.7})`;for(let y=0;y<h;y+=4)ctx.fillRect(0,y,w,1)}
    if(name==='vignette'){const g=ctx.createRadialGradient(w/2,h/2,Math.min(w,h)*.2,w/2,h/2,Math.max(w,h)*.65);g.addColorStop(0,'transparent');g.addColorStop(1,`rgba(0,0,0,${a})`);ctx.fillStyle=g;ctx.fillRect(0,0,w,h)}
    if(name==='bloom'){ctx.filter=`blur(${2+a*12}px)`;ctx.globalCompositeOperation='screen';ctx.globalAlpha=a*.65;ctx.drawImage(ctx.canvas,0,0)}
    if(name==='chromatic'){const image=ctx.getImageData(0,0,w,h),original=new Uint8ClampedArray(image.data),shift=Math.ceil(a*8);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;image.data[i]=original[(y*w+Math.max(0,x-shift))*4];image.data[i+2]=original[(y*w+Math.min(w-1,x+shift))*4+2]}ctx.putImageData(image,0,0)}
    if(name==='filmGrain'||name==='filmDust'){ctx.fillStyle=`rgba(255,255,255,${a*.5})`;const count=name==='filmDust'?40:w*h/80;for(let i=0;i<count;i++){const seed=i+Math.floor(time*12)*71;ctx.fillRect(noise(seed)*w,noise(seed+1)*h,name==='filmDust'?1+noise(seed+2)*3:1,name==='filmDust'?1+noise(seed+3)*4:1)}}
    if(name==='glitch'){for(let i=0;i<3;i++){const y=Math.floor(noise(i+Math.floor(time*8))*h),band=Math.ceil(a*20);ctx.drawImage(ctx.canvas,0,y,w,band,(noise(i+4+Math.floor(time*8))-.5)*a*60,y,w,band)}}
    if(name==='pixelate'){const small=makeCanvas(Math.max(1,Math.floor(w/(2+a*18))),Math.max(1,Math.floor(h/(2+a*18))));context(small).drawImage(ctx.canvas,0,0,small.width,small.height);ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,w,h);ctx.drawImage(small,0,0,w,h)}
    if(name==='halftone'){ctx.fillStyle=`rgba(0,0,0,${a*.8})`;for(let y=0;y<h;y+=6)for(let x=0;x<w;x+=6){ctx.beginPath();ctx.arc(x,y,a*1.8,0,Math.PI*2);ctx.fill()}}
    ctx.restore();
  }
  if(recipe.lights?.enabled){ctx.save();ctx.globalCompositeOperation='screen';for(const point of recipe.lights.points){const x=point.x*w,y=point.y*h,r=(point.radius||.15)*Math.max(w,h),g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(120,190,255,${clamp((point.intensity??60)/100)})`);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}ctx.restore()}
}

export async function initAsciiBackground(canvas,button,recipe=GATE_RECIPE){
  const source=await loadImage(canvas.dataset.source);
  const maskImage=recipe.mask?.enabled&&recipe.mask.dataUrl?await loadImage(recipe.mask.dataUrl):null;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)'),section=canvas.parentElement;
  const controller=new AbortController();
  const animated=recipe.animated||recipe.renderMode==='matrix';
  let base,plain,bg,frame,reveal,visible=false,paused=false,disposed=false,raf=0,ticker=null,last=0,clock=0,resizeTimer;
  const ctx=context(canvas);
  function build(){
    const started=performance.now();
    // Bound raster cost. Glyphs are generated once; waves reuse scanline bands.
    const width=Math.max(1,Math.min(896,Math.round(section.clientWidth)));
    const height=Math.max(1,Math.round(width*section.clientHeight/section.clientWidth));
    if(base&&canvas.width===width&&canvas.height===height)return;
    canvas.width=width;canvas.height=height;
    plain=makeCanvas(width,height);const pc=plain.getContext('2d',{willReadFrequently:true});cover(pc,source,width,height);
    const pixels=pc.getImageData(0,0,width,height).data;
    const s=Math.max(1,Math.round(recipe.cellSize)),cols=Math.ceil(width/s),rows=Math.ceil(height/s),cells=[];
    const average=(x,y,w,h)=>{let r=0,g=0,b=0,n=0;for(let yy=y;yy<Math.min(height,y+h);yy++)for(let xx=x;xx<Math.min(width,x+w);xx++){const i=(yy*width+xx)*4;r+=pixels[i];g+=pixels[i+1];b+=pixels[i+2];n++}return [r/n,g/n,b/n]};
    for(let y=0;y<height;y+=s)for(let x=0;x<width;x+=s){const rgb=average(x,y,s,s),lum=(rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722)/255;cells.push({rgb,lum})}
    const glyphs=makeCanvas(width,height),gc=context(glyphs);gc.textAlign='center';gc.textBaseline='middle';gc.globalCompositeOperation=recipe.styleBlend;
    const atlasCanvas=makeCanvas(1024,1024),atlasContext=context(atlasCanvas),tileSize=Math.ceil(s*clamp(recipe.density/8,.25,2)*2+6);atlasContext.textAlign='center';atlasContext.textBaseline='middle';const atlas={canvas:atlasCanvas,ctx:atlasContext,size:tileSize,columns:Math.floor(1024/tileSize),tiles:new Map(),count:0};
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
      const index=row*cols+col;if(!cellCovered(index,recipe.coverage*clamp(recipe.density/8,.125,1)))continue;
      const cell=cells[index],near=cells[Math.min(cells.length-1,index+1)];let t=curveAt(cell.lum,recipe.toneCurve);
      t=clamp(t+Math.abs(cell.lum-near.lum)*recipe.edgeEmphasis/100);if(recipe.invert)t=1-t;
      const rgb=cell.rgb.map(v=>clamp(Math.round((recipe.invert?255-v:v)/24)*24,0,255));let detail=near.lum;
      if(recipe.renderMode==='halfblocks'){const x=col*s,y=row*s,half=Math.max(1,Math.floor(s/2));detail={top:`rgb(${average(x,y,s,half).join(',')})`,bottom:`rgb(${average(x,Math.min(height-1,y+half),s,s-half||1).join(',')})`}}
      if(recipe.renderMode==='contour')detail=[cell.lum,near.lum,cells[Math.min(cells.length-1,index+cols+1)].lum,cells[Math.min(cells.length-1,index+cols)].lum];
      drawCell(gc,recipe.renderMode,col*s,row*s,s,`rgb(${rgb.join(',')})`,t,index,recipe,detail,atlas);
    }
    const adjusted=makeCanvas(width,height),ac=context(adjusted);
    ac.filter=`brightness(${Math.max(0,100+recipe.brightness)}%) contrast(${recipe.contrast}%) saturate(${recipe.saturation}%) grayscale(${recipe.grayscale}%)`;
    ac.drawImage(glyphs,0,0);ac.filter='none';
    if(recipe.tintOpacity){ac.globalCompositeOperation=recipe.overlayBlend;ac.globalAlpha=clamp(recipe.tintOpacity/100);ac.fillStyle=recipe.tint;ac.fillRect(0,0,width,height);ac.globalAlpha=1;ac.globalCompositeOperation='source-over'}
    base=blurLayer(adjusted,recipe);bg=makeCanvas(width,height);const bc=context(bg);bc.globalAlpha=clamp(recipe.bgOpacity/100);
    if(recipe.bgMode==='solid'){bc.fillStyle='#050706';bc.fillRect(0,0,width,height)}
    if(['blur','blurred','original','photo'].includes(recipe.bgMode)){if(['blur','blurred'].includes(recipe.bgMode))bc.filter=`blur(${recipe.bgBlur}px)`;cover(bc,source,width,height)}
    if(maskImage){reveal=makeCanvas(width,height);const rc=context(reveal);rc.drawImage(plain,0,0);rc.globalCompositeOperation=recipe.mask.invert?'destination-out':'destination-in';rc.drawImage(maskImage,0,0,width,height)}
    frame=makeCanvas(width,height);draw(0);
    canvas.dataset.ready='true';
    canvas.dataset.buildMs=String(Math.round(performance.now()-started));
  }
  function draw(time){
    if(!base||disposed)return;
    const {width:w,height:h}=canvas,fc=context(frame);fc.clearRect(0,0,w,h);fc.drawImage(bg,0,0);
    const strength=recipe.animIntensity.enabled?recipe.animIntensity.intensity/100:0;
    const speed=recipe.animSpeed.enabled?recipe.animSpeed.intensity/100:1;
    const moving=animated&&!reduce.matches&&!paused;
    const phase=moving?time*speed:0,amplitude=moving?strength*7:0;
    if(recipe.animStyle==='pulse'&&moving){const scale=1+Math.sin(phase*2)*strength*.025;fc.save();fc.translate(w/2,h/2);fc.scale(scale,scale);fc.drawImage(base,-w/2,-h/2);fc.restore()}
    else if(recipe.animStyle==='flicker'&&moving){fc.globalAlpha=.78+noise(Math.floor(phase*9))*.22;fc.drawImage(base,0,0);fc.globalAlpha=1}
    else{for(let y=0;y<h;y+=6){const band=Math.min(6,h-y),angle=y/h*Math.PI*4+phase*1.8;let shift=Math.sin(angle)*amplitude;if(recipe.animStyle==='ripple')shift=Math.sin(Math.abs(y-h/2)/h*18-phase*2)*amplitude;if(recipe.animStyle==='shimmer'&&moving)fc.globalAlpha=.75+Math.sin(angle)*.2;fc.drawImage(base,0,y,w,band,shift,y,w,band)}fc.globalAlpha=1}
    if(recipe.renderMode==='matrix'&&moving){fc.fillStyle='rgba(70,255,120,.45)';fc.font=`${Math.max(6,recipe.cellSize*2)}px monospace`;for(let x=0;x<w;x+=recipe.cellSize*4){const y=((phase*(20+noise(x)*40)+noise(x)*h)%h);fc.fillText('01'[Math.floor(noise(x+Math.floor(phase))*2)],x,y)}}
    postEffects(fc,recipe,w,h,moving?time:0);
    if(reveal)fc.drawImage(reveal,0,0);
    ctx.clearRect(0,0,w,h);ctx.drawImage(frame,0,0);
  }
  const tick=time=>{if(!last){last=time;return}if(time-last<1/30)return;clock+=Math.min(.1,time-last);last=time;draw(clock)};
  const stop=()=>{if(ticker)ticker.remove(tick);ticker=null;cancelAnimationFrame(raf);raf=0};
  function update(){
    stop();last=0;button.hidden=reduce.matches||!animated;button.setAttribute('aria-pressed',String(paused));button.textContent=paused?'Resume background':'Pause background';
    if(reduce.matches||!animated){clock=0;draw(0);return}
    if(!visible||document.hidden||paused)return;
    if(window.gsap?.ticker){ticker=window.gsap.ticker;ticker.add(tick)}
    else{const next=ms=>{tick(ms/1000);raf=requestAnimationFrame(next)};raf=requestAnimationFrame(next)}
  }
  button.addEventListener('click',()=>{paused=!paused;update()},{signal:controller.signal});
  reduce.addEventListener('change',update,{signal:controller.signal});
  document.addEventListener('visibilitychange',update,{signal:controller.signal});
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;update()});observer.observe(section);
  const resize=new ResizeObserver(()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(!disposed){build();update()}},120)});resize.observe(section);
  build();update();
  return ()=>{disposed=true;stop();clearTimeout(resizeTimer);observer.disconnect();resize.disconnect();controller.abort();button.hidden=true;canvas.removeAttribute('data-ready')};
}
