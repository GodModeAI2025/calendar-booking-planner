// Playwright. Isolierte Browserkontexte, ausschließlich synthetische Daten.
const assert=require('node:assert/strict'),pw=require('playwright'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{pathToFileURL}=require('node:url')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'offline-test-')),src=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8'),file=path.join(dir,'index.html'),url=pathToFileURL(file).href
const errors=[],requests=[]
const hooks='renderPoll,dbSet,state,parseIcsText,mergeWorkspace,acceptVote,invitation,getWinningSlot,compressJson,mergeVotePayload,attach:wireDc,packet,persist,exportIcs'
const cut=src.lastIndexOf('})();',src.indexOf('// Native Schaltflächen')-1)
assert.ok(cut>0)
fs.writeFileSync(file,src.slice(0,cut)+'\nwindow.testApi={'+hooks+'};\n'+src.slice(cut))
async function twoWindows(browser,localFile,source,action){
 for(const web of [false,true]){
  const context=await browser.newContext({viewport:{width:1280,height:940}})
  try{
   const target=web?'https://offline.invalid/example/index.html':localFile
   await context.route(/^https?:/,route=>route.request().url().split('?')[0]===target?route.fulfill({contentType:'text/html',body:source}):route.abort())
   const a=await context.newPage(),b=await context.newPage()
   for(const p of [a,b]){
    p.setDefaultTimeout(5800)
    p.on('dialog',d=>d.accept())
    await p.goto(target);await p.waitForTimeout(325)
   }
   const token='Synchronprobe841'
   const [menu,control]=await action(a,b,token)
   await b.bringToFront()
   await b.waitForFunction(t=>document.body.innerText.includes(t)||[...document.querySelectorAll('input,textarea')].some(e=>e.value===t),token)
   if(control==='#btnExpMd')await b.locator('[data-rec]').filter({hasText:token}).click()
   if(menu)await b.click(menu)
   const [file]=await Promise.all([b.waitForEvent('download'),b.click(control)])
   const data=fs.readFileSync(await file.path(),'utf8')
   assert.ok(data.includes(token),'Empfangener Inhalt fehlt im Export')
   if(control==='#io-exp')assert.doesNotMatch(data,/secretNote|secretIniBonus|SL-Detail/)
   console.log(web?'Gemeinsamer Testursprung OK':'Lokale Datei OK')
  }finally{await context.close()}
 }
}

