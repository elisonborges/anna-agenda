import assert from "node:assert/strict";
import {chromium} from "playwright";
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})}),base="http://127.0.0.1:8080",scope="school";
async function setup(width,manager=true,query="",institution=true,review=false){
 const page=await browser.newPage({viewport:{width,height:850}}),errors=[],writes=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
 await page.route("https://**/*",async route=>{
  const u=new URL(route.request().url()),method=route.request().method(),headers={"access-control-allow-origin":base,"access-control-allow-credentials":"true","access-control-allow-headers":"authorization,content-type","access-control-allow-methods":"GET,POST,PATCH,OPTIONS"};
  if(method==="OPTIONS")return route.fulfill({status:204,headers});
  if(u.hostname==="esm.sh")return route.fulfill({status:200,headers,contentType:"text/javascript",body:"export const createAuthClient=()=>({getSession:async()=>({data:{user:{id:'fake'},session:{access_token:'fake'}}})});"});
  let d;
  if(method!=="GET"){writes.push({method,path:u.pathname});d=u.pathname.endsWith("/guide-suggest")?{suggestion:{topics:"Matéria revisada",materials:"Livro"},requires_human_review:true}:{ok:true}}
  else if(u.pathname.endsWith("/study-guides"))d={manager,institution:institution?{id:scope,name:"Escola fictícia"}:null,institutions:institution?[{institution_id:scope,name:"Escola fictícia",role:manager?"institution_admin":"teacher"}]:[],guides:[{id:"g1",title:"Avaliação de Ciências",grade:"5º ano",classroom:"A",period:"1ª etapa",academic_year:2027,status:"open",deadline:"2027-03-01"},{id:"g2",title:"Roteiro anterior",grade:"5º ano",classroom:"A",period:"2ª etapa",academic_year:2026,status:"published"}],subjects:[{id:"s1",guide_id:"g1",subject:"Ciências",teacher_user_id:"t1",status:review?"submitted":"pending",topics:"Matéria",materials:"Livro"},{id:"s2",guide_id:"g2",subject:"Ciências",teacher_user_id:"t1",status:"approved",topics:"Água",materials:"Livro"}]};
  else if(u.pathname.endsWith("/teachers"))d={teachers:[{user_id:"t1",display_name:"Professor fictício",role:"teacher"}]};
  else if(u.pathname.endsWith("/assignments"))d={assignments:[]};
  else if(u.pathname.endsWith("/notifications"))d={notifications:[{id:"n1",title:"Roteiro disponível",message:"Teste",guide_id:"g1",created_at:"2027-01-01T00:00:00Z",read_at:"2027-01-01T00:00:00Z"}]};
  else return route.abort();
  return route.fulfill({status:200,headers,contentType:"application/json",body:JSON.stringify(d)});
 });
 await page.goto(base+"/roteiros-estudos/institucional.html"+query);
 await page.waitForFunction(()=>/autorizado/.test(document.getElementById("status").textContent));
 return {page,errors,writes};
}
try{
 for(const width of [1280,360]){
  const {page,errors,writes}=await setup(width);
  const tab=v=>page.locator('[data-view="'+v+'"]'),panel=v=>page.locator('[data-panel="'+v+'"]');
  assert.equal(await panel("guides").isVisible(),true);assert.equal(await panel("create").isVisible(),false);
  assert.equal(await page.locator("#subject-s1").isVisible(),false);
  await page.locator("#guide-g1 summary").click();assert.equal(await page.locator("#subject-s1").isVisible(),true);
  for(const v of ["create","assignments","subjects","tracking","history","notices"]){await tab(v).click();assert.equal(await panel(v).isVisible(),true);assert.equal(await page.locator('[data-panel]:visible').count(),1);assert.equal(await tab(v).getAttribute("aria-pressed"),"true");assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)}
  await page.getByRole("button",{name:"Abrir roteiro",exact:true}).click();await panel("guides").waitFor({state:"visible"});assert.equal(await panel("guides").isVisible(),true);assert.equal(await page.locator("#subject-s1").isVisible(),true);
  await tab("tracking").click();await page.getByRole("button",{name:"Revisar",exact:true}).first().click();assert.equal(await page.locator("#subject-s1").isVisible(),true);
  await tab("history").click();await page.getByRole("button",{name:"Consultar / PDF"}).click();assert.equal(await page.locator("#subject-s2").isVisible(),true);
  await page.emulateMedia({media:"print"});assert.equal(await page.locator("#printArea").isVisible(),true);assert.equal(await page.locator("#viewNav").isVisible(),false);await page.emulateMedia({media:"screen"});
  assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);await page.close();console.log("Roteiros: áreas, navegação, impressão e responsividade",width);
 }
 const deep=await setup(360,true,"?view=assignments&year=2027");await deep.page.locator('[data-panel="assignments"]').waitFor({state:"visible"});assert.equal(await deep.page.locator('[data-panel="assignments"]').isVisible(),true);assert.equal(await deep.page.locator("#ay").inputValue(),"2027");await deep.page.close();
 const teacher=await setup(360,false,"?task=s1");await teacher.page.locator("#subject-s1").waitFor({state:"visible"});assert.equal(await teacher.page.locator("#subject-s1").isVisible(),true);assert.equal(await teacher.page.locator("[data-manager]:visible").count(),0);assert.equal(await teacher.page.locator("#manager").isVisible(),false);assert.deepEqual(teacher.errors,[]);await teacher.page.close();
 const review=await setup(390,true,"?task=s1",true,true);const item=review.page.locator("#subject-s1");await item.getByRole("button",{name:"Solicitar revisão por IA"}).click();await item.getByRole("button",{name:"Aceitar sugestão sem editar"}).waitFor();assert.equal(review.writes.length,1);await item.locator("textarea").first().fill("Edição humana");await item.getByRole("button",{name:"Aprovar",exact:true}).waitFor();await item.getByRole("button",{name:"Restaurar original"}).click();assert.equal(await item.locator("textarea").first().inputValue(),"Matéria");assert.deepEqual(review.errors,[]);await review.page.close();
 const empty=await setup(360,true,"",false);assert.equal(await empty.page.locator("#viewNav").isVisible(),false);assert.equal(await empty.page.locator("#manager").isVisible(),false);await empty.page.close();
}finally{await browser.close()}
