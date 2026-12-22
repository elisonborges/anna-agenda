import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base='http://127.0.0.1:8080',browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
const institutions=[{institution_id:'a',institution_name:'Escola A',role:'institution_admin'},{institution_id:'b',institution_name:'Escola B',role:'manager'},{institution_id:'c',institution_name:'Escola C',role:'teacher'}];
try{
 for(const width of [1280,360]){
  const page=await browser.newPage({viewport:{width,height:900}}),requests=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**/*',async route=>{
   const u=new URL(route.request().url()),headers={'access-control-allow-origin':base,'access-control-allow-credentials':'true','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'GET,OPTIONS'};
   if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
   let d;
   if(u.pathname.endsWith('/token'))d={token:'test'};
   else if(u.pathname.endsWith('/access'))d={authorized:true,institutions};
   else if(u.pathname.endsWith('/distribution')||u.pathname.endsWith('/editorial-distribution')){requests.push(u.searchParams.get('institution_id'));d={delivery_enabled:false,recipients:[],assignments:[],documents:[],history:[]};}
   else if(u.pathname.endsWith('/institutional-report')){requests.push(u.searchParams.get('institution_id'));d={institution:{name:'Escola B'},period:{from:'2027-01-01',to:'2027-01-02'},daily:{},printing:{},teachers:[],teacher_count:0}}
   else return route.abort();
   return route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(d)});
  });
  for(const [path,visible] of [['central-distribuicao','#workspace'],['acompanhamento','#report']]){
   await page.goto(base+'/'+path+'/?institution_id=b');await page.locator(visible).waitFor();
   assert.equal(requests.at(-1),'b');assert.equal(await page.locator('#institution').inputValue(),'b');
   const before=requests.length;
   await page.goto(base+'/'+path+'/?institution_id=c');
   await page.getByText('Instituição não autorizada. Volte à Administração.',{exact:true}).waitFor();
   assert.equal(requests.length,before);assert.equal(await page.locator(visible).isVisible(),false);
  }
  await page.goto(base+'/atribuicoes-importacao/?institution_id=c');await page.locator('#workspace').waitFor();
  assert.equal(await page.locator('#institution').inputValue(),'');assert.equal(await page.locator('#file').isDisabled(),true);
  await page.locator('#institution').selectOption('b');assert.equal(await page.locator('#file').isEnabled(),true);
  assert.deepEqual(errors,[]);await page.close();console.log('Escopo administrativo e acesso indevido rejeitado:',width);
 }
}finally{await browser.close()}
