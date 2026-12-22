import assert from "node:assert/strict";
import {chromium} from "playwright";
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
const root="http://127.0.0.1:8080",teacher=(id,name)=>({institution_id:id,institution_name:name,role:"teacher"}),teachers=[teacher("school-a","Escola A"),teacher("school-b","Escola B")],admin={institution_id:"school-c",institution_name:"Escola C",role:"institution_admin"},tech={institution_id:"school-d",institution_name:"Escola D",role:"technician"};
async function setup(grants,width=1280,authenticated=true,is_master=false){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 await page.route("https://**/*",async route=>{
 const u=new URL(route.request().url()),headers={"access-control-allow-origin":root,"access-control-allow-credentials":"true","access-control-allow-headers":"authorization,content-type","access-control-allow-methods":"GET,POST,OPTIONS"};
 if(route.request().method()==="OPTIONS")return route.fulfill({status:204,headers});
 let body,status=200;
 if(u.pathname.endsWith("/get-session"))body=authenticated?{user:{id:"mock",name:"Docente fictício"}}:null;
 else if(u.pathname.endsWith("/token")){body=authenticated?{token:"mock-token"}:{error:"sem sessão"};status=authenticated?200:401}
 else if(u.pathname.endsWith("/access"))body={authorized:authenticated,is_master,institutions:grants};
 else if(u.pathname.endsWith("/my-assignments")){const id=u.searchParams.get("institution_id");body={institution:{id},assignments:id==="school-a"?[{academic_year:2027,grade:"5º",classroom:"A",subject:"Ciências"}]:[]};}
 else return route.abort();
 return route.fulfill({status,headers,contentType:"application/json",body:JSON.stringify(body)});
 });
 return {page,errors};
}
try{
 for(const width of [1280,360]){
  const {page,errors}=await setup([...teachers,tech],width);
  await page.goto(root+"/login.html");await page.waitForURL("**/minha-agenda/");await page.locator("#workspace").waitFor();
  assert.equal(await page.locator(".module").count(),8);
  assert.equal(await page.locator("#institution option").count(),2);
  assert.equal(await page.locator("#adminLink").isVisible(),false);
  await page.getByText("2027 · 5º / A · Ciências",{exact:true}).waitFor();assert.match(await page.locator("#identity").textContent(),/Docente fictício/);await page.locator("#institution").selectOption("school-b");await page.getByText("Nenhuma atribuição ativa.",{exact:false}).waitFor();assert.equal(await page.locator("#assignmentList li").count(),0);
  for(const href of await page.locator(".module").evaluateAll(a=>a.map(x=>x.href))){const u=new URL(href);assert.equal(u.origin,root);assert.equal(u.searchParams.get("institution_id"),"school-b");assert.equal(u.searchParams.get("from"),"teacher");assert.ok(!u.pathname.includes("administracao"))}
  assert.match(await page.getByRole("link",{name:/Agenda diária/}).getAttribute("href"),/view=editor/);
  await page.locator("#refresh").click();await page.locator("#workspace").waitFor();assert.equal(await page.locator("#institution").inputValue(),"school-b");
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(errors,[]);await page.close();console.log("Login docente, escopo institucional e layout:",width);
 }
 for(const [grants,path,master] of [[[admin,teachers[0]],"/administracao/",false],[[tech],"/reprografia/",false],[[],"/administracao/",true]]){
  const {page}=await setup(grants,1280,true,master);await page.goto(root+"/login.html");await page.waitForURL(u=>u.pathname===path);await page.close();
 }
 const denied=await setup([admin]);await denied.page.goto(root+"/minha-agenda/");await denied.page.locator("#otherProfile").waitFor();assert.equal(await denied.page.locator("#workspace").isVisible(),false);assert.equal(await denied.page.locator(".module").count(),0);await denied.page.close();
 const anonymous=await setup([],390,false);await anonymous.page.goto(root+"/minha-agenda/");await anonymous.page.locator("#loginLink").waitFor();assert.equal(await anonymous.page.locator("#workspace").isVisible(),false);await anonymous.page.close();
 const mixed=await setup([admin,...teachers]);await mixed.page.goto(root+"/minha-agenda/?institution_id=school-b");await mixed.page.locator("#workspace").waitFor();assert.equal(await mixed.page.locator("#institution").inputValue(),"school-b");assert.equal(await mixed.page.locator("#adminLink").isVisible(),true);await mixed.page.close();
 const wrong=await setup(teachers);let queries=0;wrong.page.on('request',r=>{if(r.url().includes('/my-assignments'))queries++});await wrong.page.goto(root+"/minha-agenda/?institution_id=revoked");await wrong.page.getByText('Instituição não autorizada para seu perfil docente.',{exact:false}).waitFor();assert.equal(await wrong.page.locator('#workspace').isVisible(),false);await wrong.page.reload();await wrong.page.getByText('Instituição não autorizada para seu perfil docente.',{exact:false}).waitFor();assert.equal(queries,0);await wrong.page.close();
 console.log("Perfis administrativos, reprografia, Master e sessão ausente preservados.");
}finally{await browser.close()}
