import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, constants } from 'node:zlib';

const ROOT=path.join(process.cwd(),'dist');
const PORT=Number(process.env.PORT||4173);
const entry=process.env.BB_LEGACY_SMOKE==='1'?'/legacy-portrait.html':'/index.html';
const cacheEnabled=process.env.BB_PREVIEW_CACHE==='1';
const compressFonts=process.env.BB_PREVIEW_FONT_BROTLI==='1';
const brotli=promisify(brotliCompress);
const compressedFonts=new Map();
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.otf':'font/otf'};

function acceptsBrotli(header=''){
  return header.split(',').some(encoding=>{
    const [name,...params]=encoding.trim().split(';');
    return name.trim().toLowerCase()==='br'&&params.every(param=>!/^\s*q\s*=\s*0(?:\.0+)?\s*$/i.test(param));
  });
}

const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/',`http://${req.headers.host||'127.0.0.1'}`);
    const rel=decodeURIComponent(url.pathname==='/'?entry:url.pathname).replace(/^\/+/, '');
    const full=path.normalize(path.join(ROOT,rel));
    if(!full.startsWith(path.normalize(ROOT+path.sep)))throw new Error('bad path');
    const ext=path.extname(full).toLowerCase();
    const headers={'content-type':types[ext]||'application/octet-stream','cache-control':'no-store'};
    const font=compressFonts&&/^assets\/ui\/fonts\/blazing-archive\/(matisse-pro-n-eb-en|reggae-std-b-en)\.otf$/.test(rel);
    const encoded=font&&acceptsBrotli(req.headers['accept-encoding']);
    if(font)headers.vary='Accept-Encoding';
    if(encoded)headers['content-encoding']='br';
    let version;
    if(cacheEnabled||encoded){
      const stat=await fs.stat(full,{bigint:true});
      if(!stat.isFile())throw new Error('not a file');
      version=[stat.ino,stat.size,stat.mtimeNs,stat.ctimeNs].join('-');
    }
    if(cacheEnabled){
      const immutable=/^_embedded\/[0-9a-f]{20}\.[a-z0-9]+$/.test(rel);
      headers['cache-control']=immutable?'private, max-age=31536000, immutable':'private, no-cache';
      headers.etag=`W/"${version}-${encoded?'br':'identity'}"`;
      const validators=(req.headers['if-none-match']||'').split(',').map(value=>value.trim().replace(/^W\//,''));
      if(validators.includes('*')||validators.includes(headers.etag.slice(2))){
        res.writeHead(304,headers);res.end();return;
      }
    }
    let data;
    if(encoded){
      let cached=compressedFonts.get(full);
      if(cached?.version!==version){
        const payload=fs.readFile(full).then(bytes=>brotli(bytes,{params:{[constants.BROTLI_PARAM_QUALITY]:5}}));
        cached={version,payload};
        compressedFonts.set(full,cached);
        payload.catch(()=>{if(compressedFonts.get(full)===cached)compressedFonts.delete(full)});
      }
      data=await cached.payload;
    }else data=await fs.readFile(full);
    res.writeHead(200,headers);res.end(req.method==='HEAD'?undefined:data);
  }catch{
    res.writeHead(404,{'content-type':'text/plain','cache-control':'no-store'});res.end('Not found');
  }
});
server.listen(PORT,process.env.HOST||'0.0.0.0',()=>console.log(`Blazing Battle dist server listening on http://${process.env.HOST||'0.0.0.0'}:${PORT}`));
