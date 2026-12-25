import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {readFile,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp','.jpg':'image/jpeg','.txt':'text/plain;charset=utf-8','.bin':'application/octet-stream'};
const play=process.argv.includes('--play');
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost/');
    if(!play&&url.pathname==='/preview'){
      const width=Math.min(1920,Math.max(310,Number(url.searchParams.get('width'))||390));
      const height=Math.min(1080,Math.max(320,Number(url.searchParams.get('height'))||844));
      const mode=url.searchParams.has('lite')?'&lite=1':'';
      res.setHeader('Content-Type','text/html;charset=utf-8');
      res.end('<style>body{margin:0;background:#454545;display:grid;place-items:center}iframe{border:none}</style><iframe width="'+width+'" height="'+height+'" src="/?diagnostics=1'+mode+'"></iframe>');
      return;
    }
    const file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
    if(!file.startsWith(root)||!(await stat(file)).isFile())throw Error();
    res.setHeader('Cache-Control',play?'no-cache':'no-store');res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
    res.end(await readFile(file));
  }catch{res.writeHead(404);res.end('Not found')}
});
server.on('error',err=>{
  if(play&&err.code==='EADDRINUSE')return server.listen(0,'127.0.0.1');
  throw err;
});
server.on('listening',()=>{
  const url='http://127.0.0.1:'+server.address().port+'/';
  console.log('Local '+url);
  if(play&&process.platform==='win32'){
    console.log('Keep this window open while you play. Close it to stop the local game.');
    const browser=spawn('explorer.exe',[url],{windowsHide:true,stdio:'ignore'});
    browser.on('error',()=>console.log('Open the link above in your browser.'));
  }
});
server.listen(play?47222:47221,'127.0.0.1');
