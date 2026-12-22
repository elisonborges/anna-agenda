import assert from "node:assert/strict";
import {chromium} from "playwright";
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})}),base="http://127.0.0.1:8080",grants=[{institution_id:"a",name:"Escola fictícia",role:"manager"},{institution_id:"b",name:"Unidade fictícia",role:"institution_admin"},{institution_id:"c",name:"Outra escola",role:"teacher"}];
try{
 for(const width of [1280,360]){
 const page=await browser.newPage({viewport:{width,height:850}}),errors=[],writes=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("https://**/*",async route=>{
 const u=new URL(route.request().url()),method=route.request().method(),headers={"access-control-allow-origin":base,"access-control-allow-credentials":"true","access-control-allow-headers":"authorization,content-type","access-control-allow-methods":"GET,POST,OPTIONS"};
 if(method==="OPTIONS")return route.fulfill({status:204,headers});
 let body;
 if(u.pathname.endsWith("/token"))body={token:"test-token"};
 else if(u.pathname.endsWith("/access"))body={authorized:true,institutions:grants};
 else if(u.pathname.endsWith("/assignment-import")){const b=route.request().postDataJSON();writes.push({inst:u.searchParams.get("institution_id"),...b});if(b.action==="preview"){const rows=b.rows.map((r,i)=>({...r,line:i+2,teacher_name:"Professor fictício",result:r.email.includes("blocked")?"teacher_unavailable":"new"}));body={ok:true,rows,new_count:rows.filter(x=>x.result==="new").length,existing_count:0,blocked_count:rows.filter(x=>x.result!=="new").length}}
 else {assert.equal(b.confirmed,true);assert.equal(b.snapshot.length,b.rows.length);body={ok:true,created:b.rows.length,skipped:0,batch_id:"lote-teste"}}}
 else return route.abort();
 return route.fulfill({status:200,headers,contentType:"application/json",body:JSON.stringify(body)});
 });
 await page.goto(base+"/atribuicoes-importacao/?institution_id=b");await page.locator("#workspace").waitFor();assert.equal(await page.locator("#institution").inputValue(),"b");assert.equal(await page.locator("#institution option").count(),2);
 const csv=(email)=>Buffer.from("email;ano;serie;turma;disciplina\n"+email+";2027;5º ano;A;Ciências\n");
 await page.locator("#file").setInputFiles({name:"bloqueado.csv",mimeType:"text/csv",buffer:csv("blocked@example.invalid")});await page.locator("#preview").click();await page.locator("#review").waitFor();assert.equal(await page.locator("#confirm").isDisabled(),true);assert.equal(await page.locator("#apply").isDisabled(),true);
 await page.locator("#file").setInputFiles("/tmp/anna-assignments.xlsx");await page.locator("#preview").click();await page.locator("#review").waitFor();assert.equal(writes[1].rows[0].academic_year,2027);assert.equal(writes[1].inst,"b");await page.locator("#confirm").check();await page.locator("#apply").click();await page.waitForFunction(()=>document.getElementById("status").textContent.includes("lote-teste"));assert.equal(writes.length,3);
 await page.locator("#file").setInputFiles("/tmp/anna-assignments-formula.xlsx");await page.waitForFunction(()=>document.getElementById("status").textContent.includes("fórmulas"));assert.equal(await page.locator("#preview").isDisabled(),true);
 await page.locator("#file").setInputFiles({name:"atribuicoes.csv",mimeType:"text/csv",buffer:csv("teacher@example.invalid")});await page.locator("#preview").click();await page.locator("#review").waitFor();await page.locator("#institution").selectOption("a");assert.equal(await page.locator("#review").isVisible(),false);assert.equal(await page.locator("#apply").isDisabled(),true);assert.equal(writes.length,4);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);await page.close();console.log("Importação docente Excel/CSV, bloqueios e troca de escopo:",width);
 }
}finally{await browser.close()}
