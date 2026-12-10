const {chromium}=require('playwright');const path=require('path');
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:3});
 await p.goto('file://'+path.resolve('mvp.html'));await p.waitForTimeout(900);
 const g=p.locator('#chatGroups .group-name').first();
 await g.screenshot({path:'review/_g_open.png'});
 await g.click();await p.waitForTimeout(350);
 await p.locator('#chatGroups .group-name').first().screenshot({path:'review/_g_closed.png'});
 await p.locator('#mvSidebarHistory').screenshot({path:'review/_grp.png'});
 await b.close();
})();
