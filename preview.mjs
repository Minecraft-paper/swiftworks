import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { renderStrokesPreview } from './prototypes/strokes-c/render.mjs';
const root=path.resolve('dist'),port=Number(process.argv[2]||4176);
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.mjs':'application/javascript; charset=utf-8','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8','.xml':'application/xml','.mp4':'video/mp4'};
http.createServer(async(req,res)=>{
  try{
    let name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const strokesPage = name === '/strokes-c/';
    if (strokesPage || name === '/strokes-c/gl.js' || name === '/strokes-c/swarm.js') {
      const body = strokesPage
        ? await renderStrokesPreview(root)
        : await fs.readFile(new URL(`./prototypes/strokes-c/${path.basename(name)}`, import.meta.url));
      res.writeHead(200, {
        'Content-Type': strokesPage ? types['.html'] : types['.js'],
        'Cache-Control': 'no-store',
      });
      res.end(req.method === 'HEAD' ? undefined : body);
      return;
    }
    if(name==='/qa-ascii/'){
      res.writeHead(200,{'Content-Type':types['.html'],'Cache-Control':'no-store'});
      res.end(await fs.readFile('verification/ascii-fixture.html'));return;
    }
    const full=name.startsWith('/qa-full/');
    if(full)name=name.slice('/qa-full'.length);
    if(name==='/')name='/index.html';
    const target=path.resolve(root,'.'+name);
    if(!target.startsWith(root+path.sep))throw Error('Path outside build');
    let bytes=await fs.readFile(target);
    if(full&&/\.(css|js)$/.test(target))bytes=Buffer.from(bytes.toString().replaceAll('prefers-reduced-motion:reduce','min-width:999999px').replaceAll('prefers-reduced-motion: reduce','min-width:999999px'));
    res.writeHead(200,{'Content-Type':types[path.extname(target)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(req.method==='HEAD'?undefined:bytes);
  }catch{
    res.writeHead(404,{'Content-Type':types['.html']});
    res.end(await fs.readFile(path.join(root,'404.html')));
  }
}).listen(port,'127.0.0.1',()=>console.log(`SwiftWorks Renaissance: http://127.0.0.1:${port}/`));
