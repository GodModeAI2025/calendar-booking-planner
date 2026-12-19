// Playwright. Isolierte Browserkontexte, ausschließlich synthetische Daten.
const assert=require('node:assert/strict'),pw=require('playwright'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{pathToFileURL}=require('node:url')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'offline-test-')),src=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8'),file=path.join(dir,'index.html'),url=pathToFileURL(file).href
const errors=[],requests=[]
const hooks='dbSet,state,parseIcsText,mergeWorkspace,acceptVote,invitation,getWinningSlot,compressJson,mergeVotePayload,attach:wireDc,packet,persist,exportIcs'
const cut=src.lastIndexOf('})();',src.indexOf('// Native Schaltflächen')-1)
assert.ok(cut>0)
fs.writeFileSync(file,src.slice(0,cut)+'\nwindow.testApi={'+hooks+'};\n'+src.slice(cut))
async function main(engine){
 const browser=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM_PATH}:{})
 async function page(profile='',context){
  const c=context||await browser.newContext({offline:engine==='chromium'&&profile!=='rtc',timezoneId:'Europe/Berlin'})
  await c.route(/^https?:/,r=>r.abort())
  const p=await c.newPage();p.setDefaultTimeout(12000)
  p.on('pageerror',e=>errors.push(String(e)))
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
  p.on('dialog',d=>d.dismiss())
  if(['draft','chrome','both'].includes(profile))await p.addInitScript(mode=>{
    // Testdoubles für die beiden Plattformprofile, niemals in der Anwendung
    window.registered=[]
    if(mode!=='chrome')Object.defineProperty(window,'toolManager',{value:{registerTool:t=>registered.push(['draft',t])}})
    if(mode!=='draft')Object.defineProperty(document,'modelContext',{value:{registerTool:t=>registered.push(['chrome',t])}})
  },profile)
  await p.goto(url);await p.waitForTimeout(150)
  assert.ok(await p.evaluate(()=>!!window.testApi),errors.join('\n'))
  return p
 }
 try{
 const p=await page(),click=s=>p.locator(s).click(),fill=(s,v)=>p.locator(s).fill(v),val=s=>p.inputValue(s),txt=s=>p.locator(s).textContent()
 for(const width of [320,390,768,1280]){
  await p.setViewportSize({width,height:860});await p.emulateMedia({colorScheme:width%3?'dark':'light'})
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Breite '+width)
 }
 await p.keyboard.press('Tab');assert.notEqual(await p.evaluate(()=>document.activeElement.tagName),'BODY')
 for(const profile of ['both','draft','chrome']){
  const t=await page(profile),results=await t.evaluate(async()=>{
    let data=[]
    for(const [kind,x] of registered){
      const schema=(kind==='draft'?x.naturalLanguageProperties:x).inputSchema
      data.push([kind,x.name,schema.type,await x.execute({json:'{"demo":1}'})])
    }
    return data
  })
  assert.equal(results.length,1)
  assert.equal(new Set(results.map(r=>r[1])).size,results.length)
  for(const [kind,name,type,result] of results){
   assert.equal(type,'object');assert.equal(kind,profile==='chrome'?'chrome':'draft')
   assert.ok(result&&Object.values(result).every(v=>['number','boolean'].includes(typeof v)),name)
  }
  await t.context().close()
 }
 await p.emulateMedia({colorScheme:'light'})
 await p.setViewportSize({width:320,height:840})
 assert.ok(await p.evaluate(()=>{
   const grid=document.querySelector('.month-grid,.cal-grid')
   return grid.scrollWidth<=grid.clientWidth+1&&grid.parentElement.scrollWidth>grid.parentElement.clientWidth
 }))
 await p.setViewportSize({width:1280,height:840})
 for(const view of ['month','week','day','poll'])await click('[data-view='+view+']')
 const data=await p.evaluate(async()=>{
  const a=testApi,{state:s}=a,p=s.poll
  const events=a.parseIcsText('BEGIN:VEVENT\nUID:a\nDTSTART:20260329T003000Z\nDTEND:20260329T013000Z\nSUMMARY:Ä\nEND:VEVENT\nBEGIN:VEVENT\nUID:b\nSUMMARY:D\nDTSTART;VALUE=DATE:20260601\nDTEND;VALUE=DATE:20260603\nEND:VEVENT')
  a.mergeWorkspace({events});a.mergeWorkspace({events})
  p.hiddenVotes=true;p.votes=[];const key=p.slots[0].id
  const v={pollId:p.id,vote:{id:'v',name:'PRIVATE',choices:{[key]:'maybe'},updatedAt:'2026-03-01'}}
  a.acceptVote(v);v.vote={...v.vote,choices:{[key]:'yes'},updatedAt:'2026-03-02'}
  await a.mergeVotePayload(await a.compressJson(v))
  return [events[0].start,events[0].end,events[1].allDay,events[1].endDate,s.events.filter(x=>x.id==='a').length,p.votes.length,p.votes[0].choices[key],a.invitation().votes.length]
 })
 assert.deepEqual(data,['01:30','03:30',true,'2026-06-03',1,1,'yes',0])
 const downloaded=p.waitForEvent('download');await p.evaluate(()=>testApi.exportIcs())
 assert.match(fs.readFileSync(await (await downloaded).path(),'utf8'),/DTEND;VALUE=DATE:20260603/)
 const token=await p.evaluate(()=>testApi.compressJson({poll:testApi.invitation()}))
 const q=await page();await q.goto(url+'#poll='+token);await q.reload();await q.waitForSelector('#btnAddVoter')
 assert.deepEqual(await q.evaluate(()=>[testApi.state.events.length,testApi.state.poll.votes.length]),[0,0])

 const target=await p.evaluate(()=>{
  const {poll}=testApi.state
  poll.votes[0].choices=Object.fromEntries(poll.slots.map(sl=>[sl.id,'yes']))
  return poll.slots[1].id
 })
 await click('#btnRevealVotes');await p.selectOption('#tie',target)
 const win=p.waitForEvent('download');await click('#btnExportWinnerIcs')
 const event=fs.readFileSync(await (await win).path(),'utf8')
 assert.equal((event.match(/BEGIN:VEVENT/g)||[]).length,1)
 assert.ok(event.includes('UID:'+target+'-'))
 await click('#btnBookWinner');await click('[data-view=poll]');await click('#btnBookWinner')
 assert.equal(await p.evaluate(()=>testApi.state.events.filter(x=>x.pollId).length),1)
 if(engine==='chromium'){
  const host=await page('rtc'),guest=await page('rtc')
  const connect=async()=>{
   for(const [p,init] of [[host,true],[guest,false]])await p.evaluate(init=>{
    const pc=window.peer=new RTCPeerConnection({iceServers:[]})
    const attach=ch=>{window.link=ch;window.packets=[];ch.addEventListener('message',e=>packets.push(e.data));testApi.attach(ch,!init)}
    if(init)attach(pc.createDataChannel('offline'));else pc.ondatachannel=e=>attach(e.channel)
    window.negotiate=async desc=>{
     if(desc)await pc.setRemoteDescription(desc)
     await pc.setLocalDescription(desc?await pc.createAnswer():await pc.createOffer())
     if(pc.iceGatheringState!=='complete')await new Promise(r=>pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')r()})
     return pc.localDescription.toJSON()
    }
   },init)
   const offer=await host.evaluate(()=>negotiate()),answer=await guest.evaluate(d=>negotiate(d),offer)
   await host.evaluate(d=>peer.setRemoteDescription(d),answer)
   for(const p of [host,guest])await p.waitForFunction(()=>window.link?.readyState==='open')
  }
  await host.evaluate(()=>{testApi.state.poll.hiddenVotes=true;testApi.state.events[0].title='SECRET';testApi.state.poll.votes[0].name='SECRET'})
  await connect()
  await host.evaluate(()=>link.send('{'))
  await host.waitForTimeout(140)
  assert.doesNotMatch(await guest.evaluate(()=>packets.join('')),/SECRET|events/)
  await guest.fill('#voterName','Test');await guest.click('#btnAddVoter')
  await host.waitForFunction(()=>testApi.state.poll.votes.some(x=>x.name==='Test'))
  await host.evaluate(()=>link.close());await guest.waitForFunction(()=>link.readyState==='closed')
  for(const p of [host,guest])await p.evaluate(()=>peer.close())
  await connect()
  await guest.waitForFunction(()=>packets.length>0)
  for(const p of [host,guest])await p.evaluate(()=>peer.close())
 }

 // Testdoubles for both storage backends, scoped to this temporary page.
 const denied=await page()
 await denied.evaluate(async()=>{
   const fail=()=>{throw new DOMException('Test','QuotaExceededError')}
   IDBDatabase.prototype.transaction=fail
   Storage.prototype.setItem=fail
   await testApi.dbSet("workspace",{})
 })
 assert.ok(await denied.isVisible('#writeProblem'))
 assert.doesNotMatch(await denied.locator('body').innerText(),/Lokal gespeichert/)
 await denied.context().close()
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
 console.log(engine,'OK')
 }finally{await browser.close()}
}
;(async()=>{try{for(const engine of (process.argv.slice(2).length?process.argv.slice(2):['chromium','webkit']))await main(engine)}finally{fs.rmSync(dir,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exitCode=1})
