import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
const a='10000000-0000-4000-8000-000000000001',channel='10000000-0000-4000-8000-000000000002',screen='10000000-0000-4000-8000-000000000003';
const base='http://127.0.0.1:8080/display/';
try{
 for(const role of ['master','institution_admin','teacher']){
 const page=await browser.newPage({viewport:{width:role==='master'?1280:360,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());let enabled=role!=='master',rows=[],sent=[];
 await page.route('https://ep-spring-snow-b6mci3yx.neonauth.c-2.sa-east-1.aws.neon.tech/**',r=>r.fulfill({status:200,headers:{'access-control-allow-origin':'http://127.0.0.1:8080','access-control-allow-credentials':'true'},contentType:'application/json',body:JSON.stringify({token:'fictitious'})}));
 await page.route('https://anna-one-auditoria.elisonborg.workers.dev/**',async r=>{
  const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,PUT,POST,PATCH,OPTIONS','access-control-allow-headers':'authorization,content-type'};
  if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
  let j;const u=new URL(r.request().url()),m=r.request().method();
  if(u.pathname.endsWith('/access'))j={authorized:true,is_master:role==='master',institutions:[{institution_id:a,institution_name:'Escola fictícia',role}]};
  else{assert.equal(u.searchParams.get('institution_id'),a);if(m==='PUT'){enabled=r.request().postDataJSON().enabled;j={enabled}}else if(m==='POST'){const b=r.request().postDataJSON();sent.push(b);rows=[{...b,created_at:new Date().toISOString(),status:'scheduled'}];j={id:b.id}}else if(m==='PATCH'){rows[0].status='revoked';j={revoked:true}}else j={master:role==='master',agenda_enabled:true,enabled,publications:rows}}
  return r.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(j)});
 });
 await page.goto(base+'?'+new URLSearchParams({institution_id:a,channel_id:channel,screen_id:screen}));
 if(role==='teacher'){await page.locator('#login').waitFor();assert.ok(await page.locator('#scope').isHidden());await page.close();continue}
 await page.locator('#scope').waitFor();
 assert.equal(await page.locator('#toggle').isVisible(),role==='master');
 if(role==='master'){assert.ok(await page.locator('#publishPanel').isHidden());await page.locator('#toggle').click();await page.locator('#publishPanel').waitFor();}
 assert.equal(await page.locator('#channel').inputValue(),channel);assert.equal(await page.locator('#screen').inputValue(),screen);
 await page.locator('#template').selectOption('reuniao');await page.locator('#eventDate').fill('2027-03-15');await page.locator('#eventTime').fill('09:00');
 const later=ms=>new Date(Date.now()+ms-10800000).toISOString().slice(0,16);await page.locator('#starts').fill(later(3600000));await page.locator('#ends').fill(later(7200000));
 await page.locator('#confirm').check();assert.match(await page.locator('#preview').textContent(),/15\/03\/2027 às 09:00/);
 await page.locator('#publish').click();await page.getByText('Aviso programado e registrado na auditoria.').waitFor();
 assert.equal(sent.length,1);assert.equal(sent[0].event_date,'2027-03-15');assert.equal(sent[0].confirmed,true);assert.equal(sent[0].screen_id,screen);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.getByRole('button',{name:'Revogar',exact:true}).click();await page.getByText('Revogado',{exact:false}).first().waitFor();assert.deepEqual(errors,[]);await page.close();
 }
 console.log('Agenda Display: Master, administrador, bloqueio docente, datas BR, programação e revogação aprovados.');
}finally{await browser.close()}