const fileAction=async(a,b,token)=>{
  await a.click('#btnNewEvent');await a.fill('#evTitle',token);await a.click('#eventForm [type=submit]')
  await b.bringToFront()
  await b.waitForFunction(t=>document.body.innerText.includes(t),token)
  await a.click('[data-view=poll]');await a.check('#chkHiddenVotes')
  await a.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async url=>window.copiedUrl=url}}))
  await a.click('#btnSharePoll')
  await a.waitForFunction(()=>window.copiedUrl)
  const guest=await a.context().newPage()
  guest.setDefaultTimeout(5800)
  await guest.goto(await a.evaluate(()=>window.copiedUrl))
  const backup=async tab=>{
   await tab.bringToFront()
   await tab.click('#btnIO')
   const [file]=await Promise.all([tab.waitForEvent('download'),tab.click('#btnExportJson')])
   const data=JSON.parse(fs.readFileSync(await file.path(),'utf8'))
   await tab.keyboard.press('Escape')
   return data
  }
  await guest.fill('#voterName','GastB')
  const sid=await guest.locator('[data-draft-slot]').first().getAttribute('data-draft-slot')
  await guest.click('#btnAddVoter')
  await a.bringToFront()
  await a.waitForFunction(()=>document.querySelector('#pollTableWrap').innerText.includes('GastB'))
  const extract=data=>{
   assert.ok(data.poll.hiddenVotes)
   const rows=data.poll.votes.filter(v=>v.name==='GastB')
   assert.equal(rows.length,1)
   return rows[0]
  }
  const first=extract(await backup(a))
  assert.equal(first.choices[sid],'yes')
  assert.ok(first.participantId)
  assert.equal(await guest.locator('#pollTableWrap tbody tr').count(),0)
  assert.ok(!(await guest.innerText('body')).includes(token))
  await guest.locator('[data-draft-slot]').first().click()
  await guest.click('#btnAddVoter')
  await a.bringToFront();await a.waitForTimeout(1800)
  const second=extract(await backup(a))
  assert.equal(second.choices[sid],'maybe')
  assert.equal(second.participantId,first.participantId)
  assert.equal(second.id,first.id)
  await a.reload()
  await a.waitForTimeout(400)
  assert.deepEqual(extract(await backup(a)),second)
  assert.deepEqual(extract(await backup(b)),second)
  await guest.close()
  return ['#btnIO','#btnExportJson']
}
async function checkVoteCode(page,engine){
 const host=await page(),guest=await page()
 try{
  await host.click('[data-view=poll]')
  const input=host.locator('#voteCodeInput'),action=host.getByRole('button',{name:'Antwort übernehmen',exact:true})
  for(const width of [320,390,768,820,1024,1360]){
   await host.setViewportSize({width,height:840})
   for(const px of [12.5,16.875,20]){
    const measures=await action.evaluate((btn,px)=>{
     btn.style.fontSize=px+'px'
     const field=document.querySelector('#voteCodeInput').getBoundingClientRect()
     const r=new Range();r.selectNodeContents(btn)
     const box=btn.getBoundingClientRect()
     return box.height>=44&&field.bottom<=box.top&&document.documentElement.scrollWidth<=innerWidth+1&&
      [...r.getClientRects()].every(x=>x.left>=box.left&&x.right<=box.right&&x.top>=box.top&&x.bottom<=box.bottom)
    },px)
    assert.ok(measures,'Antwort übernehmen bei '+width+' px und '+px+' px Schrift')
   }
  }
  await host.setViewportSize({width:820,height:840})
  await guest.setViewportSize({width:320,height:840})
  const slots=[['2030-12-31','10:00'],['2031-01-01','10:00'],['2031-12-31','10:00'],['2031-12-31','11:30']]
  const ids=[]
  for(const [date,end] of slots){
   await host.fill('#newSlotDate',date)
   await host.fill('#newSlotStart','09:30');await host.fill('#newSlotEnd',end)
   await host.click('#btnAddSlot')
   const text=date.split('-').reverse().join('.')+' 09:30–'+end
   const target=host.getByRole('button',{name:text+' ✓ Ja',exact:true})
   await target.waitFor()
   ids.push(await target.getAttribute('data-draft-slot'))
  }
  assert.equal(new Set(ids).size,4)
  // Nur die Zwischenablage wird im Test ersetzt. Der Gast nutzt den echten Einladungslink.
  const link=async(tab,selector)=>{
   await tab.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async u=>window.sentLink=u}}))
   await tab.click(selector);await tab.waitForFunction(()=>window.sentLink)
   return tab.evaluate(()=>window.sentLink)
  }
  await guest.goto('about:blank')
  await guest.goto(await link(host,'#btnSharePoll'))
  for(const [i,[date,end]] of slots.entries()){
   const text=date.split('-').reverse().join('.')+' 09:30–'+end
   const target=guest.getByRole('button',{name:text+' ✓ Ja',exact:true})
   assert.equal(await target.getAttribute('data-draft-slot'),ids[i])
   if(i===0||i===2)await target.press('Space')
   if(i===2)await guest.keyboard.press('Enter')
   assert.equal(await guest.locator('[data-draft-slot="'+ids[i]+'"]').evaluate(b=>b===document.activeElement),i===0||i===2)
  }
  await guest.fill('#voterName','Jahreswechsel')
  const response=await link(guest,'#btnCopyVoteLink')
  assert.match(response,/#vote=/)
  await input.fill('ungueltig');await input.press(engine==='webkit'?'Alt+Tab':'Tab')
  assert.ok(await action.evaluate(el=>el===document.activeElement))
  await host.keyboard.press('Enter')
  await host.waitForFunction(()=>document.body.innerText.includes('Ungültiger Antwort-Code'))
  assert.equal(await input.inputValue(),'ungueltig')
  for(const value of [response,response.split('#vote=')[1]]){
   await input.fill(value);await action.press('Enter')
   await host.waitForFunction(()=>document.querySelector('#voteCodeInput').value==='')
  }
  await host.reload()
  await host.waitForFunction(()=>testApi.state.poll?.votes)
  const votes=await host.evaluate(()=>testApi.state.poll.votes.filter(v=>v.name==='Jahreswechsel'))
  assert.equal(votes.length,1)
  assert.deepEqual(ids.map(id=>votes[0].choices[id]),['maybe','yes','no','yes'])
  console.log('Antwort, Jahreswechsel und gleichzeitiger Beginn OK')
 }finally{await guest.context().close();await host.context().close()}
}
async function filterFocus(browser,engine,url,source,width,web){
 const context=await browser.newContext({viewport:{width,height:860},timezoneId:'Europe/Berlin'})
 const log={engine,width,web}
 try{
  const target=web?'https://offline.invalid/calendar/index.html':url
  await context.route(/^https?:/,r=>r.request().url()===target?r.fulfill({contentType:'text/html',body:source}):r.abort())
  const a=await context.newPage(),b=await context.newPage()
  const key=engine==='webkit'?'Alt+Tab':'Tab'
  for(const p of [a,b]){
   p.setDefaultTimeout(5800)
   await p.goto(target)
   await p.waitForSelector('.month-grid')
  }
  await b.focus('[data-view=month]');await b.keyboard.press(key);await b.keyboard.press('Enter')
  await b.waitForSelector('.week-wrap')
  const selected=()=>b.evaluate(()=>document.activeElement.dataset.cat||document.activeElement.id||document.activeElement.tagName)
  const nav=async()=>{
   await b.focus('#btnToday')
   for(const expected of ['btnNext','meeting','workshop','focus','resource']){
    await b.keyboard.press(key)
    assert.equal(await selected(),expected)
   }
  }
  await nav()
  const location=()=>b.evaluate(()=>{
   const week=document.querySelector('.week-wrap')
   return [scrollX,scrollY,week.scrollLeft,week.scrollTop]
  })
  await b.evaluate(()=>{const w=document.querySelector('.week-wrap');w.scrollTop=94;w.scrollLeft=110})
  const start=await location()
  log.enterMs=Math.round(await b.evaluate(()=>performance.now()))
  await b.waitForTimeout(1100)
  log.first=await selected();log.scroll=JSON.stringify(start)===JSON.stringify(await location())
  await b.keyboard.press(key);log.next=await selected()
  await nav()
  await a.click('#btnNewEvent');await a.fill('#evTitle','Paralleltest Filter')
  await a.click('#eventForm [type=submit]');await a.waitForSelector('#eventDialog',{state:'hidden'})
  await b.bringToFront()
  await b.locator('.week-slot [data-ev]').filter({hasText:'Paralleltest Filter'}).waitFor({state:'attached'})
  await b.waitForTimeout(900)
  log.changed=await selected()
  await b.keyboard.press(key);log.after=await selected()
  {
   assert.equal(log.first,'resource',JSON.stringify(log));assert.ok(log.scroll)
   assert.equal(log.next,'private');assert.equal(log.changed,'resource');assert.equal(log.after,'private')
   await b.keyboard.press('Enter')
   assert.equal(await selected(),'private')
   assert.equal(await b.getAttribute('[data-cat=private]','aria-pressed'),'false')
  }
  return log
 }finally{await context.close()}
}
async function parallelFocus(browser,engine,url,width){
 const context=await browser.newContext({viewport:{width,height:840},colorScheme:width===320?'dark':'light',timezoneId:'Europe/Berlin'})
 const log=[]
 try{
  await context.route(/^https?:/,r=>r.abort())
  const a=await context.newPage(),b=await context.newPage()
  const key=engine==='webkit'?'Alt+Tab':'Tab'
  for(const t of [a,b]){
   t.on('dialog',d=>d.accept())
   t.setDefaultTimeout(5800)
   await t.clock.setFixedTime(new Date('2026-12-17T10:00:00+01:00'))
   await t.goto(url)
   await t.waitForSelector('.month-grid')
   await t.focus('[data-view=month]')
   await t.keyboard.press(key)
   assert.ok(await t.evaluate(()=>document.activeElement.dataset.view==='week'))
   await t.keyboard.press('Enter')
   await t.waitForSelector('.week-wrap')
  }
  const slot=(day,hour)=>'.week-slot[data-date="2026-12-'+day+'"][data-hour="'+hour+'"]'
  const first=slot(14,'all')+' [data-add-hour]',next=slot(15,'all')+' [data-add-hour]'
  const occupied=slot(19,'23'),event=occupied+' [data-ev]'
  const focus=async(selector)=>{
   await b.bringToFront()
   if(selector===first){
    await b.focus('#btnToday')
    for(let i=0;i<15&&!await active(selector);i++)await b.keyboard.press(key)
   }else{
    await b.locator(occupied+' [data-add-hour]').focus()
    await b.keyboard.press('Shift+'+key)
   }
   assert.ok(await active(selector),'Tastatureinstieg '+selector)
  }
  const active=selector=>b.evaluate(sel=>document.activeElement.matches(sel),selector)
  const save=async(title)=>{
   await a.fill('#evTitle',title)
   await a.click('#eventForm [type=submit]')
   await a.waitForSelector('#eventDialog',{state:'hidden'})
  }
  const start=async selector=>{
   await focus(selector)
   await b.keyboard.press('Enter')
   await b.fill('#evTitle','Unsaved-B')
  }
  const finish=async(action,selector)=>{
   await b.bringToFront();await b.waitForTimeout(1700)
   assert.ok(await active('#evTitle'))
   assert.equal(await b.inputValue('#evTitle'),'Unsaved-B')
   if(action==='Escape')await b.keyboard.press('Escape')
   else await b.getByRole('button',{name:action,exact:true}).press('Enter')
   await b.waitForSelector('#eventDialog',{state:'hidden'})
   await b.waitForTimeout(150)
   const result=await b.evaluate(sel=>{
    const el=document.activeElement,slot=el.closest('.week-slot')
    if(!slot)return {focus:el.tagName}
    const rail=document.querySelector('.week-wrap'),box=rail.getBoundingClientRect()
    const pos=[...document.querySelectorAll('.week-slot')].indexOf(slot)
    const head=document.querySelectorAll('.week-head')[pos%7+1].getBoundingClientRect()
    const time=document.querySelectorAll('.week-time')[Math.floor(pos/7)].getBoundingClientRect()
    const rect=el.getBoundingClientRect()
    return {focus:el.matches(sel),visible:el.matches(':focus-visible')&&rect.left>=time.right-1&&rect.right<=box.left+rail.clientWidth+1&&rect.top>=head.bottom-1&&rect.bottom<=Math.min(innerHeight,box.top+rail.clientHeight)+1&&head.left>=time.right-1&&head.right<=box.left+rail.clientWidth+1}
   },selector)
   log.push({action,selector,...result})
   assert.equal(result.focus,true,JSON.stringify(log))
   assert.ok(result.visible,JSON.stringify(log))
   assert.ok(!(await b.innerText('#calendarBody')).includes('Unsaved-B'))
   if(selector===first){
    await b.keyboard.press(key)
    assert.ok(await active(next),'Dienstag ist der nächste Tabstopp')
   }
  }
  await b.waitForTimeout(1000)
  await start(first);await finish('Escape',first)
  await start(first)
  await a.click(occupied+' [data-add-hour]');await save('Parallel-A')
  await finish('Escape',first)
  await b.waitForSelector(event)
  await start(event)
  await a.click(event);await save('Fassung-A')
  await finish('Abbrechen',event)
  assert.ok((await b.innerText(event)).includes('Fassung-A'))
  await start(event)
  await a.click(event);await a.click('#btnDelEvent')
  await finish('Schließen',occupied+' [data-add-hour]')
  assert.equal(await b.locator(event).count(),0)
  return log
 }finally{await context.close()}
}

