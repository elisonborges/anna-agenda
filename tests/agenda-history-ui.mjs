import assert from "node:assert/strict";
import {createCipheriv,createHash,randomBytes} from "node:crypto";
import {gzipSync} from "node:zlib";
import {chromium} from "playwright";
const A="10000000-0000-4000-8000-000000000001",B="10000000-0000-4000-8000-000000000002",key=Buffer.alloc(32,7);
function pack(inst){
 const scope={institution_exists:true,institution_id:inst,academic_year:2027,past_year:true,all_assignments_closed:true,assignment_count:1,deletion_authorized:false};
 const raw=gzipSync([JSON.stringify({table:"_scope",row:scope}),...Array.from({length:24},(_,i)=>JSON.stringify({table:"agenda_daily_entries",row:{id:String(i),content:"Fictício "+i}}))].join("\n")+"\n");
 const meta=Buffer.from(JSON.stringify({format:1,kind:"agenda-year",scope:{institution_id:inst,academic_year:2027},bytes:raw.length,sha256:createHash("sha256").update(raw).digest("hex")}));
 const n=Buffer.alloc(4);n.writeUInt32BE(meta.length);const nonce=randomBytes(12),head=Buffer.concat([Buffer.from("ANNA-BACKUP-1\n"),nonce]),c=createCipheriv("aes-256-gcm",key,nonce);c.setAAD(head);return Buffer.concat([head,c.update(Buffer.concat([n,meta,raw])),c.final(),c.getAuthTag()]);
}
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})}),base="http://127.0.0.1:8080";
try{for(const width of [1280,360]){
 const page=await browser.newPage({viewport:{width,height:850}}),errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("https://**/*",async route=>{const u=new URL(route.request().url()),headers={"access-control-allow-origin":base,"access-control-allow-credentials":"true","access-control-allow-headers":"authorization"};if(route.request().method()==="OPTIONS")return route.fulfill({status:204,headers});const d=u.pathname.endsWith("/token")?{token:"fake"}:u.pathname.endsWith("/study-guides")?{institutions:[{institution_id:A,name:"Escola A",role:"institution_admin"},{institution_id:B,name:"Escola B",role:"institution_admin"},{institution_id:"teacher-only",name:"Escola C",role:"teacher"}]}:null;if(!d)return route.abort();return route.fulfill({status:200,headers,contentType:"application/json",body:JSON.stringify(d)})});
 await page.goto(base+"/arquivo-historico/?institution_id="+A);await page.locator("#workspace").waitFor();assert.equal(await page.locator("#org option").count(),2);
 const select=async(data,k=key)=>{await page.locator("#file").setInputFiles({name:"year.anna",mimeType:"application/octet-stream",buffer:data});await page.locator("#key").setInputFiles({name:"key.bin",mimeType:"application/octet-stream",buffer:k});await page.locator("#open").click()};
 await select(pack(A));await page.locator("#result").waitFor();assert.equal(await page.locator("#rows details").count(),20);await page.locator("#next").click();assert.equal(await page.locator("#rows details").count(),4);await page.locator("#search").fill("Fictício 23");assert.equal(await page.locator("#rows details").count(),1);
 await select(pack(B));await page.waitForFunction(()=>document.getElementById("status").textContent.includes("não pertence"));assert.equal(await page.locator("#result").isVisible(),false);
 await select(pack(A),Buffer.alloc(32,9));await page.waitForFunction(()=>document.getElementById("status").textContent.includes("Chave incorreta"));assert.equal(await page.locator("#result").isVisible(),false);
 await select(pack(A));await page.locator("#result").waitFor();await page.locator("#org").selectOption(B);assert.equal(await page.locator("#result").isVisible(),false);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);await page.close();console.log("Histórico: autenticação, escopo, chave e consulta",width);
}}finally{await browser.close()}
