import assert from "node:assert/strict";
import {chromium} from "playwright";
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})}),base="http://127.0.0.1:8080",scope="school";
async function setup(width,authenticated=true){
 const page=await browser.newPage({viewport:{width,height:850}}),errors=[];page.on("pageerror",e=>errors.push(e.message));let read=false,failed=false;
 await page.route("https://**/*",async route=>{
 const u=new URL(route.request().url()),headers={"access-control-allow-origin":base,"access-control-allow-credentials":"true","access-control-allow-headers":"authorization,content-type","access-control-allow-methods":"GET,POST,PATCH,OPTIONS"};const method=route.request().method();
 if(method==="OPTIONS")return route.fulfill({status:204,headers});
 let d,status=200;
 if(u.pathname.endsWith("/get-session"))d=authenticated?{user:{id:"fake"}}:null;
 else if(u.pathname.endsWith("/token")){d=authenticated?{token:"fake"}:{error:"sem sessão"};status=authenticated?200:401}
 else if(u.pathname.endsWith("/access"))d={authorized:authenticated,institutions:[{institution_id:scope,institution_name:"Escola fictícia",role:"institution_admin"}]};
 else if(u.pathname.endsWith("/study-guides"))d={institutions:[{institution_id:scope,name:"Escola fictícia"}]};
 else if(u.pathname.endsWith("/daily-entries"))d={manager:true,assignments:[],entries:[]};
 else if(u.pathname.endsWith("/print-jobs"))d={jobs:[]};
 else if(u.pathname.endsWith("/pending-tasks"))d={role:"institution_admin",total:0,counts:{},tasks:[]};
 else if(u.pathname.endsWith("/notifications")){
 if(method==="PATCH"){read=true;d={ok:true}}else if(failed){status=503;d={error:"Falha simulada"}}else d={notifications:[{id:"n1",title:"Notificação fictícia",message:"Teste",created_at:"2027-01-01T00:00:00Z",guide_id:"g",read_at:read?"2027-01-01T01:00:00Z":null}]};
 }else if(u.pathname.endsWith("/class-diary"))d={institution:{id:scope,name:"Escola fictícia"},year:2027,assignments:[],selected:null,entries:[]};
 else return route.abort();
 return route.fulfill({status,headers,contentType:"application/json",body:JSON.stringify(d)});
 });
 return {page,errors,fail:()=>{failed=true}};
}
try{for(const width of [1280,360]){
 const {page,errors,fail}=await setup(width);await page.goto(base+"/editorial-central/");await page.locator("#recordsPanel").waitFor();await page.waitForFunction(()=>!document.getElementById("refresh").disabled);
 await page.locator("#pendingLink").click();await page.waitForFunction(()=>document.getElementById("noticeCount").textContent==="1");
 assert.equal(await page.locator("#headerNotifications").isVisible(),true);assert.equal(await page.locator("#headerNoticeCount").textContent(),"1");assert.match(await page.locator("#headerNotifications").getAttribute("aria-label"),/1 notificação/);
 const button=await page.locator("#refresh").boundingBox(),select=await page.locator("#filter").boundingBox();assert.equal(Math.round(button.height),44);if(width>640){assert.ok(Math.abs(button.y+button.height-select.y-select.height)<2)}else assert.ok(button.y>=select.y+select.height);
 await page.getByRole("button",{name:"Marcar como lida"}).click();await page.waitForFunction(()=>document.getElementById("noticeCount").textContent==="0");assert.equal(await page.locator("#headerNoticeCount").textContent(),"0");
 fail();await page.locator("#refresh").click();await page.waitForFunction(()=>document.getElementById("noticeStatus").textContent.includes("Falha simulada"));assert.equal(await page.locator("#headerNoticeCount").textContent(),"—");assert.match(await page.locator("#headerNotifications").getAttribute("aria-label"),/não confirmada/);
 await page.locator("#editorialBack").click();await page.waitForURL(u=>u.pathname==="/editorial-central/"&&u.searchParams.get("institution_id")===scope);await page.locator("#recordsPanel").waitFor();
 await page.locator("#diaryLink").click();await page.waitForFunction(()=>document.getElementById("editorialBack").href.includes("institution_id=school"));const d=await page.locator("#refresh").boundingBox(),a=await page.locator("#assignment").boundingBox();assert.equal(Math.round(d.height),44);if(width>760)assert.ok(Math.abs(d.y+d.height-a.y-a.height)<2);else assert.ok(d.y>=a.y+a.height);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.locator("#editorialBack").click();await page.locator("#recordsPanel").waitFor();await page.locator("#editorialLogin").click();await page.waitForURL(u=>u.pathname==="/editorial-central/"&&u.searchParams.get("institution_id")===scope);assert.deepEqual(errors,[]);await page.close();console.log("Retorno editorial, atualização e indicador:",width)
}
const anonymous=await setup(360,false);await anonymous.page.goto(base+"/login.html?return=editorial&institution_id=school");assert.equal(await anonymous.page.locator("#anna-back-link").getAttribute("href"),"editorial-central/?institution_id=school");await anonymous.page.close();
}finally{await browser.close()}
