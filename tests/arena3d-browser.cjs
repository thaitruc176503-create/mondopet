/* Browser smoke test of real WebGL render and animation events.
   No WordPress requests, no customer data or reward draws. */
const { chromium }=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const assets=path.resolve(__dirname,'../assets');
const fixture='<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/gacha.css"><link rel="stylesheet" href="/arena3d.css"><style>body{margin:0}main{max-width:460px;margin:auto;padding:10px}#mp2-gacha-stage{height:400px}</style></head><body class="mp2-recovery"><main><section class="mp2-gacha-panel"><div id="mp2-gacha-stage" class="mp2-gacha-stage"><div class="mp2-gacha-platform" id="fallback">Fallback stage</div></div></section></main><script type="module" src="/arena3d.mjs"></script></body></html>';
const server=http.createServer((req,res)=>{if(req.url==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(fixture)}
 const name=decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/,'');
 const file=path.resolve(assets,name);if(!file.startsWith(assets+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.statusCode=404;return res.end('Not found')}
 res.setHeader('Content-Type',name.endsWith('.css')?'text/css':'text/javascript');fs.createReadStream(file).pipe(res)});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-webgl','--ignore-gpu-blocklist','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for(const viewport of [{width:390,height:844},{width:320,height:568}]){
   const page=await browser.newPage({viewport,deviceScaleFactor:1});
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.goto('http://127.0.0.1:'+server.address().port);
   await page.waitForSelector('html.mp2-webgl #mp2-gacha-stage[data-renderer=webgl] canvas',{timeout:25000});
   const canvas=page.locator('.mp2-3d-host canvas');
   const info=await canvas.evaluate(c=>({width:c.width,height:c.height,webgl:!!c.getContext('webgl2'),overflow:document.documentElement.scrollWidth>innerWidth}));
   assert(info.webgl&&info.width>=250&&info.height>=240&&!info.overflow,JSON.stringify(info));
   const before=await canvas.screenshot({animations:'allow'});
   if(viewport.width===390){const shot=await canvas.screenshot({type:'jpeg',quality:72,animations:'allow'});console.log('MP2_RENDER_JPEG '+shot.toString('base64'));}
   assert(before.length>4000,'rendered image unexpectedly small');
   for(const detail of [{phase:'mix',ms:700},{phase:'drop',type:'gift',ms:700},{phase:'open',type:'gift',ms:700},{kind:'shield',team:'dog',ms:900},{kind:'attack',team:'cat',blocked:true,ms:900},{kind:'steal',team:'dog',ms:900},{kind:'combo',team:'cat',ms:900}]){
    await page.evaluate(d=>document.dispatchEvent(new CustomEvent('mp2:3d',{detail:d})),detail);await page.waitForTimeout(180);
    assert(await canvas.count()===1,'WebGL stopped during '+(detail.phase||detail.kind));
   }
   const after=await canvas.screenshot({animations:'allow'});assert(!before.equals(after),'no rendered animation difference');
   assert.deepEqual(errors,[]);
   const canLose=await canvas.evaluate(c=>{const ext=c.getContext('webgl2').getExtension('WEBGL_lose_context');if(ext){ext.loseContext();return true}return false});
   if(canLose){await page.waitForFunction(()=>!document.documentElement.classList.contains('mp2-webgl'));assert.equal(await canvas.count(),0);assert(await page.locator('#fallback').isVisible())}
   console.log('PASS actual WebGL, portrait '+viewport.width+'x'+viewport.height+', Gacha and combat animation events, context-loss fallback');
   await page.close();
  }
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
})().catch(e=>{console.error(e);process.exitCode=1});
