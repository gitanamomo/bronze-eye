const {chromium}=require('@playwright/test'),assert=require('node:assert/strict'),path=require('path'),fs=require('fs');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(ROOT,'artifacts/v6');
fs.mkdirSync(OUT,{recursive:true});
const exe=process.env.BROWSER_PATH||chromium.executablePath();
(async()=>{const browser=await chromium.launch({headless:true,args:['--allow-file-access-from-files'],executablePath:exe});const page=await browser.newPage({viewport:{width:1600,height:1100}}),checks=[],errors=[],failed=[];page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>failed.push(r.url()));const check=(name,value)=>{assert(value,name);checks.push(name);console.log('PASS',name)};const snap=()=>page.evaluate(()=>officeSnapshot());
const walk=async(x,y)=>{const box=await page.locator('#game').boundingBox();await page.mouse.click(box.x+x/1280*box.width,box.y+y/760*box.height);await page.waitForFunction(({x,y})=>{const s=officeSnapshot();return Math.hypot(s.player.x-x,s.player.y-y)<18},{x,y},{timeout:14000})};const shot=async name=>page.screenshot({path:path.join(OUT,name+'.png'),fullPage:true});
try{
await page.goto('file://'+path.join(ROOT,'index.html'));await page.waitForLoadState('networkidle');check('标题页及职业装主角载入',await page.locator('#menu').isVisible()&&await page.locator('#menu .hero-poster').evaluate(i=>i.complete&&i.naturalWidth>0));await shot('01-title');
await page.click('[data-loadout="tote"]');await page.click('#startBtn');check('新开局有三项任务和150秒倒计时',(await snap()).remaining>148&&Object.values((await snap()).done).filter(Boolean).length===0);
await walk(352,605);await page.keyboard.press('e');await page.waitForFunction(()=>officeSnapshot().done.report);check('靠近工位可真实发送日报',(await snap()).done.report);await page.keyboard.press('e');check('未取工牌不能提前拿包',!(await snap()).done.bag&&(await page.locator('#toast').textContent()).includes('先完成'));check('三位同事实际坐在办公桌前',(await snap()).seated.length===3);
check('日报完成后仍坐着打字',(await snap()).busy);await page.keyboard.down('d');await page.waitForTimeout(150);await page.keyboard.up('d');check('行走自动结束装忙',!(await snap()).busy);
const p0=(await snap()).player;await page.keyboard.press('q');await page.waitForTimeout(330);const p1=(await snap()).player;check('闪身步有实际位移且进入冷却',Math.hypot(p1.x-p0.x,p1.y-p0.y)>70&&(await snap()).dashCD>3);const cd=(await snap()).dashCD;await page.keyboard.press('q');check('冷却期间不能再次闪身',(await snap()).dashCD<=cd+.05);
await walk(897,250);await page.keyboard.press('x');check('打印区可使用哆嗦毛保护取卡窗口',(await snap()).bearCD>8);await page.keyboard.press('e');await page.waitForFunction(()=>officeSnapshot().done.badge);check('打印区可取回工牌',(await snap()).done.badge);await shot('04-bear-skill');
await page.click('#pauseBtn');const paused=await snap();await page.waitForTimeout(700);s=await snap();check('暂停冻结倒计时和技能冷却',s.elapsed===paused.elapsed&&s.bearCD===paused.bearCD);await page.click('#resumeBtn');
await page.click('#helpBtn');const help=await snap();await page.waitForTimeout(400);check('查看手册不消耗时间',(await snap()).elapsed===help.elapsed);await page.click('#closeHelp');
await walk(352,605);await page.keyboard.press('e');await page.waitForFunction(()=>officeSnapshot().done.bag);check('最后回小毛自己的工位取包，清单3项完成',Object.values((await snap()).done).every(Boolean));

// Route across the office using the same collision-aware movement exposed to players.
await walk(1164,651);await page.keyboard.press('e');check('提前到电梯不能提前离开',!(await snap()).boarded&&await page.locator('#toast').isVisible());await shot('05-ready-for-elevator');
// Establish real camouflage in the print area while the original clock runs.
await walk(915,240);await page.waitForFunction(()=>officeSnapshot().bearCD<=0);await page.keyboard.press('x');await page.keyboard.press(' ');await page.waitForFunction(()=>officeSnapshot().concealed,null,{timeout:4000});check('打印机旁装忙可建立隐蔽掩护',(await snap()).coverZone.id==='printer');await shot('10-printer-cover');
await page.waitForSelector('#reply',{timeout:45000});
await page.click('#reply');
check('消息可回复且不会重复领取',!(await page.isVisible('#call'))&&await page.locator('#event').textContent().then(t=>t.includes('已回复')));
await page.click('#fast');
check('三项完成后可开启快进',await page.getAttribute('#fast','aria-pressed')==='true');
await page.waitForSelector('#reply',{timeout:75000});
check('第二条消息自动退出快进',await page.getAttribute('#fast','aria-pressed')==='false');
await page.click('#reply');
await page.click('#fast');
const departAt=await page.evaluate(()=>{const path=findRoute(state.player,{x:1164,y:651});let total=0,prev=state.player;for(const pt of path){total+=Math.hypot(pt.x-prev.x,pt.y-prev.y);prev=pt}return total/carrySpeed()+10.5});await page.waitForFunction(t=>officeSnapshot().remaining<=t,departAt,{timeout:160000});if(await page.getAttribute('#fast','aria-pressed')==='true')await page.click('#fast');await walk(1164,651);check('离开打印区自动解除掩护',!(await snap()).concealed);await page.waitForFunction(()=>officeSnapshot().remaining<=11.5,null,{timeout:16000});await page.keyboard.press('x');await page.keyboard.press('e');await page.waitForFunction(()=>officeSnapshot().boarded,null,{timeout:4000});check('最后12秒真实进入电梯',(await snap()).boarded);await shot('06-elevator-boarded');
await page.waitForFunction(()=>officeSnapshot().mode==='result',null,{timeout:16000});check('18:00 自动发车并通关',await page.locator('#resultTag').textContent()==='OFF DUTY / 18:00'&&(await snap()).remaining===0);check('最高成绩保存到本地',await page.evaluate(()=>JSON.parse(localStorage.getItem('on-time-office-best-v1')).score>0));await shot('07-on-time-ending');
await page.click('#againBtn');check('重新开始清空本局任务与纠缠',Object.values((await snap()).done).every(v=>!v)&&(await snap()).stress===0);await page.keyboard.down('a');await page.waitForTimeout(1400);await page.keyboard.up('a');check('不能走出办公室边界',(await snap()).player.x>=68);
// Dash straight at a solid desk to ensure substep collision prevents tunnelling.
await walk(350,410);await page.keyboard.down('w');await page.waitForTimeout(100);await page.keyboard.press('q');await page.waitForTimeout(330);await page.keyboard.up('w');check('闪身步不能穿透桌子',(await snap()).player.y>=373);
await page.click('#pauseBtn');await page.click('#backMenu');await page.reload();await page.waitForLoadState('networkidle');check('刷新保留最高战绩',!(await page.locator('#bestLine').textContent()).includes('undefined')&&(await page.locator('#bestLine').textContent()).includes('最高'));
await page.setViewportSize({width:390,height:844});await shot('08-mobile-title');check('手机宽度无横向溢出',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.click('#startBtn');await page.locator('#dashBtn').click();check('窄屏技能按钮可实际使用',(await snap()).dashCD>0);await shot('03-mobile');check('没有脚本或资源错误',errors.length===0&&failed.length===0);
fs.writeFileSync(path.join(OUT,'test-results.json'),JSON.stringify({date:new Date().toISOString(),browser:await browser.version(),checks,errors,failed,note:'真实键鼠与150秒游戏内计时，含主动快进；只读officeSnapshot；没有注入玩家、敌人、计时或通关状态。窄屏为Chromium，Safari/iOS待实机。'},null,2));console.log('COMPLETE',checks.length);
}catch(e){await shot('failure');fs.writeFileSync(path.join(OUT,'failure.json'),JSON.stringify({error:String(e),checks,errors,failed},null,2));throw e}finally{await browser.close()}
})();
