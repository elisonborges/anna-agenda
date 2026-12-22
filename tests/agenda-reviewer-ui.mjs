import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const root='http://127.0.0.1:8080',browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
async function setup(width,role='reviewer',scope='a'){
 const page=await browser.newPage({viewport:{width,height:850}}),calls=[],errors=[];
 let status='submitted',version='2026-12-22 11:45:00+00';
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.route('https://**/*',async r=>{
  const u=new URL(r.request().url()),method=r.request().method(),headers={'access-control-allow-origin':root,'access-control-allow-credentials':'true','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'GET,POST,PATCH,OPTIONS'};if(method==='OPTIONS')return r.fulfill({status:204,headers});
  let data,code=200;
  if(u.pathname.endsWith('/get-session'))data={user:{id:'user-reviewer',name:'Revisora fictícia'}};
  else if(u.pathname.endsWith('/token'))data={token:'fake'};
  else if(u.pathname.endsWith('/access'))data={authorized:true,institutions:[{institution_id:'a',institution_name:'Escola A',role},{institution_id:'b',institution_name:'Escola B',role:'reviewer'}].filter(x=>scope==='mixed'||x.institution_id==='a')};
  else if(u.pathname.endsWith('/reviewer')){
   assert.equal(u.searchParams.get('institution_id'),'a');calls.push({method,params:u.searchParams.toString(),body:method==='GET'?null:r.request().postDataJSON()});
   if(method==='GET'&&u.searchParams.has('id'))data={id:'doc',kind:'daily',title:'Ciências',context:'5º A · 2027-03-15',version,original:{classContent:'Os aluno leem.',classActivity:'Página 2',homeActivity:''}};
   else if(method==='GET')data={items:status==='submitted'?[{id:'doc',kind:'daily',title:'Ciências',context:'5º A · 2027-03-15'}]:[],has_more:false,ai_available:true};
   else if(method==='POST'){assert.equal(calls.at(-1).body.consent,true);data={suggestion:{classContent:'Os alunos leem.',classActivity:'Página 2',homeActivity:''},requires_human_review:true}}
   else{const b=calls.at(-1).body;assert.equal(b.version,version);assert.equal(b.action,'approve');assert.equal(b.content.classContent,'Os alunos leem.');assert.match(b.note,/IA aceita sem edição/);status='approved';data={saved:true}}
  }else return r.abort();
  return r.fulfill({status:code,headers,contentType:'application/json',body:JSON.stringify(data)})
 });
 return {page,calls,errors}
}
try{
 for(const width of [360,1280]){
  const {page,calls,errors}=await setup(width);
  await page.goto(root+'/');await page.waitForURL('**/revisora/');await page.getByText('Selecione um documento enviado à revisão.').waitFor();
  assert.match(await page.locator('#items').textContent(),/15\/03\/2027/);assert.equal(await page.locator('#adminLink').isVisible(),false);assert.equal(await page.locator('#printLink').isVisible(),false);
  await page.getByRole('button',{name:/Agenda diária · Ciências/}).click();await page.locator('#edit-classContent').waitFor();assert.equal(await page.locator('#edit-classContent').inputValue(),'Os aluno leem.');
  await page.getByRole('button',{name:'Solicitar revisão por IA'}).click();await page.getByRole('button',{name:'Aceitar sugestão sem editar'}).waitFor();assert.equal(calls.filter(x=>x.method==='PATCH').length,0);
  await page.locator('#edit-classContent').fill('Ajuste humano');await page.getByRole('button',{name:'Aprovar revisão humana'}).waitFor();
  await page.getByRole('button',{name:'Restaurar original'}).click();assert.equal(await page.locator('#edit-classContent').inputValue(),'Os aluno leem.');
  await page.getByRole('button',{name:'Solicitar revisão por IA'}).click();await page.getByRole('button',{name:'Aceitar sugestão sem editar'}).waitFor();await page.getByRole('button',{name:'Prévia A4'}).click();assert.ok(await page.locator('#paper').isVisible());assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.getByRole('button',{name:'Aceitar sugestão sem editar'}).click();await page.getByText('Texto aprovado. A liberação final continua com a gestão.').waitFor();assert.equal(calls.filter(x=>x.method==='PATCH').length,1);assert.deepEqual(errors,[]);await page.close();
 }
 const denied=await setup(360,'teacher');await denied.page.goto(root+'/revisora/');await denied.page.getByText('Acesso exclusivo à Revisora ou à gestão institucional.').waitFor();assert.equal(denied.calls.length,0);await denied.page.close();
 const wrong=await setup(360);await wrong.page.goto(root+'/revisora/?institution_id=revogada');await wrong.page.getByText('Instituição não autorizada.').waitFor();assert.equal(wrong.calls.length,0);await wrong.page.close();
 const multi=await setup(390,'reviewer','mixed');await multi.page.goto(root+'/revisora/');await multi.page.getByText('Selecione a instituição para revisar.').waitFor();assert.equal(multi.calls.length,0);await multi.page.locator('#institution').selectOption('a');await multi.page.getByText('Selecione um documento enviado à revisão.').waitFor();await multi.page.close();
 console.log('Revisora exclusiva: perfis, IA opcional, aprovação, A4, troca e revogação de escopo.');
}finally{await browser.close()}
