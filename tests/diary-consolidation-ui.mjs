import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base='http://127.0.0.1:8080',browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
const school={id:'school-a',name:'Escola fictícia'},assignment={id:'assign-a',grade:'5º',classroom:'A',subject:'Ciências',teacher_name:'Docente fictício',active:true,can_import:true},entry={entry_id:'entry-a',agenda_date:'2027-03-15',lesson_count:1,confirmed_at:'yes',taught_content:'Aula fictícia',source_changed:true,can_confirm:true,editorial_status:'approved'},target={assignment_id:assignment.id,year:2027};
const totals={expected_lessons:10,expected_minutes:500,elapsed_lessons:4,confirmed_lessons:1,missing_dates:1,unconfirmed_dates:1,partial_dates:0,extra_dates:0,unplanned_dates:0,changed_dates:1};
try{
 for(const width of [1280,360]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],calls=[];let role='teacher',closed=false;
  await page.clock.setFixedTime(new Date('2027-05-15T15:00:00Z'));page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**/*',async route=>{
   const u=new URL(route.request().url()),method=route.request().method(),headers={'access-control-allow-origin':base,'access-control-allow-credentials':'true','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'GET,POST,PATCH,PUT,OPTIONS'};
   if(method==='OPTIONS')return route.fulfill({status:204,headers});
   let d;const p=u.pathname;
   if(p.endsWith('/token'))d={token:'mock'};
   else if(p.endsWith('/access'))d={authorized:true,institutions:[{institution_id:school.id,institution_name:school.name,role},{institution_id:'school-b',institution_name:'Outra escola',role}]};
   else{
    calls.push({p,method,...Object.fromEntries(u.searchParams)});assert.equal(u.searchParams.get('institution_id'),school.id);
    if(p.endsWith('/pending-tasks'))d={role,total:2,counts:{diary_changed:1,diary_closure:1},tasks:[{id:entry.entry_id,kind:'diary',category:'diary_changed',title:'Ciências',detail:'5º A',target:{...target,entry_id:entry.entry_id}},{id:'closure-a',kind:'diary_closure',category:'diary_closure',title:'Ciências',detail:'Março a abril',target:{...target,period_start:'2027-03-01',period_end:'2027-04-30'}}],pagination:{offset:0,limit:30,has_more:false}};
    else if(p.endsWith('/notifications'))d={notifications:[]};
    else if(p.endsWith('/class-diary'))d={institution:school,year:2027,assignments:[assignment],selected:u.searchParams.has('assignment_id')?assignment:null,entries:u.searchParams.has('assignment_id')?[entry]:[],...(u.searchParams.get('compact')==='1'?{compact:true}:{})};
    else if(p.endsWith('/calendar')){
     const selected=u.searchParams.has('assignment_id')?assignment:null;
     const plan={configured:!!selected,totals,rows:[{date:'2027-03-15',planned:1,confirmed:1,expected_minutes:50,source_changed:true,status:'changed',slots:[{start:'07:00',end:'07:50'}]},{date:'2027-03-16',planned:1,confirmed:0,expected_minutes:50,status:'missing',slots:[]}]};
     d=u.searchParams.get('summary')==='1'?{institution:school,year:2027,today:'2027-05-15',selected:{id:assignment.id},calendar_configured:true,schedule_configured:true,plan:{configured:true,totals}}:{institution:school,year:2027,today:'2027-05-15',manager:role==='manager',assignments:[assignment],selected,calendar:{start:'2027-01-01',end:'2027-12-31',exceptions:[]},schedule:selected?{weekly:[],exceptions:[]}:null,plan};
    }
    else if(p.endsWith('/closure')){
     assert.equal(u.searchParams.get('mode'),'bimonthly');assert.equal(u.searchParams.get('index'),'2');
     const preview={configured:true,ready:true,metadata:{institution:school.name,year:2027,teacher:assignment.teacher_name,grade:assignment.grade,classroom:assignment.classroom,subject:assignment.subject,start:'2027-03-01',end:'2027-04-30'},totals:{confirmed_lessons:1,confirmed_dates:1,expected_lessons:1,expected_minutes:50},pending:[],entries:[{date:entry.agenda_date,lessons:1,content:entry.taught_content}]};if(method==='POST'){assert.equal(route.request().postDataJSON().action,'close');closed=true;}
     d={manager:true,can_submit:false,today:'2027-05-15',bounds:{lo:'2027-03-01',hi:'2027-04-30'},records:[],closure:{id:'closure-a',status:closed?'closed':'submitted',revision:1,snapshot:preview,updated_at:'2027-05-15'},history:[],preview};
    }else return route.abort();
   }
   return route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(d)});
  });
  await page.goto(base+'/pendencias/?institution_id='+school.id);
  await page.getByText('Diário a reconferir',{exact:true}).last().waitFor();
  const a=page.locator('#tasks article').filter({hasText:'Diário a reconferir'}).getByRole('link');
  assert.match(await a.getAttribute('href'),/entry_id=entry-a/);await a.click();
  await page.locator('#annualPlan').waitFor();await page.getByText('Indicadores do ano inteiro, independentes do filtro mensal abaixo.').waitFor();
  assert.match(await page.locator('#planMetrics').textContent(),/Datas sem lançamento/);
  assert.equal(await page.locator('[data-entry-id="entry-a"] details').getAttribute('open'),'');
  const planCalls=calls.filter(x=>x.summary==='1').length;await page.locator('#diaryMonth').selectOption('03');await page.getByText('Diário atualizado.',{exact:true}).waitFor();assert.equal(calls.filter(x=>x.summary==='1').length,planCalls);assert.ok(calls.some(x=>x.compact==='1'));
  await page.locator('#planLink').click();await page.locator('#planPanel').waitFor();
  await page.locator('#filter').selectOption('pending');await page.getByText('Agenda alterada após confirmação',{exact:false}).last().waitFor();
  await page.locator('#planRows tr').filter({hasText:'Sem registro'}).getByRole('link').click();await page.locator('#annualPlan').waitFor();await page.waitForFunction(()=>document.getElementById('manualDate').value==='2027-03-16');
  role='manager';await page.goto(base+'/pendencias/?institution_id='+school.id);
  const c=page.locator('#tasks article').filter({hasText:'Fechamento do Diário'}).getByRole('link');await c.waitFor();assert.match(await c.getAttribute('href'),/mode=bimonthly&index=2/);await c.click();await page.locator('#state').getByText('Encaminhado',{exact:false}).waitFor();await page.locator('#confirmed').check();await page.getByRole('button',{name:'Aprovar e fechar'}).click();await page.getByText('Fechado · versão 1').waitFor();assert.equal(await page.getByRole('button',{name:'Baixar XLSX'}).count(),1);
  for(const path of ['diario-classe','calendario-letivo','diario-fechamento','diario-relatorios','diario-curriculo','diario-assistente','diario-integracoes','pendencias']){
   const n=calls.length;await page.goto(base+'/'+path+'/?institution_id=outside&year=2027&assignment_id=assign-a');await page.getByText('Instituição não autorizada.',{exact:false}).waitFor();assert.equal(calls.length,n,path+' não pode consultar outra escola');
  }
  assert.deepEqual(errors,[]);console.log('Diário integrado: pendências, calendário, fechamento e isolamento',width);await page.close();
 }
}finally{await browser.close()}