async function main(engine){
 const browser=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM_PATH}:{})
 async function page(profile='',context){
  const c=context||await browser.newContext({offline:engine==='chromium'&&profile!=='rtc',timezoneId:'Europe/Berlin'})
  await c.route(/^https?:/,r=>r.abort())
  const p=await c.newPage();p.setDefaultTimeout(12000)
  p.on('pageerror',e=>errors.push(String(e)))
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
  p.on('dialog',d=>d.dismiss())
  if(profile==='absent')await p.addInitScript(()=>{
    Object.defineProperty(window,'toolManager',{value:undefined})
    Object.defineProperty(document,'modelContext',{value:undefined})
  })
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
 for(const width of [1360,390])for(const web of [false,true])await filterFocus(browser,engine,url,src,width,web)
 await checkVoteCode(page,engine)
 await twoWindows(browser,url,src,fileAction)
 for(const width of [320,390])await parallelFocus(browser,engine,url,width)
 if(engine==='chromium'){
  const leader=await page('rtc'),visitor=await page('rtc')

  for(const tab of [leader,visitor]){
   await tab.setViewportSize({width:320,height:820})
   await tab.click('#btnCollab');await tab.fill('#stunInput','')
   assert.match(await tab.textContent('#rtcProgress'),/Nicht verbunden/)
   assert.ok(await tab.isDisabled('#rtcDisconnect'))
  }
  await visitor.fill('#sdpRemote','{}');await visitor.click('#btnRtcGuest')
  await visitor.waitForFunction(()=>document.querySelector('#rtcProgress').textContent.includes('vollständige Angebot'))
  for(let i=0;i<2;i++){
   await leader.click('#btnRtcHost');await leader.waitForFunction(()=>document.querySelector('#rtcProgress').textContent.startsWith('Angebot bereit'))
   await visitor.fill('#sdpRemote',await leader.inputValue('#sdpLocal'))
   await visitor.click('#btnRtcGuest');await visitor.waitForFunction(()=>document.querySelector('#rtcProgress').textContent.startsWith('Antwort bereit'))
   await leader.fill('#sdpRemote',await visitor.inputValue('#sdpLocal'));await leader.click('#btnRtcAccept')
   for(const tab of [leader,visitor]){
    await tab.waitForFunction(()=>document.querySelector('#rtcProgress').textContent.startsWith('Nachrichtenkanal offen'))
    assert.equal(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true)
   }
   await leader.click('#rtcDisconnect')
   for(const tab of [leader,visitor])await tab.waitForFunction(()=>document.querySelector('#rtcProgress').textContent.startsWith('Nicht verbunden'))
  }
  await visitor.context().close();await leader.context().close()
 }
 const p=await page(),click=s=>p.locator(s).click(),fill=(s,v)=>p.locator(s).fill(v),val=s=>p.inputValue(s),txt=s=>p.locator(s).textContent()
 const actionPage=await page()
 for(const width of [320,1366]){
  await actionPage.setViewportSize({width,height:820})
  await actionPage.click('[data-view=week]')
  const card=actionPage.locator('.week-slot [data-ev]').first()
  assert.match(await card.ariaSnapshot(),/button .*Termin bearbeiten/)
  assert.equal(await card.locator('button').count(),0)
  await card.evaluate(el=>{el.activations=0;if(!el.counted)el.addEventListener('click',()=>el.activations++);el.counted=true})
  for(const key of ['Enter','Space']){
   await card.focus();await actionPage.keyboard.press('Shift+Tab');await actionPage.keyboard.press('Tab')
   assert.ok(await card.evaluate(el=>document.activeElement===el))
   await actionPage.keyboard.press(key)
   await actionPage.waitForSelector('dialog[open]')
   assert.ok((await card.getAttribute('aria-label')).includes(await actionPage.inputValue('#evTitle')))
   await actionPage.keyboard.press('Escape');await actionPage.waitForFunction(()=>!document.querySelector('dialog[open]'))
   assert.ok(await card.evaluate(el=>document.activeElement===el))
  }
  assert.equal(await card.evaluate(el=>el.activations),2)
 }
 await actionPage.context().close()
 const additional=await page()
 await additional.click('[data-view=week]')
 const addMore=additional.locator('[data-more-event]').first()
 const dayMore=await addMore.evaluate(el=>el.closest('.week-slot').dataset.date)
 await addMore.press('Enter')
 assert.equal(await additional.inputValue('#evDate'),dayMore)
 assert.equal(await additional.inputValue('#evTitle'),'')
 await additional.context().close()
 assert.match(await txt('#btnBookWinner'),/Gewählten Termin eintragen/)
 for(const width of [320,390,768,1280]){
  await p.setViewportSize({width,height:860});await p.emulateMedia({colorScheme:width%3?'dark':'light'})
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Breite '+width)
 }
 await p.keyboard.press('Tab');assert.notEqual(await p.evaluate(()=>document.activeElement.tagName),'BODY')
 const expected={"get_poll_summary": ["events", "slots"]}
 const absent=await page('absent')
 assert.equal(await absent.evaluate(()=>!!window.toolManager||!!document.modelContext),false)
 await absent.context().close()
 for(const profile of ['both','draft','chrome']){
  const t=await page(profile),results=await t.evaluate(async()=>{
    const data=[]
    for(const [kind,x] of registered){
      const props=kind==='draft'?x.naturalLanguageProperties:x
      const input=x.name==='check_json'?{json:'{"private":"SYNTHETIC_1729"}'}:{}
      const value=await x.execute(input)
      data.push({kind,name:x.name,props:JSON.parse(JSON.stringify(props)),value})
      if(x.name==='check_json'&&(await x.execute({json:'{'})).valid!==false)throw Error('JSON')
    }
    return data
  })
  assert.deepEqual(results.map(x=>x.name).sort(),Object.keys(expected).sort())
  for(const {kind,name,props,value} of results){
   assert.equal(kind,profile==='chrome'?'chrome':'draft')
   assert.ok(props.description.length)
   const {inputSchema:input,outputSchema:output}=props
   assert.equal(input.type,'object');assert.equal(input.additionalProperties,false)
   assert.deepEqual(input.required,name==='check_json'?['json']:[])
   assert.deepEqual(Object.keys(input.properties),input.required)
   assert.equal(output.type,'object');assert.equal(output.additionalProperties,false)
   assert.deepEqual(Object.keys(output.properties).sort(),[...expected[name]].sort())
   assert.deepEqual(output.required.sort(),[...expected[name]].sort())
   assert.deepEqual(Object.keys(value).sort(),[...expected[name]].sort())
   for(const key of expected[name]){
    const flag=key==='requested'||key==='valid'
    assert.equal(output.properties[key].type,flag?'boolean':'integer')
    if(flag)assert.equal(value[key],key==='valid')
    else assert.ok(Number.isSafeInteger(value[key])&&value[key]>=0)
   }
   assert.equal(props.annotations.readOnlyHint,!('requested' in value))
  }
  await t.context().close()
 }
 await p.emulateMedia({colorScheme:'light'})
 const narrow=await page()
 for(const width of [320,390]){
  await narrow.setViewportSize({width,height:800})
  for(const view of ["poll"]){
   await narrow.locator('[data-view="'+view+'"]').first().click()
   const region=narrow.locator('[role=region][aria-label*="horizontal"]:visible').first()
   await region.locator('td,th').first().waitFor({state:'attached'})
   await region.focus()
   await narrow.keyboard.press('ArrowRight')
   assert.ok(await region.evaluate(r=>r.clientWidth<=innerWidth&&r.scrollWidth>=r.clientWidth&&
     [...r.querySelectorAll('td,th')].every(c=>!c.offsetWidth||c.offsetWidth>=4*parseFloat(getComputedStyle(c).fontSize))&&
     document.documentElement.scrollWidth<=innerWidth+1))
  }
 }
 await narrow.setViewportSize({width:320,height:820})
 await narrow.click('[data-view=poll]')
 assert.ok(await narrow.evaluate(()=>{
   const btn=document.querySelector('#btnMergeVoteCode')
   btn.style.fontSize='20px'
   return btn.scrollWidth<=btn.clientWidth&&document.documentElement.scrollWidth<=innerWidth
 }))
 await narrow.context().close()
 await p.setViewportSize({width:320,height:840})
 assert.ok(await p.evaluate(()=>{
   const grid=document.querySelector('.month-grid,.cal-grid')
   return grid.scrollWidth<=grid.clientWidth+1&&grid.parentElement.scrollWidth<=grid.parentElement.clientWidth+1
 }))
 for(const width of [320,390,1366]){
  await p.setViewportSize({width,height:840})
  assert.ok(await p.evaluate(()=>document.querySelectorAll('.month-head')[6].getBoundingClientRect().right<=innerWidth))
  if(width<800){
   await p.locator('.month-cell:has(.date-dot) button').first().click()
   await p.locator('.day-list [data-ev]').first().click()
   assert.ok(await p.inputValue('#evTitle'));await p.keyboard.press('Escape');await p.click('[data-view=month]')
  }
 }
 if(engine==='chromium'){
  const first=await page(),second=await page('',first.context())
  for(const [t,name] of [[first,'Eins'],[second,'Zwei']]){
   t.removeAllListeners('dialog');t.on('dialog',d=>d.accept('2'))
   await t.click('#btnNewEvent');await t.fill('#evTitle','Parallel '+name)
  }
  const save=t=>t.click('#eventForm [type=submit]')
  await Promise.all([save(first),save(second)])
  for(const t of [first,second])await t.waitForFunction(()=>testApi.state.events.filter(x=>x.title.startsWith('Parallel ')).length===2)
  const id=await first.evaluate(()=>testApi.state.events.find(x=>x.title==='Parallel Eins').id)
  const edit=t=>t.locator('[data-ev="'+id+'"]').first().click()
  for(const t of [first,second])await edit(t)
  await first.fill('#evTitle','Eins A');await save(first)
  await second.fill('#evLoc','Ort B');await save(second)
  for(const t of [first,second]){
   await t.waitForFunction(()=>testApi.state.events.some(x=>x.title==='Eins A'&&x.location==='Ort B'));await edit(t)
  }
  await first.fill('#evTitle','Titel A');await save(first)
  await second.fill('#evTitle','Titel B');await save(second)
  for(const t of [first,second]){
   await t.waitForFunction(()=>testApi.state.events.some(x=>x.title==='Titel B'));await edit(t)
  }
  await first.click('#btnDelEvent');await first.waitForSelector('#eventDialog',{state:'hidden'})
  await second.fill('#evTitle','Veraltet');await save(second)
  await second.waitForSelector('#btnNewCopy')
  await first.reload();await first.waitForFunction(id=>testApi.state.deletedEvents.includes(id)&&!testApi.state.events.some(x=>x.id===id),id)
  await second.click('#btnNewCopy')
  await first.waitForFunction(id=>testApi.state.events.some(x=>x.id!==id&&x.title==='Veraltet'),id)
  await first.context().close()
 }
 await p.setViewportSize({width:1280,height:840})
 for(const view of ['month','week','day','poll'])await click('[data-view='+view+']')
 for(const width of [320,1360]){
  const context=await browser.newContext({hasTouch:true,viewport:{width,height:820},timezoneId:'Europe/Berlin'})
  const edit=await page('',context)
  const press=async sel=>width===320?edit.tap(sel):edit.click(sel)
  await edit.evaluate(()=>testApi.state.cursor=new Date(2026,11,31,12))
  await press('[data-view=week]')
  assert.equal(await edit.locator('.week-slot[tabindex]').count(),0)
  assert.equal(await edit.locator('.week-slot > button[data-add-hour]').count(),175)
  assert.equal(await edit.locator('.week-slot button button, .week-slot [role=button] button').count(),0)
  const bottom=edit.locator('.week-slot[data-hour="23"] [data-add-hour]').last()
  await bottom.focus()
  await bottom.evaluate(el=>el.scrollIntoView({block:'nearest',inline:'nearest'}))
  assert.ok(await bottom.evaluate(el=>{
   const rail=document.querySelector('.week-wrap').getBoundingClientRect()
   const time=Array.from(document.querySelectorAll('.week-time')).at(-1).getBoundingClientRect()
   const button=el.getBoundingClientRect()
   return time.left>=rail.left-1&&time.right<=button.left+1&&button.right<=rail.right+1&&button.bottom<=rail.bottom+1
  }),'Zeitspalte und letzte Schaltfläche beim Scrollen sichtbar')
  for(const hour of ['all','09','23']){
   const name='Termin am 31.12.2026 '+(hour==='all'?'ganztägig':'um '+hour+':00')+' anlegen'
   const target=edit.getByRole('button',{name,exact:true})
   assert.equal(await target.count(),1)
   for(const key of ['Enter','Space']){
    await target.press(key)
    assert.equal(await edit.inputValue('#evDate'),'2026-12-31')
    assert.equal(await edit.isChecked('#allDay'),hour==='all')
    if(hour!=='all')assert.equal(await edit.inputValue('#evStart'),hour+':00')
    await edit.keyboard.press('Escape')
    await edit.waitForFunction(()=>!document.querySelector('dialog[open]'))
    assert.ok(await target.evaluate(el=>el===document.activeElement))
   }
  }
  for(const [hour,day] of [['all',true],['23',false]]){
   await press('.week-slot[data-date="2026-12-31"][data-hour="'+hour+'"] > button[data-add-hour]')
   assert.equal(await edit.isChecked('#allDay'),day)
   assert.equal(await edit.inputValue('#evEnd'),'00:00')
   assert.equal(await edit.inputValue('#endDate'),'2027-01-01')
   await edit.fill('#evTitle','Wechsel '+hour);await press('#eventForm [type=submit]')
   await edit.waitForSelector('#eventDialog',{state:'hidden'})
  }
  const filled=edit.locator('.week-slot[data-date="2026-12-31"][data-hour="23"]')
  assert.equal(await filled.getByRole('button').count(),2)
  await filled.getByRole('button',{name:'Termin am 31.12.2026 um 23:00 anlegen',exact:true}).press('Space')
  assert.equal(await edit.inputValue('#evTitle'),'')
  assert.equal(await edit.inputValue('#evStart'),'23:00')
  await edit.keyboard.press('Escape')
  await filled.locator('[data-ev]').press('Enter')
  assert.equal(await edit.inputValue('#evTitle'),'Wechsel 23')
  await edit.keyboard.press('Escape')
  if(width===320){
   const key=engine==='webkit'?'Alt+Tab':'Tab'
   const targets=edit.locator('.week-slot :is([data-ev],[data-add-hour])')
   const count=await targets.count()
   await edit.locator('.week-wrap').focus()
   const checkFocus=async index=>{
    const visible=await edit.evaluate(index=>{
     const el=document.querySelectorAll('.week-slot :is([data-ev],[data-add-hour])')[index]
     if(document.activeElement!==el||!el.matches(':focus-visible'))return false
     const slot=el.closest('.week-slot'), viewport=document.querySelector('.week-wrap')
     const bounds=viewport.getBoundingClientRect(), corner=viewport.querySelector('.week-head').getBoundingClientRect()
     const cell=slot.getBoundingClientRect()
     return cell.left>=corner.right-1&&cell.right<=bounds.left+viewport.clientWidth+1&&
      cell.top>=corner.bottom-1&&cell.bottom<=bounds.top+viewport.clientHeight+1
    },index)
    assert.ok(visible,'Fokus im Wochenraster bei Ziel '+index)
   }
   for(let index=0;index<count;index++){
    await edit.keyboard.press(key)
    await checkFocus(index)
    if(index===3||index===count-1){
     await edit.keyboard.press('Enter')
     await edit.waitForSelector('#eventDialog[open]')
     await edit.keyboard.press('Escape')
     await edit.waitForSelector('#eventDialog',{state:'hidden'})
     await checkFocus(index)
    }
   }
   for(let index=count-2;index>=0;index--){
    await edit.keyboard.press('Shift+'+key)
    await checkFocus(index)
   }
  }
  await press('[data-view=day]')
  assert.match(await edit.innerText('#calendarBody'),/Wechsel all.*Wechsel 23/s)
  await edit.reload();await edit.waitForFunction(()=>testApi.state.events.filter(x=>x.title.startsWith('Wechsel')).length===2)
  await press('#btnIO')
  const download=async id=>{const wait=edit.waitForEvent('download');await press(id);return fs.readFileSync(await (await wait).path())}
  const ics=(await download('#btnExportIcs')).toString()
  assert.match(ics,/DTEND;VALUE=DATE:20270101/);assert.match(ics,/DTEND:20270101T000000/)
  const backup=await download('#btnExportJson')
  const fresh=await page('',await browser.newContext({timezoneId:'America/New_York'}))
  const imported=await fresh.evaluate(text=>testApi.parseIcsText(text).filter(e=>e.title.startsWith('Wechsel')),ics)
  assert.ok(imported.every(e=>e.date==='2026-12-31'&&e.endDate==='2027-01-01')&&imported.length===2)
  for(let i=0;i<2;i++){
   await fresh.click('#btnIO');await fresh.setInputFiles('#jsonFileInput',{name:'v.json',mimeType:'application/json',buffer:backup})
   await fresh.click('#btnMergeJson');await fresh.waitForSelector('#ioDialog',{state:'hidden'})
  }
  await fresh.reload();await fresh.waitForFunction(()=>testApi.state.events.filter(e=>e.title.startsWith('Wechsel')).length===2)
  assert.ok(await fresh.evaluate(()=>{
   const {state,mergeWorkspace}=testApi,copy=JSON.stringify(state)
   try{mergeWorkspace({events:[],poll:{...state.poll,slots:[{}]}});return false}catch{return copy===JSON.stringify(state)}
  }))
  await fresh.context().close();await context.close()
 }
 const choose=await page()
 await choose.setViewportSize({width:320,height:820})
 await choose.click('[data-view=poll]');await choose.selectOption('#tie','sl-2')
 const long='Planung, Äpfel; 🎵 und \\n '+ 'ÖÄÜ🎲'.repeat(38)
 const candidate=await choose.evaluate(title=>{
   const {poll,events}=structuredClone(testApi.state),winner=poll.slots[2]
   poll.title=title;poll.chosen=winner.id
   poll.votes.push({id:'extra',name:'Probe',choices:{'sl-2':'yes','sl-3':'yes'},updatedAt:new Date().toISOString()})
   events.push({...winner,title,id:winner.id+'-'+poll.id,pollId:poll.id,updatedAt:new Date().toISOString()})
   return {poll,events}
 },long)
 const apply=async choice=>{
  if(!await choose.isVisible('#btnMergeJson'))await choose.click('#btnIO')
  await choose.setInputFiles('#jsonFileInput',{name:'v.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(candidate))})
  await choose.click('#btnMergeJson')
  if(choice==='cancel'){
   await choose.waitForSelector('#pollChoice[open]');await choose.keyboard.press('Escape')
   await choose.waitForSelector('#pollChoice',{state:'detached'});return
  }
  if(choice)await choose.click('[data-choice='+choice+']')
  await choose.waitForSelector('#ioDialog',{state:'hidden'})
 }
 const current=()=>choose.evaluate(()=>{const {poll,events}=testApi.state;return [poll.title,poll.chosen,poll.votes.length,events.filter(e=>e.pollId).map(e=>[e.id,e.title])]})
 const prior=await current()
 await apply('cancel');assert.deepEqual(await current(),prior)
 await apply('local');assert.deepEqual(await current(),[prior[0],'sl-2',4,[]])
 await apply('local')
 assert.match(await choose.innerText('#toast'),/0 Änderungen/)
 await apply('file');await apply()
 await choose.reload();await choose.waitForFunction(()=>testApi.state.poll?.chosen==='sl-3')
 const chosen=[long,'sl-3',4,[[candidate.events.at(-1).id,long]]]
 assert.deepEqual(await current(),chosen)
 for(const operation of ['tie','delete']){
  const test=await page()
  const file=async(data,replace=false,choice='file')=>{
   if(!await test.isVisible('#btnMergeJson'))await test.click('#btnIO')
   await test.setInputFiles('#jsonFileInput',{name:'v.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
   await test.click(replace?'#btnReplaceJson':'#btnMergeJson')
   if(!replace&&choice)await test.click('#pollChoice [data-choice='+choice+']')
   await test.waitForSelector('#ioDialog',{state:'hidden'})
  }
  test.removeAllListeners('dialog')
  let accept=true
  test.on('dialog',d=>accept?d.accept():d.dismiss())
  await file(candidate,true)
  const snapshot=()=>test.evaluate(()=>structuredClone({events:testApi.state.events,poll:testApi.state.poll}))
  const initial=await snapshot()
  const edit=()=>operation==='tie'?test.selectOption('#tie','sl-2'):test.click('[data-del-slot="sl-3"]')
  await test.click('[data-view=poll]');accept=false;await edit()
  assert.deepEqual(await snapshot(),initial)
  accept=true;await edit();await test.waitForTimeout(330);await test.reload();await test.waitForTimeout(220)
  const changed=await snapshot()
  assert.equal(changed.poll.chosen,operation==='tie'?'sl-2':'')
  assert.equal(changed.events.length,initial.events.length)
  assert.ok(changed.events.some(e=>e.detachedFromPoll===candidate.poll.id))
  const legacy={events:initial.events,poll:structuredClone(changed.poll)}
  if(operation==='delete')legacy.poll.chosen='sl-3'
  for(const [a,b] of [[candidate,changed],[changed,candidate],[candidate,legacy],[legacy,candidate]]){
   await file(a,true);await file(b)
   const result=await snapshot()
   assert.equal(result.events.length,initial.events.length)
   assert.equal(result.poll.chosen,b===candidate?'sl-3':changed.poll.chosen)
   assert.equal(result.poll.votes.length,initial.poll.votes.length)
   const expected=b===candidate?initial:changed
   assert.deepEqual(result.poll.votes.map(v=>v.choices),expected.poll.votes.map(v=>v.choices))
   await test.reload();await test.waitForTimeout(260)
   await test.click('[data-view=poll]')
   const dl=test.waitForEvent('download')
   await test.click('#btnExportWinnerIcs')
   const text=fs.readFileSync(await (await dl).path(),'utf8')
   const slot=initial.poll.slots[b===candidate?2:1]
   assert.ok(text.includes('DTSTART:'+slot.date.replaceAll('-','')+'T'+slot.start.replace(':','')+'00'))
   await file(b,false,b===legacy?'file':null)
   assert.deepEqual(await snapshot(),result)
   assert.match(await test.innerText('#toast'),/0 Änderungen/)
  }
  if(operation==='delete'){
   const newer=structuredClone(changed)
   const removed=newer.poll.votes.pop()
   newer.poll.deletedVotes=[removed.id]
   newer.poll.votes[0].choices['sl-1']='no'
   newer.poll.votes[0].updatedAt='2098-01-01T10:00:00Z'
   newer.poll.hiddenVotes=true
   await file(newer,true);await file(candidate)
   const restored=await snapshot()
   assert.equal(restored.poll.hiddenVotes,true)
   assert.equal(restored.poll.votes.length,newer.poll.votes.length)
   assert.ok(!restored.poll.votes.some(v=>v.id===removed.id))
   assert.equal(restored.poll.votes[0].choices['sl-1'],'no')
   assert.equal(restored.poll.votes[0].choices['sl-3'],'yes')
   assert.deepEqual(await test.evaluate(()=>testApi.invitation().votes),[])
   const conflict=structuredClone(candidate)
   conflict.poll.votes[0].choices['sl-3']='no'
   await file(candidate,true);await file(conflict,false,'local')
   assert.equal((await snapshot()).poll.votes[0].choices['sl-3'],'yes')
   await file(conflict)
   assert.equal((await snapshot()).poll.votes[0].choices['sl-3'],'no')
   assert.match(await test.innerText('#toast'),/· 1 Änderung$/)
  }
  await test.context().close()
 }
 await choose.click('[data-view=poll]');await choose.emulateMedia({media:'print'})
 assert.equal(await choose.textContent('#pollViewTitle'),long)
 await choose.emulateMedia({media:'screen'})
 for(const id of ['btnExportWinnerIcs','btnExportIcs']){
  if(id==='btnExportIcs')await choose.click('#btnIO')
  const download=choose.waitForEvent('download');await choose.click('#'+id)
  const text=fs.readFileSync(await (await download).path(),'utf8')
  assert.ok(text.includes('\r\n ')&&text.split('\r\n').every(l=>Buffer.byteLength(l)<=75))
  assert.equal(await choose.evaluate(({text,long})=>testApi.parseIcsText(text).filter(e=>e.title===long).length,{text,long}),1)
 }
 await choose.context().close()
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

 const q2=await page();await q2.goto(url+'#poll='+token);await q2.reload()
 const answer=async tab=>{
  await tab.fill('#voterName','Gleich');await tab.click('#btnAddVoter')
  return tab.evaluate(()=>testApi.compressJson(testApi.packet()))
 }
 const one=await answer(q),two=await answer(q2)
 const merge=code=>p.evaluate(code=>testApi.mergeVotePayload('#vote='+code),code)
 await merge(one);await merge(two);await merge(two)
 const equal=()=>p.evaluate(()=>testApi.state.poll.votes.filter(v=>v.name==='Gleich'))
 assert.equal((await equal()).length,2)
 const before=(await equal())[0]
 await q.reload();await q.locator('[data-draft-slot]').first().click()
 const newer=await answer(q);await merge(newer);await merge(one)
 assert.equal((await equal()).length,2)
 assert.equal((await equal())[0].id,before.id)
 assert.notDeepEqual((await equal())[0].choices,before.choices)
 assert.doesNotMatch(JSON.stringify(await p.evaluate(()=>testApi.invitation())),/Gleich|participantId|deletedVotes/)
 await p.evaluate(()=>{testApi.state.poll.votes=testApi.state.poll.votes.filter(v=>v.name!=='Gleich')})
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
 assert.doesNotMatch(event,/PRIVATE/)
 await p.check('#includeNames')
 const names=p.waitForEvent('download');await click('#btnExportWinnerIcs')
 assert.match(fs.readFileSync(await (await names).path(),'utf8'),/PRIVATE/)
 await click('#btnBookWinner');await click('[data-view=poll]');await click('#btnBookWinner')
 assert.equal(await p.evaluate(()=>testApi.state.events.filter(x=>x.pollId).length),1)
 if(engine==='chromium'){
  const host=await page('rtc');let guest=await page('rtc')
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
  await guest.locator('[data-draft-slot]').first().click()
  await guest.click('#btnAddVoter')
  await host.waitForFunction(()=>testApi.state.poll.votes.find(v=>v.name==='Test')?.choices['sl-1']==='maybe')
  assert.equal(await host.evaluate(()=>testApi.state.poll.votes.filter(v=>v.name==='Test').length),1)
  for(const p of [host,guest])await p.evaluate(()=>peer.close())
  guest=await page('rtc');await connect()
  await guest.waitForFunction(()=>packets.length>0)
  await guest.fill('#voterName','Test');await guest.click('#btnAddVoter')
  await host.waitForFunction(()=>testApi.state.poll.votes.filter(v=>v.name==='Test').length===2)
  assert.doesNotMatch(await guest.evaluate(()=>packets.join('')),/SECRET|participantId|Test/)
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
 {
  const screen=await page()
  await screen.setViewportSize({width:320,height:800})
  await screen.click('[data-view=poll]')
  await screen.evaluate(()=>{
   const p=testApi.state.poll
   p.hiddenVotes=false
   p.votes.forEach(v=>v.name='Gleich')
   testApi.renderPoll()
  })
  const button=screen.locator('[data-cycle]').nth(3),key=await button.getAttribute('data-cycle')
  const text=await button.innerText()
  const name=await button.getAttribute('aria-label')
  assert.ok(name?.startsWith(text+' · Zeile 2 · Zeitfenster 1 · '))
  assert.match(name,/Antwort ändern$/)
  const target=screen.getByRole('button',{name,exact:true})
  assert.equal(await target.count(),1)
  const votes=()=>screen.evaluate(()=>testApi.state.poll.votes.map(v=>v.choices))
  const old=await votes()
  await target.press('Enter')
  await screen.waitForFunction(([key,txt])=>Array.from(document.querySelectorAll('[data-cycle]')).find(el=>el.dataset.cycle===key)?.innerText!==txt,[key,text])
  const next=await votes()
  assert.deepEqual(old[0],next[0])
  assert.deepEqual(Object.keys(next[1]).filter(x=>old[1][x]!==next[1][x]),[key.split('|')[1]])
  assert.equal(await screen.getByRole('button',{name:/^Entfernen · Zeitfenster 2 · /}).count(),1)
  await screen.evaluate(()=>{testApi.state.poll.hiddenVotes=true;testApi.renderPoll()})
  assert.equal(await screen.locator('[data-cycle]').count(),0)
  const del=screen.getByRole('button',{name:'Entfernen · Stimme in Zeile 2',exact:true})
  assert.equal(await del.count(),1)
  await del.click()
  assert.deepEqual(await votes(),next)
  screen.removeAllListeners('dialog')
  screen.on('dialog',d=>d.accept())
  await del.click()
  await screen.waitForFunction(()=>document.querySelectorAll('[data-del-vote]').length===2)
  assert.deepEqual(await votes(),[next[0],next[2]])
  assert.ok(await screen.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  await screen.context().close()
 }
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
 console.log(engine,'OK')
 }finally{await browser.close()}
}
;(async()=>{try{for(const engine of (process.argv.slice(2).length?process.argv.slice(2):['chromium','webkit']))await main(engine)}finally{fs.rmSync(dir,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exitCode=1})
