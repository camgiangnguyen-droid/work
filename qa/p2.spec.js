const {test,expect}=require('@playwright/test');
const url=process.env.DEMO_URL||'http://127.0.0.1:8000/demo-p2.html';
test.beforeEach(async({page})=>{
 await page.goto(url);
 await page.waitForFunction(()=>!!window.__app);
 await page.evaluate(()=>{const a=window.__app,s=a.blank(),d=new Date(),fmt=x=>[x.getFullYear(),String(x.getMonth()+1).padStart(2,'0'),String(x.getDate()).padStart(2,'0')].join('-'),today=fmt(d);d.setDate(d.getDate()-1);const yesterday=fmt(d);const task=(id,title,date,status,chk=[])=>({id,key:'QA-'+id,title,date,status,chk,est:1,urg:0,spent:0,runFrom:null,order:Number(id),calTime:540});s.tasks=[task('1','QA Parent',today,'todo',[{t:'QA Child A',d:false},{t:'QA Child B',d:false}]),task('2','QA Other',today,'todo'),task('3','QA Backlog',yesterday,'doing'),task('4','QA Excluded',yesterday,'review')];s.view='day';s.dayPreset='today';s.subMode='sep';s.flt='all';s.wsOn=null;s.ftag=null;s.dfold={};a.set(s);});
 await expect(page.locator('#board .card[data-id="1"]').first()).toBeVisible();
});
test('backlog in all three views',async({page})=>{
 for(const view of ['day','period','time']){
 await page.evaluate(v=>{const a=window.__app;a.get().view=v;a.render()},view);
 const col=page.locator('#board .p2-backlog');await expect(col).toBeVisible();await expect(col).toContainText('QA Backlog');await expect(col).not.toContainText('QA Excluded');
 }
});
test('drawer status updates and persists',async({page})=>{
 await page.locator('#board .card[data-id="1"] h3').first().click();
 const select=page.locator('#pkP [data-p2-task-status]');await expect(select).toBeVisible();
 for(const status of ['doing','review','handoff','done','todo']){
 await select.selectOption(status);
 await expect.poll(()=>page.evaluate(()=>window.__app.get().tasks.find(t=>t.id==='1').status)).toBe(status);
 await expect(select).toHaveValue(status);
 }
});
test('subtask status updates',async({page})=>{
 const select=page.locator('[data-p2-owner="1"][data-p2-sub-status="0"]').first();await expect(select).toBeVisible();await select.selectOption('review');
 await expect.poll(()=>page.evaluate(()=>window.__app.get().tasks.find(t=>t.id==='1').chk[0].st)).toBe('review');
});
test('group spacing and parent order',async({page})=>{
 const group=page.locator('#board .p2-task-group').filter({has:page.locator('.card[data-id="1"]')}).first();
 await expect(group).toBeVisible();
 const cards=group.locator('.card');expect(await cards.count()).toBeGreaterThanOrEqual(3);
 expect(await cards.first().evaluate(e=>e.classList.contains('subcard'))).toBe(false);
 const boxes=await cards.evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom}}));
 for(let i=1;i<boxes.length;i++)expect(Math.abs(boxes[i].top-boxes[i-1].bottom-2)).toBeLessThanOrEqual(1);
 const list=group.locator('..');expect(await list.evaluate(e=>getComputedStyle(e).rowGap)).toBe('16px');
});
test('drawer timer start and stop',async({page})=>{
 await page.locator('#board .card[data-id="1"] h3').first().click();const timer=page.locator('#pkP [data-a="p2timer"]');await timer.click();
 await expect.poll(()=>page.evaluate(()=>!!window.__app.get().tasks.find(t=>t.id==='1').runFrom)).toBe(true);
 await timer.click();await expect.poll(()=>page.evaluate(()=>!!window.__app.get().tasks.find(t=>t.id==='1').runFrom)).toBe(false);
});
