import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
const target="http://127.0.0.1:8080/administracao/";
try{
 for(const viewport of [{width:1280,height:900},{width:360,height:800}]){
  const page=await browser.newPage({viewport});
  const errors=[],peopleCalls=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("https://esm.sh/**",route=>route.fulfill({status:200,contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body:"export function createAuthClient(){return {getSession:async()=>({data:{user:{id:'mock',name:'Usuário de teste',email:'conta@example.invalid'},session:{access_token:'mock-token'}}})}}"}));
  await page.route("https://anna-one-auditoria.elisonborg.workers.dev/**",async route=>{
   const headers={"access-control-allow-origin":"*","access-control-allow-headers":"authorization,content-type","access-control-allow-methods":"GET,PUT,OPTIONS"};
   if(route.request().method()==="OPTIONS")return route.fulfill({status:204,headers});
   const url=new URL(route.request().url());if(url.pathname.endsWith("/people"))peopleCalls.push(url.searchParams.get("institution_id"));
   const body=url.pathname.endsWith("/access")?{authorized:true,is_master:false,institutions:[{institution_id:"mock-id",institution_name:"Escola fictícia",role:"institution_admin"}]}:{people:[{display_name:"Professor fictício",email:"teste@example.invalid",role:"teacher",active:true,agenda_enabled:true}]};
   return route.fulfill({status:200,contentType:"application/json",headers,body:JSON.stringify(body)});
  });
  await page.goto(target);
  await page.waitForFunction(()=>document.getElementById("connectionStatus").textContent.includes("verificada"));
  assert.equal(await page.locator("#sessionName").textContent(),"Usuário de teste");
  assert.equal(await page.locator("#sessionEmail").textContent(),"conta@example.invalid");
  assert.match(await page.locator("#sessionScopeList").textContent(),/Escola fictícia · Administrador institucional/);
  assert.equal(await page.locator("#sessionIdentity").isVisible(),true);
  assert.equal(await page.locator(".module-link").count(),15);
  assert.equal(await page.locator(".group").count(),4);
  assert.equal(await page.locator("#accessPanel").isVisible(),false);
  assert.equal(await page.locator(".more").getAttribute("open"),null);
  assert.equal(await page.locator(".more-list a").first().isVisible(),false);
  await page.locator(".more summary").click();
  assert.equal(await page.locator(".more-list a").first().isVisible(),true);
  await page.locator(".more summary").click();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.locator("#tabAccess").click();
  assert.equal(await page.locator("#modulesPanel").isVisible(),false);
  assert.equal(await page.locator("#cadastro").isVisible(),true);
  assert.equal(await page.locator("#instituicao").inputValue(),"");
  assert.equal(await page.locator("#instituicao option:checked").textContent(),"Selecione uma instituição");
  assert.equal(await page.locator("#saveAccess").isDisabled(),true);
  assert.equal(peopleCalls.length,0);
  await page.locator("#instituicao").selectOption("mock-id");
  await page.getByText("Professor fictício",{exact:true}).waitFor();
  assert.equal(await page.locator("#saveAccess").isEnabled(),true);
  assert.match(await page.locator("#centralUsers").getAttribute("href"),/gestao-usuarios.html\?institution_id=mock-id/);
  assert.match(await page.locator("#archiveLink").getAttribute("href"),/arquivo-historico\/\?institution_id=mock-id/);
  assert.match(await page.locator("#bulkAssignments").getAttribute("href"),/institution_id=mock-id/);
  assert.match(await page.locator("#manualAssignments").getAttribute("href"),/view=assignments&institution_id=mock-id/);
  assert.equal(await page.locator("#instituicao").inputValue(),"mock-id");
  assert.equal(await page.getByRole("button",{name:"Revogar Agenda"}).count(),1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.locator("#instituicao").selectOption("");
  assert.equal(await page.locator("#saveAccess").isDisabled(),true);
  assert.equal(await page.getByText("Professor fictício",{exact:true}).count(),0);
  assert.equal(peopleCalls.length,1);
  await page.locator("#tabAccess").press("ArrowLeft");
  assert.equal(await page.locator("#modulesPanel").isVisible(),true);
  assert.equal(await page.locator("#tabModules").getAttribute("aria-selected"),"true");
  assert.deepEqual(errors,[]);
  const back=page.getByRole("link",{name:"Voltar ao portal AnnA One"});
  assert.equal(await back.getAttribute("href"),"https://annaone.com.br/app/");
  await page.route("https://annaone.com.br/app/",route=>route.fulfill({status:200,contentType:"text/html",body:"<h1>Portal AnnA One (teste)</h1>"}));
  await back.click();
  await page.waitForURL("https://annaone.com.br/app/");
  assert.equal(await page.locator("h1").textContent(),"Portal AnnA One (teste)");
  console.log("Layout e navegação aprovados:",viewport.width+"px");
  await page.close();
 }
 for(const master of [false,true]){
 const page=await browser.newPage({viewport:{width:360,height:800}});
 await page.route("https://esm.sh/**",route=>route.fulfill({status:200,contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body:"export function createAuthClient(){return {getSession:async()=>({data:{session:{user:{email:'multi@example.invalid'},access_token:'mock-token'}}})}}"}));
 await page.route("https://anna-one-auditoria.elisonborg.workers.dev/**",async route=>{
 const headers={"access-control-allow-origin":"*","access-control-allow-headers":"authorization","access-control-allow-methods":"GET,OPTIONS"};
 if(route.request().method()==="OPTIONS")return route.fulfill({status:204,headers});
 const url=new URL(route.request().url());assert.ok(url.pathname.endsWith("/access"));
 return route.fulfill({status:200,headers,contentType:"application/json",body:JSON.stringify({authorized:true,is_master:master,institutions:[{institution_id:"a",institution_name:"Escola A",role:master?"master":"institution_admin"},{institution_id:"b",institution_name:"Escola B",role:master?"master":"manager"}]})});
 });
 await page.goto(target);await page.locator("#sessionIdentity").waitFor();
 assert.equal(await page.locator("#sessionName").textContent(),"multi@example.invalid");assert.equal(await page.locator("#sessionEmail").isVisible(),false);
 assert.match(await page.locator("#sessionScopeList").textContent(),/Escola A/);assert.match(await page.locator("#sessionScopeList").textContent(),/Escola B/);
 if(master){assert.match(await page.locator("#sessionScopeNote").textContent(),/acesso global/);assert.equal(await page.locator("#sessionScopeList details").getAttribute("open"),null)}
 else assert.match(await page.locator("#sessionScopeList").textContent(),/Coordenação/);
 await page.locator("#tabAccess").click();assert.equal(await page.locator("#instituicao").inputValue(),"");assert.equal(await page.locator("#saveAccess").isDisabled(),true);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 if(!master){await page.locator("#instituicao").selectOption("b");assert.equal(await page.locator(".admin-grid").isVisible(),false);assert.match(await page.locator("#peopleHint").textContent(),/coordenação não gerencia/);}
 await page.close();console.log("Identificação de múltiplas instituições e escopo Master:",master);
 }
 for(const [mode,width] of [["success",1280],["success",360],["error",360],["still-active",360]]){
  const page=await browser.newPage({viewport:{width,height:800}});
  const sdk="export function createAuthClient(){let active=true;const user={id:'mock',name:'Conta fictícia',email:'conta@example.invalid'};return {getSession:async()=>active?{data:{user,session:{access_token:'mock-token'}}}:{data:null},signOut:async()=>{"+(mode==="error"?"return {error:{message:'failure'}}":mode==="still-active"?"return {data:{success:true}}":"active=false;return {data:{success:true}}")+"}}}";
  await page.route("https://esm.sh/**",route=>route.fulfill({status:200,contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body:sdk}));
  await page.route("https://anna-one-auditoria.elisonborg.workers.dev/**",async route=>{
   const headers={"access-control-allow-origin":"*","access-control-allow-headers":"authorization","access-control-allow-methods":"GET,OPTIONS"};
   if(route.request().method()==="OPTIONS")return route.fulfill({status:204,headers});
   return route.fulfill({status:200,headers,contentType:"application/json",body:JSON.stringify({authorized:true,is_master:false,institutions:[{institution_id:"a",institution_name:"Escola fictícia",role:"institution_admin"}]})});
  });
  await page.route("https://annaone.com.br/app/login-neon.html?signed_out=1",route=>route.fulfill({status:200,contentType:"text/html",body:"<h1>Login central</h1>"}));
  await page.goto(target);await page.locator("#sessionIdentity").waitFor();
  assert.equal(await page.locator(".header-actions #signOut").isEnabled(),true);
  assert.equal(await page.locator(".header-actions .anna-back").count(),1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.locator("#signOut").click();
  if(mode==="success"){await page.waitForURL("https://annaone.com.br/app/login-neon.html?signed_out=1");assert.equal(await page.locator("h1").textContent(),"Login central")}
  else{await page.waitForFunction(()=>document.getElementById("connectionStatus").textContent.includes("Não foi possível confirmar"));assert.equal(await page.locator("#signOut").isEnabled(),true);assert.equal(page.url(),target)}
  await page.close();console.log("Encerramento de sessão:",mode,width);
 }
 const page=await browser.newPage();
 await page.route("https://esm.sh/**",route=>route.fulfill({status:200,contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body:"export function createAuthClient(){return {getSession:async()=>({data:null})}}"}));
 await page.goto(target);
 await page.waitForFunction(()=>document.getElementById("connectionStatus").textContent.includes("autenticar"));
 await page.locator("#tabAccess").click();
 assert.equal(await page.locator(".admin-grid").isVisible(),false);
 assert.equal(await page.locator("#sessionIdentity").isVisible(),false);
 assert.equal(await page.locator("#sessionInstitutions").isVisible(),false);
 assert.equal(await page.locator("#signOut").isDisabled(),true);
 await page.close();
 console.log("Estado sem sessão aprovado; nenhum serviço real foi chamado.");
}finally{await browser.close()}
