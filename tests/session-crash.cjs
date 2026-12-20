// Real controls in a disposable profile. --pages opts into the public HTML file.
// Chromium terminates the renderer via CDP. WebKit only closes the tab.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const pw=require('playwright');
const live=process.argv.includes('--pages');
const engine=process.argv.includes('--webkit')?'webkit':'chromium';
const source=path.resolve(__dirname,'../index.html');
const target=(live?'https://godmodeai2025.github.io/':'https://test.invalid/')+'calendar-booking-planner/';
const interrupted='PruefungA73',other='PruefungB87';
const [action,buttons,write]=['Termin',['#btnIO','#btnExportJson'],async (p,mark)=>{
   await p.click('#btnNewEvent');await p.fill('#evTitle',mark);await p.click('#eventForm [type=submit]');
 }];
async function check(browser,hold,alternative=''){
  const ctx=await browser.newContext({locale:'de-DE',reducedMotion:'reduce'});
  const data=fs.readFileSync(source),errors=[];
  await ctx.route('**/*',r=>{
    if((r.request().url()===target&&live)||/^(blob|data):/.test(r.request().url()))return r.continue();
    return r.fulfill({contentType:'text/html',body:r.request().url()===target?data:'<!doctype html>'});
  });
  const report={action,hold,engine,live,version:browser.version()};
  report.alternative=alternative;
  let expired=false;
  // Suppress live delivery in this test to exercise genuinely divergent versions.
  if(alternative==='conflict')await ctx.addInitScript(()=>{delete globalThis.BroadcastChannel});
  if(alternative==='no-locks'){
    await ctx.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
  }
  if(alternative==='quota'){
    await ctx.addInitScript(()=>{
      const put=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k.includes(':pending:v1:'))throw new DOMException('Test','QuotaExceededError');
        return put.call(this,k,v);
      };
    });
  }
  async function page(){
    const p=await ctx.newPage();p.setDefaultTimeout(9000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('dialog',d=>d.accept());
    if(expired)await p.addInitScript(()=>{const now=Date.now.bind(Date);Date.now=()=>now()+31000});
    const response=await p.goto(target);
    assert.equal(response.status(),200);
    assert((await response.body()).equals(data),'Die HTML-Datei weicht vom Projekt ab.');
    await p.waitForTimeout(430);
    return p;
  }
  try{
    const p=await page(),session=engine==='chromium'?await ctx.newCDPSession(p):null;
    const peer=alternative==='conflict'?await page():null;
    let blocker;
    if(hold){
      blocker=await ctx.newPage();
      await blocker.goto(target+'block');
      report.held=await blocker.evaluate(async()=>{
        const dbs=await indexedDB.databases();
        window.holding=true;
        const db=await Promise.all(dbs.map(e=>new Promise((yes,no)=>{
          const r=indexedDB.open(e.name);
          r.onsuccess=()=>yes(r.result);r.onerror=()=>no(r.error)
        })));
        for(const d of db){
          if(!d.objectStoreNames.length)continue;
          const tx=d.transaction(Array.from(d.objectStoreNames),'readwrite'),store=tx.objectStore(d.objectStoreNames[0]);
          const finish=performance.now()+8500;
          function hold(){if(window.holding&&performance.now()<finish)store.get('test').onsuccess=hold}
          tx.oncomplete=()=>d.close();
          hold();
        }
        return db.length;
      });
      assert(report.held>0);
    }
    await write(p,interrupted);
    if(alternative==='quota'){
      const warn=p.locator('.pending-edit');
      await warn.waitFor();
      assert.match(await warn.innerText(),/Keine Zwischenkopie/);
      await warn.getByRole('button',{name:'Hinweis schließen'}).click();
      assert.equal(await warn.count(),0);
      // The independent primary transaction should still be able to commit.
      await p.waitForTimeout(1000);
      report.quotaNotice=true;
    }
    if(session){
      const crash=p.waitForEvent('crash');
      session.send('Page.crash').catch(()=>{});
      await crash;
      report.interruption='Page.crash';
    }else{
      await p.close();
      report.interruption='Tab closed';
    }
    if(hold){
      const staged=await blocker.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes(':pending:v1:')));
      assert.equal(staged.length,1);
      if(peer)await write(peer,other);
      await blocker.evaluate(()=>window.holding=false);
      await blocker.close();
    }
    if(alternative==='no-locks'){
      const early=await page();
      const info=early.locator('.pending-edit');
      await info.waitFor();
      assert.match(await info.innerText(),/30 Sekunden/);
      assert.equal(await early.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes(':pending:v1:')).length),1);
      await early.close();
      // Advance the clock only in the isolated test profile to exercise expiry.
      expired=true;
      report.gracePeriod=true;
    }
    if(peer){
      // Let B finish writing its own version, without touching A's abandoned slot.
      await peer.waitForFunction(([a,b])=>{
        const values=Object.keys(localStorage).filter(k=>k.includes(':pending:v1:')).map(k=>localStorage.getItem(k));
        return values.length===1&&values[0].includes(a)&&!values[0].includes(b);
      },[interrupted,other]);
      await peer.waitForTimeout(1100);
      await peer.close();
    }
    const q=await page(),mark=peer?other:interrupted;
    if(peer){
      const box=q.locator('.pending-edit').filter({hasText:'separat'});
      await box.waitFor();
      const [copy]=await Promise.all([q.waitForEvent('download'),box.getByRole('button',{name:'Zwischenstand als JSON sichern'}).click()]);
      const data=JSON.stringify(JSON.parse(fs.readFileSync(await copy.path(),'utf8')));
      assert(data.includes(interrupted)&&!data.includes(other));
      report.separate=true;
      const remove=box.getByRole('button',{name:'Zwischenstand verwerfen'});
      q.removeAllListeners('dialog');
      q.once('dialog',d=>d.dismiss());await remove.click();assert.equal(await box.count(),1);
      q.once('dialog',d=>d.accept());await remove.click();assert.equal(await box.count(),0);
      await q.reload();await q.waitForTimeout(500);
      assert.equal(await box.count(),0);
      assert.equal(await q.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes(':pending:v1:')).length),0);
      report.discard=true;
    }else if(hold){
      const message=q.locator('.pending-edit');
      await message.waitFor();
      assert.match(await message.innerText(),/wiederhergestellt/);
      assert.equal(await q.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes(':pending:v1:')).length),0);
      await message.getByRole('button',{name:'Hinweis schließen'}).click();
      assert.equal(await message.count(),0);
      await q.reload();await q.waitForTimeout(380);
      assert.equal(await message.count(),0);
    }
    {
      const [a,c]=buttons;
      await q.click(a);
      const [d]=await Promise.all([q.waitForEvent('download'),q.click(c)]);
      const out=fs.readFileSync(await d.path(),'utf8');
      report.exportContains=JSON.stringify(JSON.parse(out.replace(/^\uFEFF/,''))).includes(mark);
      if(peer)assert(!out.includes(interrupted));
      report.retained=report.exportContains;
    }
    assert(report.retained,'Letzte Änderung fehlt');
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify(report));
  }finally{await ctx.close()}
}
(async()=>{
  const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try{
    if(process.argv.includes('--conflict')){
      await check(b,true,'conflict');
    }else if(process.argv.includes('--fallback')){
      await check(b,false,'quota');
      await check(b,true,'no-locks');
    }else{
      await check(b,false);
      await check(b,true);
    }
  }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
