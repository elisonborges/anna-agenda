import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
const url="http://127.0.0.1:8080/diario-classe/",school={id:"school-a",name:"Escola fictícia"},a={id:"a1",grade:"5º ano",classroom:"A",subject:"Ciências",teacher_name:"Docente fictício",active:true,can_import:true},b={...a,id:"a2",classroom:"B"};
async function setup(width,mode,role="institution_admin",query=""){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[],requests=[];
 page.on("pageerror",e=>errors.push(e.message));
 await page.clock.setFixedTime(new Date("2027-03-15T15:00:00Z"));
 await page.route("https://**/*",async route=>{
 const u=new URL(route.request().url()),headers={"access-control-allow-origin":"http://127.0.0.1:8080","access-control-allow-credentials":"true","access-control-allow-headers":"authorization,content-type","access-control-allow-methods":"GET,POST,PATCH,OPTIONS"};
 if(route.request().method()==="OPTIONS")return route.fulfill({status:204,headers});
 let body,status=200;
 if(u.pathname.endsWith("/token"))body={token:"test-token"};
 else if(u.pathname.endsWith("/access"))body={authorized:true,institutions:[{institution_id:school.id,institution_name:school.name,role}]};
 else if(u.pathname.endsWith("/class-diary")){
  requests.push({method:route.request().method(),assignment:u.searchParams.get("assignment_id"),body:route.request().postDataJSON()});
  const assignments=mode==="empty"?[]:mode==="single"?[a]:[a,b],selected=assignments.find(x=>x.id===u.searchParams.get("assignment_id"))||null;
  if(mode==="error"){status=503;body={error:"Falha simulada"}}
  else if(route.request().method()==="POST"){body={imported:1,skipped:[]}}
  else if(route.request().method()==="PATCH"){body={saved:true}}
  else body={institution:school,year:Number(u.searchParams.get("year")),assignments,selected,entries:selected&&mode!=="single"?[{entry_id:"entry-1",agenda_date:"2027-03-01",source_content:{classContent:"Algoritmos",classActivity:"Sequências"},can_confirm:true},{entry_id:"entry-2",agenda_date:"2027-03-02",taught_content:"Programação",confirmed_at:"2027-03-02",lesson_count:2,can_confirm:false,locked:true}]:[]};
 }else return route.abort();
 return route.fulfill({status,headers,contentType:"application/json",body:JSON.stringify(body)});
 });
 await page.goto(url+query);await page.waitForFunction(()=>!document.getElementById("refresh").disabled&&document.getElementById("status").textContent!=="Verificando acesso...");
 return {page,errors,requests};
}
try{
 for(const width of [1280,360]){
  const {page,errors}=await setup(width,"empty");
  await page.getByRole("heading",{name:"Nenhuma atribuição disponível em 2027"}).waitFor();
  assert.equal(await page.locator("#assignment").isDisabled(),true);
  assert.equal(await page.locator("#editorialBack").getAttribute("href"),"../editorial-central/?institution_id=school-a");
  assert.equal(await page.locator("#recordsContent").isVisible(),false);
  assert.equal(await page.locator("#importPanel").isVisible(),false);
  assert.equal(await page.locator("#reportsLink").getAttribute("aria-disabled"),"true");
  assert.equal(await page.locator("#calendarLink").getAttribute("aria-disabled"),"false");
  const link=await page.getByRole("link",{name:"Gerenciar atribuições docentes"}).getAttribute("href");assert.match(link,/year=2027/);assert.match(link,/view=assignments/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(errors,[]);await page.close();
  const m=await setup(width,"multiple");
  assert.equal(await m.page.locator("#assignment").inputValue(),"");assert.equal(await m.page.locator("#recordsContent").isVisible(),false);
  await m.page.locator("#assignment").selectOption("a1");await m.page.locator("#recordsContent").waitFor();
  assert.equal(await m.page.locator(".metric strong").allTextContents().then(x=>x.join(",")),"2,1,1,2");
  assert.equal(await m.page.locator("#reportsLink").getAttribute("aria-disabled"),"false");assert.match(await m.page.locator("#reportsLink").getAttribute("href"),/assignment_id=a1/);
  await m.page.locator("#filter").selectOption("pending");assert.equal(await m.page.locator("#entries article").count(),1);
  await m.page.locator("#entries details summary").click();assert.match(await m.page.locator("#entries textarea").inputValue(),/Algoritmos/);
  await m.page.locator("#importPanel details summary").first().click();await m.page.locator("#manualDate").fill("2027-03-10");await m.page.locator("#manualCount").fill("1");await m.page.locator("#manualContent").fill("Aula realizada");await m.page.locator("#manualPreview").click();await m.page.locator("#preview").waitFor();await m.page.locator("#importConfirm").check();assert.equal(await m.page.locator("#commitImport").isEnabled(),true);
  await m.page.locator("#manualContent").fill("Texto alterado");assert.equal(await m.page.locator("#preview").isVisible(),false);
  await m.page.locator("#assignment").selectOption("a2");await m.page.waitForFunction(()=>document.querySelector("#reportsLink").href.includes("assignment_id=a2"));assert.equal(await m.page.locator("#manualContent").inputValue(),"");
  assert.equal(await m.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(m.errors,[]);await m.page.close();console.log("Estados, filtros e responsividade:",width);
 }
 const one=await setup(390,"single");assert.equal(await one.page.locator("#assignment").inputValue(),"a1");await one.page.getByRole("heading",{name:"Ainda não há aulas registradas"}).waitFor();await one.page.close();
 const teacher=await setup(390,"empty","teacher");assert.equal(await teacher.page.getByRole("link",{name:"Gerenciar atribuições docentes"}).count(),0);assert.match(await teacher.page.locator("#editorialBack").getAttribute("href"),/from=teacher/);assert.match(await teacher.page.locator("#emptyState").textContent(),/coordenação/);await teacher.page.close();
 const fail=await setup(390,"error");assert.equal(await fail.page.locator("#recordsContent").isVisible(),false);assert.match(await fail.page.locator("#status").textContent(),/Falha simulada/);assert.equal(await fail.page.locator("#assignment").isDisabled(),true);await fail.page.close();
 const future=await setup(390,"single","teacher","?year=2028");assert.equal(await future.page.locator("#importPanel").isVisible(),false);assert.match(await future.page.locator("#entries").textContent(),/ainda não começou/);await future.page.close();
 console.log("Seleção única, acesso docente, erro de consulta e ano futuro aprovados.");
}finally{await browser.close()}
