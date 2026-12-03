import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser=await chromium.launch({headless:true});
const target="http://127.0.0.1:8080/administracao/";
try{
 for(const viewport of [{width:1280,height:900},{width:360,height:800}]){
  const page=await browser.newPage({viewport});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("https://esm.sh/**",route=>route.fulfill({status:200,contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body:"export function createAuthClient(){return {getSession:async()=>({data:{user:{id:'mock'},session:{access_token:'mock-token'}}})}}"}));
  await page.route("https://anna-one-auditoria.elisonborg.workers.dev/**",async route=>{
   const headers={"access-control-allow-origin":"*","access-control-allow-headers":"authorization,content-type","access-control-allow-methods":"GET,PUT,OPTIONS"};
   if(route.request().method()==="OPTIONS")return route.fulfill({status:204,headers});
   const url=new URL(route.request().url());
   const body=url.pathname.endsWith("/access")?{authorized:true,is_master:false,institutions:[{institution_id:"mock-id",institution_name:"Escola fictícia",role:"institution_admin"}]}:{people:[{display_name:"Professor fictício",email:"teste@example.invalid",role:"teacher",active:true,agenda_enabled:true}]};
   return route.fulfill({status:200,contentType:"application/json",headers,body:JSON.stringify(body)});
  });
  await page.goto(target);
  await page.waitForFunction(()=>document.getElementById("connectionStatus").textContent.includes("verificada"));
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
  await page.getByText("Professor fictício",{exact:true}).waitFor();
  assert.equal(await page.locator("#saveAccess").isEnabled(),true);
  assert.equal(await page.locator("#instituicao").inputValue(),"mock-id");
  assert.equal(await page.getByRole("button",{name:"Revogar Agenda"}).count(),1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.locator("#tabAccess").press("ArrowLeft");
  assert.equal(await page.locator("#modulesPanel").isVisible(),true);
  assert.equal(await page.locator("#tabModules").getAttribute("aria-selected"),"true");
  assert.deepEqual(errors,[]);
  console.log("Layout e navegação aprovados:",viewport.width+"px");
  await page.close();
 }
 const page=await browser.newPage();
 await page.route("https://esm.sh/**",route=>route.fulfill({status:200,contentType:"application/javascript",headers:{"access-control-allow-origin":"*"},body:"export function createAuthClient(){return {getSession:async()=>({data:null})}}"}));
 await page.goto(target);
 await page.waitForFunction(()=>document.getElementById("connectionStatus").textContent.includes("autenticar"));
 await page.locator("#tabAccess").click();
 assert.equal(await page.locator(".admin-grid").isVisible(),false);
 await page.close();
 console.log("Estado sem sessão aprovado; nenhum serviço real foi chamado.");
}finally{await browser.close()}
