import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const root='http://127.0.0.1:8080',browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
try{
 for(const [width,role] of [[360,'master'],[1280,'institution_admin'],[360,'reviewer']]){
  const page=await browser.newPage({viewport:{width,height:850}}),writes=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.route('https://**/*',async route=>{
   const u=new URL(route.request().url()),method=route.request().method(),headers={'access-control-allow-origin':root,'access-control-allow-credentials':'true','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'GET,POST,OPTIONS'};if(method==='OPTIONS')return route.fulfill({status:204,headers});
   let d;if(u.pathname.endsWith('/get-session'))d={user:{id:'mock'}};else if(u.pathname.endsWith('/token'))d={token:'mock'};else if(u.pathname.endsWith('/access'))d={authorized:true,is_master:role==='master',institutions:[{institution_id:'demo',institution_name:'Escola fictícia',role}]};
   else if(u.pathname.endsWith('/operations-status')){assert.equal(u.searchParams.get('institution_id'),'demo');if(method==='POST'){const b=route.request().postDataJSON();writes.push(b);assert.equal(role,'master');d=b.action==='ai-test'?{provider:'groq',suggestion:'Os alunos leem.'}:{accepted:true,message_id:'fixture-123',delivery_confirmed:false}}else d={ai:{enabled:true,configured:true,provider:'groq'},email:{notifications_enabled:false,distribution_enabled:false,configured:true},can_test:role==='master'}}else return route.abort();
   return route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(d)})
  });
  await page.goto(root+'/diagnostico/?institution_id=demo');
  if(role==='reviewer'){await page.getByText('Área restrita ao Master ou administrador institucional.').waitFor();assert.equal(await page.locator('#work').isVisible(),false);assert.deepEqual(writes,[])}
  else{await page.getByText('Configuração consultada. Nenhum serviço foi ativado.').waitFor();assert.equal(await page.locator('#aiTest').isEnabled(),role==='master');assert.equal(await page.locator('#mailTest').isEnabled(),role==='master');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(role==='master'){await page.locator('#aiTest').click();await page.getByText('Teste sintético realizado; nenhuma agenda foi alterada.').waitFor();await page.locator('#mailTest').click();await page.getByText('Aceitação registrada; entrega ainda não confirmada.').waitFor();assert.match(await page.locator('#mailResult').textContent(),/fixture-123/);assert.deepEqual(writes,[{action:'ai-test',confirm:true},{action:'resend-test',confirm:true}])}
  }
  assert.deepEqual(errors,[]);await page.close()
 }
 console.log('Diagnóstico: estados, bloqueio de perfis e testes sintéticos aprovados.');
}finally{await browser.close()}
