import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readdirSync,readFileSync} from 'node:fs';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
const base='http://127.0.0.1:8080',inst={institution_id:'school',institution_name:'Escola fictícia',role:'teacher'};
async function setup(width,state='anonymous',role='teacher'){
 const page=await browser.newPage({viewport:{width,height:800}}),calls=[],errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://**/*', async route=>{
  const u=new URL(route.request().url()),method=route.request().method();
  const headers={'access-control-allow-origin':base,'access-control-allow-credentials':'true','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'GET,POST,OPTIONS'};
  if(method==='OPTIONS')return route.fulfill({status:204,headers});
  calls.push([method,u.host,u.pathname]);
  if(u.host==='esm.sh')return route.fulfill({status:200,headers,contentType:'application/javascript',body:"export function createAuthClient(){return {signOut:async()=>({}),getSession:async()=>({data:null})}}"});
  if(u.host==='annaone.com.br')return route.fulfill({status:200,headers,contentType:'text/html',body:'<h1>Portal</h1>'});
  let status=200,body;
  if(u.pathname.endsWith('/get-session'))body=state==='anonymous'?null:{user:{id:'mock'}};
  else if(u.pathname.endsWith('/token')){body=state==='anonymous'?{}:{token:'mock-token'};status=state==='anonymous'?401:200}
  else if(u.pathname.endsWith('/access')){body={authorized:state==='allowed',is_master:role==='master',institutions:[{...inst,role}]};if(state==='unavailable')status=503;}
  else if(u.pathname.endsWith('/study-guides'))body={institutions:[{institution_id:'school',name:'Escola fictícia'}]};
  else if(u.pathname.endsWith('/daily-entries'))body={manager:false,assignments:[],entries:[]};
  else if(u.pathname.endsWith('/print-jobs'))body={jobs:[]};
  else if(u.pathname.endsWith('/notifications'))body={notifications:[]};
  else return route.abort();
  return route.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(body)});
 });return {page,calls,errors};
}
try{
 for(const w of [320,390,768,1440]){
  const {page,calls,errors}=await setup(w);
  await page.goto(base+'/');await page.locator('#portalLogin').waitFor();
  assert.equal(await page.locator('input[type=password],form').count(),0);
  assert.equal(await page.locator('#portalLogin').getAttribute('href'),'https://annaone.com.br/app/login-neon.html?next=agenda');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.equal(calls.filter(x=>x[0]!=='GET').length,0);
  assert.deepEqual(errors,[]);
  await page.close();
 }
 for(const state of ['denied','unavailable']){
  const {page,calls}=await setup(390,state);
  await page.goto(base+'/login.html');await page.locator('#portalLogin').waitFor();
  assert.ok((await page.locator('#status').textContent()).includes(state==='denied'?'não possui acesso':'indisponível'));
  assert.equal(new URL(page.url()).pathname,'/login.html');
  assert.equal(calls.every(x=>!x[1].includes('lingering-breeze')&&!x[1].includes('broad-sound')),true);
  await page.close();
 }
 const legacy=['/master.html','/master/','/master/monitoramento/','/coordenacao.html','/revisor-ia.html','/historico/login-professor-antes-acesso-institucional-20261023.html','/validacao-coordenador/','/validacao-coordenador/login.html','/validacao-coordenador/coordenacao.html','/validacao-coordenador/professor.html','/validacao-coordenador/revisor-ia.html','/preview-convite/login.html'];
 const {page,calls}=await setup(390);
 for(const p of legacy){await page.goto(base+p+'?next=https://evil.invalid&token=legacy');await page.waitForURL('**/login.html');await page.locator('#portalLogin').waitFor();assert.equal(new URL(page.url()).search,'')}
 for(const p of ['/reset-senha.html','/preview-convite/aceitar-convite.html','/preview-convite/emitir-convite.html']){await page.goto(base+p+'?token=legacy');assert.equal(await page.locator('form,input').count(),0);assert.ok(await page.getByRole('heading',{name:'Acesso centralizado'}).isVisible());}
 assert.equal(calls.every(x=>!x[1].includes('lingering-breeze')&&!x[1].includes('broad-sound')),true);
 await page.close();
 const t=await setup(390,'allowed');await t.page.goto(base+'/login.html?return=editorial&institution_id=school');await t.page.waitForURL('**/editorial-central/?institution_id=school');await t.page.locator('#agendaSignOut').waitFor();await t.page.locator('#agendaSignOut').click();await t.page.waitForURL('https://annaone.com.br/app/login-neon.html?signed_out=1');await t.page.close();
 const wrong=await setup(390,'allowed');await wrong.page.goto(base+'/login.html?return=editorial&institution_id=other');await wrong.page.getByText('Instituição não autorizada para o ambiente editorial.',{exact:false}).waitFor();assert.equal(new URL(wrong.page.url()).pathname,'/login.html');assert.ok(wrong.calls.every(c=>!c[2].endsWith('/daily-entries')));await wrong.page.getByRole('link',{name:'Acessar meu ambiente'}).click();await wrong.page.waitForURL('**/minha-agenda/');await wrong.page.close();
 console.log('Gateway, rotas legadas, autorização, retorno e saída: aprovados.');
}finally{await browser.close()}
