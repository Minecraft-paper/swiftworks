export async function initFooterArt(){
 await document.fonts.load('400 100px "Instrument Serif"');
 const mark=document.querySelector('.footer-wordmark'),canvas=mark.querySelector('canvas'),edge=document.querySelector('.pixel-edge');
 const noise=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v)};
 function render() {
  const { width, height } = mark.getBoundingClientRect();
  if (!width || !height) return;
  // Keep the desktop letter grid as the canvas scales down with the footer.
  const w = 1400, h = Math.round(w * height / width), cell = 7;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const sample = document.createElement('canvas');
  sample.width = 440;
  sample.height = 72;
  const sc = sample.getContext('2d', { willReadFrequently: true });
  sc.fillStyle = 'white';
  sc.font = '400 70px "Instrument Serif"';
  sc.textBaseline = 'middle';
  sc.scale(440 / sc.measureText('SWIFTWORKS').width, 1);
  sc.fillText('SWIFTWORKS', 0, 37);
  const pixels = sc.getImageData(0, 0, 440, 72).data;
  ctx.fillStyle = '#fff5e5';
  for (let y = 0; y < h; y += cell) {
   const sy = Math.min(71, Math.floor(y / h * 72));
   for (let x = 0; x < w; x += cell) {
    const sx = Math.min(439, Math.floor(x / w * 440));
    if (pixels[(sy * 440 + sx) * 4 + 3] > 100) ctx.fillRect(x, y, cell - .25, cell - .25);
   }
  }
  canvas.hidden = false;
  mark.querySelector('span').hidden = true;
  edge.width=Math.round(edge.clientWidth);edge.height=Math.round(edge.clientHeight);const ec=edge.getContext('2d'),step=edge.width<600?5:8;ec.fillStyle='#92512f';for(let y=0;y<edge.height;y+=step)for(let x=0;x<edge.width;x+=step)if(noise(x*17+y*3)<(y/edge.height)**1.3)ec.fillRect(x,y,step,step)
 }
 const observer=new ResizeObserver(render);observer.observe(mark);render();return()=>observer.disconnect();
}
