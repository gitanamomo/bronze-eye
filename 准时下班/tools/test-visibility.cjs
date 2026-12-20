// Run from this folder or use GAME_URL to check the deployed build.
const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const url=process.env.GAME_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||chromium.executablePath(),args:['--allow-file-access-from-files']});
 try{
  for(const broken of process.env.GAME_URL?[false]:[false,true]){
   const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   if(broken)await page.route('**/*.webp',r=>/actors-v61|walk-v2-[1357]|hero-dash|typing-hero-1/.test(r.request().url())?r.abort():r.continue());
   else if(!process.env.GAME_URL)await page.route('**/actors-v61.webp',async r=>{
    await new Promise(resolve=>setTimeout(resolve,1700));
    await r.continue();
   });
   await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
   await page.evaluate(()=>{
    const original=render,actor=actorSprite,draw=ctx.drawImage.bind(ctx);
    let active=null;
    window.measure={total:0,missing:0,walk:0,seated:0,cells:[]};
    ctx.drawImage=(img,...args)=>{
     if(active&&img.naturalWidth>0){
      active.drawn=true;
      if(active.kind==='hero'&&active.pose==='walk'){
       const cell=args.slice(0,2).join(',');
       if(!measure.cells.includes(cell))measure.cells.push(cell);
      }
     }
     return draw(img,...args);
    };
    actorSprite=(a,x,y,kind)=>{
     active={kind,pose:a.pose,drawn:false};
     actor(a,x,y,kind);
     if(!active.drawn)measure.missing++;
     active=null;
    };
    const seated=drawSeated;
    drawSeated=(n,t)=>{
     active={kind:'seated',drawn:false};
     seated(n,t);
     if(!active.drawn)measure.missing++;
     if(n.id===3)measure.seated++;
     active=null;
    };
    render=t=>{
     original(t);
     if(mode==='play'){measure.total++;if(state.player.pose==='walk')measure.walk++}
    };
   });
   await page.tap('#startBtn');
   if(!broken&&!process.env.GAME_URL)assert.equal(await page.evaluate(()=>officeSnapshot().mode),'menu');
   await page.waitForFunction(()=>officeSnapshot().mode==='play',null,{timeout:110000});
   await page.keyboard.down('d');
   await page.waitForTimeout(1450);
   await page.keyboard.up('d');
   await page.keyboard.press('q');
   await page.waitForTimeout(420);
   await page.tap('#sitBtn');
   await page.waitForFunction(()=>officeSnapshot().sitting,null,{timeout:12000});
   await page.waitForTimeout(1300);
   await page.keyboard.down('a');
   await page.waitForTimeout(750);
   await page.keyboard.up('a');
   const m=await page.evaluate(()=>measure);
   console.log({broken,...m,errors});
   assert.deepEqual(errors,[]);
   assert(m.walk>10&&m.seated>10);
   assert.equal(m.missing,0);
   if(!broken)assert.equal(m.cells.length,8);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
