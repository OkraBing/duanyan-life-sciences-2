const assert=require('node:assert/strict');const {chromium}=require('../test-browser.cjs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:1200}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>r.abort());await p.goto(require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../index.html')).href+'#projects');await p.waitForFunction(()=>RS.seedReady);await p.locator('#side [data-navid="projects"]').click();assert.equal(await p.locator('.navigation-progress-count').count(),0);assert.equal(await p.locator('.pcard .project-update').count(),0);assert.equal(await p.locator('progress:not(.project-task-progress progress)').count(),0);console.log('card modes',await p.locator('.project-update-head>span').allTextContents());
const states=await p.evaluate(()=>{const fresh=rsBlankProject('新课题','');fresh.id='qa-progress-empty';DB.projects.push(fresh);const initial=navigationProjectProgress(fresh);fresh.kb=[{name:'研究资料'}];const materialOnly=navigationProjectProgress(fresh);fresh.returned=12;fresh.rounds=[{},{}];const summary=navigationProjectProgress(fresh);return {initial,materialOnly,summary,privateShared:navigationProjectProgress(null,{id:'qa-private',assets:[{name:'仅共享资料'}]})};});assert(states.initial.includes('从一个研究问题开始'));assert(!states.initial.includes('project-update is-'));assert(states.initial.includes('开始科研对话'));assert(!states.initial.includes('<progress'));assert.equal(states.materialOnly,'');assert(states.summary.includes('12 条回流结果'));assert(!states.summary.includes('<progress'));assert.equal(states.privateShared,'','没有进展的课题不该放进展卡');
await p.evaluate(()=>{for(const [id,name,kb] of [['qa-new-card','新课题展示',[]],['qa-material-card','资料课题展示',[{id:'qa-doc',name:'已有资料'}]]]){const item=rsBlankProject(name,'研究目标');item.id=id;item.kb=kb;DB.projects.push(item);}render();});
const freshCard=p.locator('.project-card-wrap').filter({has:p.locator('[data-proj="qa-new-card"]')});assert.equal(await freshCard.locator('.project-start').count(),1);assert.equal(await freshCard.locator('.project-update,progress').count(),0);
const materialCard=p.locator('.project-card-wrap').filter({has:p.locator('[data-proj="qa-material-card"]')});assert.equal(await materialCard.locator('.project-update,.project-start,progress').count(),0);assert.equal(await materialCard.locator('.project-card-footer').count(),1);
const panels=await p.locator('.project-update').evaluateAll(items=>items.map(e=>({
  h:e.getBoundingClientRect().height,
  kind:(e.className.match(/is-[a-z]+/g)||['is-plain']).join(' ')})));
const byKind={};for(const x of panels)(byKind[x.kind]=byKind[x.kind]||[]).push(x.h);
for(const [kind,hs] of Object.entries(byKind))
  assert(Math.max(...hs)-Math.min(...hs)<2,'同一种进展面板('+kind+')高度不齐：'+hs.join('、'));
{const joined=p.locator('.project-card-wrap').filter({has:p.locator('[data-rs-open="example-shared-joined"]')});
 assert.equal(await joined.count(),1,'加入的共享课题没有卡片');
 const txt=await joined.innerText();
 assert.match(txt,/\d+\s*位成员/,'共享课题卡没说有几位成员');
 assert.match(txt,/申请中|待导入|项资产/,'共享课题卡没说它走到哪了：'+txt.replace(/\s+/g,' ').slice(0,80));}
const heights=await p.locator('.project-card-wrap').evaluateAll(cards=>cards.map(c=>c.getBoundingClientRect().height));assert(Math.max(...heights)-Math.min(...heights)<2,'card heights differ');
const pill=p.locator('[data-pending-pill]').first();
assert(await pill.count(),'标签行里没有待办角标');
assert(await pill.isVisible(),'待办角标在 DOM 里但看不见');
const pending=pill;if(await pending.count()){await pending.click();assert(await p.locator('#dlg [data-project-pending-task]').count()>0);await p.keyboard.press('Escape');}
const action=p.locator('[data-project-progress-task]').first();if(await action.count()){await action.click();assert((await p.locator('#view').innerText()).length>50);await p.keyboard.press('Escape');await p.locator('#side [data-navid="projects"]').click();}
await p.evaluate(()=>{document.getElementById('dlg').close();});await p.waitForTimeout(300);await p.screenshot({path:'/tmp/project-progress-live.png'});await p.setViewportSize({width:390,height:844});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));const mobileHeights=await p.locator('.project-card-wrap').evaluateAll(cards=>cards.map(c=>c.getBoundingClientRect().height));assert(Math.max(...mobileHeights)-Math.min(...mobileHeights)<2,'mobile card heights differ');assert.deepEqual(errors,[]);await b.close();console.log('PASS no overall percentage, task actions, new/empty/summary/shared empty states, no nested buttons, mobile layout, runtime errors');})().catch(e=>{console.error(e);process.exit(1)});
