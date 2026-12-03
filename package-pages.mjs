import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
const root=path.resolve('dist');
const files=JSON.parse(await fs.readFile('public-files.json','utf8'));
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.mjs':'application/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8','.xml':'application/xml; charset=utf-8','.mp4':'video/mp4','.glb':'model/gltf-binary'};
const map={};let size=0;
for(const file of files){const data=await fs.readFile(path.join(root,file));size+=data.length;map['/'+file]={data:data.toString('base64'),size:data.length,type:mime[path.extname(file)]||'application/octet-stream',etag:'"'+createHash('sha256').update(data).digest('hex').slice(0,24)+'"'};}
const handler=`
const decoded=new Map();
const security={
 'X-Content-Type-Options':'nosniff',
 'Referrer-Policy':'strict-origin-when-cross-origin',
 'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
 'X-Frame-Options':'SAMEORIGIN',
 'Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action mailto:"
};
export default {
 async fetch(request){
  if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405,headers:{...security,'Allow':'GET, HEAD','Content-Type':'text/plain; charset=utf-8'}});
  let pathname;try{pathname=decodeURIComponent(new URL(request.url).pathname);}catch{return new Response('Invalid URL',{status:400,headers:security});}
  if(pathname==='/')pathname='/index.html';
  if(['/terms','/privacy','/project-policy'].includes(pathname))pathname+='.html';
  const found=Object.hasOwn(files,pathname);
  const key=found?pathname:'/404.html';const file=files[key];
  const headers={...security,'Content-Type':file.type,'ETag':file.etag,'Cache-Control':file.type.startsWith('text/html')?'no-cache':'public, max-age=0, must-revalidate'};
  if(found&&request.headers.get('If-None-Match')===file.etag)return new Response(null,{status:304,headers});
  headers['Content-Length']=String(file.size);
  if(file.type.startsWith('video/'))headers['Accept-Ranges']='bytes';
  if(request.method==='HEAD')return new Response(null,{status:found?200:404,headers});
  if(!decoded.has(key))decoded.set(key,Uint8Array.from(atob(file.data),c=>c.charCodeAt(0)));
  const range=request.headers.get('Range'),ifRange=request.headers.get('If-Range');
  if(found&&file.type.startsWith('video/')&&range&&(!ifRange||ifRange===file.etag)){
   const match=range.match(/^bytes=([0-9]*)-([0-9]*)$/),length=file.size;
   let start,end;
   if(match&&(match[1]||match[2])){start=match[1]?Number(match[1]):Math.max(0,length-Number(match[2]));end=match[1]&&match[2]?Math.min(Number(match[2]),length-1):length-1;}
   if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=length||start>end){const invalid={...headers,'Content-Range':'bytes */'+length,'Content-Length':'0'};return new Response(null,{status:416,headers:invalid});}
   return new Response(decoded.get(key).subarray(start,end+1),{status:206,headers:{...headers,'Content-Range':'bytes '+start+'-'+end+'/'+length,'Content-Length':String(end-start+1)}});
  }
  return new Response(decoded.get(key),{status:found?200:404,headers});
 }
};
`;
const source=`// SwiftWorks Cloudflare Pages Advanced Mode. Generated from dist by package-pages.mjs.\nconst files=${JSON.stringify(map)};\n${handler}`;
await fs.mkdir('build',{recursive:true});
await fs.writeFile('build/_worker.js',source);
await fs.writeFile('build/files.json',JSON.stringify(files,null,2));
await fs.writeFile('build/deployment-info.json',JSON.stringify({project:'swiftworks',domain:'swiftworks.pages.dev',compatibility_date:'2026-12-02',files:files.length,asset_bytes:size,script_bytes:Buffer.byteLength(source),gzip_bytes:gzipSync(source).length},null,2));
console.log(await fs.readFile('build/deployment-info.json','utf8'));
