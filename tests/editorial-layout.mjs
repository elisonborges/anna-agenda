import assert from "node:assert/strict";
import {chromium} from "playwright";
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
const root="http://127.0.0.1:8080/editorial-central/";
const school="school",assignment={id:"a",grade:"5º ano",classroom:"A",subject:"Ciências"},content={classContent:"Algoritmos",classActivity:"Sequências",homeActivity:""};
const draft={id:"draft-1",assignment_id:"a",grade:assignment.grade,classroom:"A",subject:"Ciências",agenda_date:"2027-03-01",status:"draft",content},approved={...draft,id:"approved-1",status:"approved",review_content:content},submitted={...draft,id:"submitted-1",subject:"Matemática",status:"submitted"};
async function setup(width,manager,empty=false){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[],mutations=[];
 page.on("pageerror",e=>errors.push(e.message));
 await page.route("https://**/*",async route=>{
 const u=new URL(route.request().url()),headers={"access-control-allow-origin":"http://127.0.0.1:8080","access-control-allow-credentials":"true","access-control-allow-headers":"authorization,content-type","access-control-allow-methods":"GET,POST,PATCH,OPTIONS"};
 if(route.request().method()==="OPTIONS")return route.fulfill({status:204,headers});
 const p=u.pathname,method=route.request().method();let body;
 if(p.endsWith("/token"))body={token:"test-token"};
 else if(p.endsWith("/access"))body={authorized:true,institutions:[{institution_id:school,institution_name:"Escola fictícia",role:manager?"manager":"teacher"}]};
 else if(p.endsWith("/daily-entries/compile"))body={institution:"Escola fictícia",grade:"5º ano",classroom:"A",day:"2027-03-01",entries:[{id:"approved-1",subject:"Ciências",content}],pending:0};
 else if(p.endsWith("/daily-entries")&&method==="GET")body={manager,assignments:empty?[]:[assignment],entries:empty?[]:manager?[draft,approved,submitted]:[draft,approved]};
 else if(p.endsWith("/print-jobs")&&method==="GET")body={jobs:[]};
 else if(["POST","PATCH"].includes(method)){mutations.push({p,method,body:route.request().postDataJSON()});body={saved:true}}
 else return route.abort();
 return route.fulfill({status:200,contentType:"application/json",headers,body:JSON.stringify(body)});
 });
 await page.goto(root);await page.locator("#recordsPanel").waitFor();await page.waitForFunction(()=>!document.getElementById("refresh").disabled);
 return {page,errors,mutations};
}
try{
 for(const width of [1280,360]){
  const {page,errors,mutations}=await setup(width,true);
  const title=await page.locator(".editorial-heading-copy").boundingBox(),scope=await page.locator(".editorial-scope").boundingBox(),picker=await page.locator("#institution").boundingBox(),refresh=await page.locator("#refresh").boundingBox();
  assert.equal(await page.locator("#institution").count(),1);
  assert.equal(await page.locator("#institution").inputValue(),school);
  for(const id of ["diaryLink","pendingLink","editorialLogin"]){const u=new URL(await page.locator("#"+id).evaluate(x=>x.href));assert.equal(u.searchParams.get("institution_id"),school);assert.equal(u.searchParams.get("return"),"editorial")}
  if(width>800){assert.ok(scope.x>=title.x+title.width);assert.ok(scope.y<title.y+title.height&&scope.y+scope.height>title.y);}
  else assert.ok(scope.y>=title.y+title.height);
  assert.ok(refresh.x>=picker.x+picker.width);assert.ok(Math.abs(refresh.y+refresh.height-picker.y-picker.height)<2);
  assert.equal(await page.locator("header.anna-top").count(),1);assert.equal(await page.locator("footer.page-footer").isVisible(),true);
  assert.equal(await page.locator("#editor").isVisible(),false);assert.equal(await page.locator("#compile").isVisible(),false);
  assert.equal(await page.locator("#entries .record").count(),3);
  await page.locator("#recordSearch").fill("Matemática");assert.equal(await page.locator("#entries .record").count(),1);
  await page.locator("#entries .record").click();await page.locator("#review").waitFor();assert.equal(await page.locator("#rclassContent").inputValue(),"Algoritmos");
  await page.locator("#recordSearch").fill("");await page.locator("#recordFilter").selectOption("draft");await page.locator("#entries .record").click();
  await page.getByRole("button",{name:"Editar lançamento"}).click();assert.equal(await page.locator("#editor").isVisible(),true);assert.equal(await page.locator("#day").inputValue(),"2027-03-01");assert.equal(await page.locator("#assignment").isDisabled(),true);
  await page.locator("#new").click();assert.equal(await page.locator("#day").inputValue(),"");assert.equal(await page.locator("#fclassContent").inputValue(),"");
  await page.locator("#tabCompile").click();await page.locator("#generate").click();await page.waitForFunction(()=>document.getElementById("status").textContent.includes("Informe série"));
  await page.locator("#cg").fill("5º ano");await page.locator("#cc").fill("A");await page.locator("#cd").fill("2027-03-01");await page.locator("#generate").click();await page.locator("#compiled").waitFor();await page.locator("#validated").check();assert.equal(await page.locator("#release").isEnabled(),true);
  await page.emulateMedia({media:"print"});await page.evaluate(()=>document.body.classList.add("print-compiled"));assert.equal(await page.locator("#compiled").isVisible(),true);assert.equal(await page.locator("footer").isVisible(),false);assert.equal(await page.locator("#compile").isVisible(),false);await page.evaluate(()=>document.body.classList.remove("print-compiled"));await page.emulateMedia({media:"screen"});
  await page.locator("#tabQueue").click();await page.waitForFunction(()=>document.getElementById("jobs").textContent.includes("Nenhum documento")&&!document.getElementById("refresh").disabled);assert.match(await page.locator("#jobs").textContent(),/Nenhum documento/);await page.locator("#batch").click();assert.match(await page.locator("#status").textContent(),/Selecione pelo menos/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);assert.equal(mutations.length,0);await page.close();console.log("Central editorial responsiva:",width);
 }
 const t=await setup(390,false);assert.equal(await t.page.locator("#tabCompile").isVisible(),false);assert.equal(await t.page.locator("#tabQueue").isVisible(),false);await t.page.locator("#tabEditor").click();assert.equal(await t.page.locator("#editor").isVisible(),true);await t.page.close();
 const e=await setup(390,false,true);assert.equal(await e.page.locator("#tabEditor").isVisible(),false);assert.match(await e.page.locator("#entries").textContent(),/Nenhum registro/);await e.page.close();
 console.log("Perfis e estado vazio aprovados.");
}finally{await browser.close()}
