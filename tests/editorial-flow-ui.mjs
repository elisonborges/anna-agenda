import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base='http://127.0.0.1:8080',browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
const content={classContent:'Conteúdo de teste',classActivity:'Atividade',homeActivity:'Casa'};
const assignment={id:'assignment-a',grade:'5º',classroom:'A',subject:'Ciências',academic_year:2027};
const institution='school-a',day='2027-03-15';
try{
 for(const width of [1280,360]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],writes=[],scopeCalls=[];
  let role='teacher',record=null,job=null,delivery=null,failedOnce=false;
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',async d=>{if(d.type()==='prompt')await d.accept('2');else await d.accept()});
  await page.route('https://**/*',async route=>{
   const u=new URL(route.request().url()),method=route.request().method(),headers={'access-control-allow-origin':base,'access-control-allow-credentials':'true','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'GET,POST,PATCH,OPTIONS'};if(method==='OPTIONS')return route.fulfill({status:204,headers});
   let d,status=200;const p=u.pathname;
   if(p.endsWith('/token'))d={token:'mock'};
   else if(p.endsWith('/access'))d={authorized:true,institutions:[{institution_id:'technical-other',institution_name:'Outra escola',role:'technician'},{institution_id:institution,institution_name:'Escola fictícia',role}]};
   else{
    scopeCalls.push(u.searchParams.get('institution_id'));assert.equal(scopeCalls.at(-1),institution);
    const b=method==='GET'?null:route.request().postDataJSON();if(b)writes.push({p,b});
    if(p.endsWith('/daily-entries')&&method==='GET'){const summary=u.searchParams.get('summary')==='1';const metadata=record?{id:record.id,assignment_id:record.assignment_id,grade:record.grade,classroom:record.classroom,subject:record.subject,agenda_date:record.agenda_date,status:record.status,summary_only:true}:null;d={manager:role==='manager',assignments:role==='teacher'?[assignment]:[],entries:record?[summary?metadata:record]:[],pagination:{has_more:false}};}
    else if(p.endsWith('/daily-entries')&&method==='POST'){assert.equal(b.agenda_date,day);record={...assignment,id:'record-a',assignment_id:assignment.id,agenda_date:day,status:'draft',content:b.content};d={id:record.id};status=201}
    else if(p.endsWith('/daily-entries')&&method==='PATCH'){assert.equal(b.id,record.id);if(b.action==='submit'){record.status='submitted';record.content=b.content}else if(b.action==='return'){record.status='needs_clarification';record.review_note=b.note;record.review_content=b.content}else if(b.action==='approve'){record.status='approved';record.review_content=b.content}else record.content=b.content;d={id:record.id}}
    else if(p.endsWith('/daily-entries/suggest')){d={suggestion:{...record.content,classContent:'Conteúdo revisado por IA'},requires_human_review:true};}
    else if(p.endsWith('/daily-entries/compile'))d={institution:'Escola fictícia',grade:'5º',classroom:'A',day,pending:0,missing_subjects:['Artes'],entries:[{id:record.id,subject:record.subject,content:record.review_content}]};
    else if(p.endsWith('/print-jobs')&&method==='GET')d={jobs:job?[job]:[]};
    else if(p.endsWith('/print-jobs')&&method==='POST'){job={id:'job-a',grade:'5º',classroom:'A',agenda_date:day,copies:b.copies,printed_copies:0,snapshot:{institution:'Escola fictícia',entries:[{subject:'Ciências',content:record.review_content}]}};d={id:job.id};status=201}
    else if(p.endsWith('/print-jobs')&&method==='PATCH'){if(!failedOnce){failedOnce=true;job.printed_copies+=b.copies;status=503;d={error:'Resposta perdida'}}else{assert.equal(b.event_id,writes.filter(x=>x.p.endsWith('/print-jobs')&&x.b.event_id)[0].b.event_id);d={saved:true,repeated:true}}}
    else if(p.endsWith('/editorial-distribution')&&method==='GET')d={documents:[{id:job.id,title:'Agenda diária',kind:'daily_agenda',grade:'5º',classroom:'A',agenda_date:day}],recipients:[{user_id:'teacher-a',display_name:'Docente atual',role:'teacher'},{user_id:'teacher-old',display_name:'Docente ano anterior',role:'teacher'}],assignments:[{user_id:'teacher-a',grade:'5º',classroom:'A',academic_year:2027},{user_id:'teacher-old',grade:'5º',classroom:'A',academic_year:2026}],history:[]};
    else if(p.endsWith('/editorial-distribution')&&method==='POST'){assert.deepEqual(b.recipient_ids,['teacher-a']);assert.equal(b.job_id,job.id);delivery={...job,id:'delivery-a',read_at:null};d={queued:1,already_queued:0}}
    else if(p.endsWith('/communications')&&method==='GET')d={documents:[{id:'comm-a',status:'approved',content:{fields:{titulo:'Comunicado fictício',texto:'Texto de teste'}}},{id:'comm-b',status:'review',content:{fields:{titulo:'Em revisão',texto:'Original'}}}],events:[]};
    else if(p.endsWith('/communication-suggest')){assert.equal(b.id,'comm-b');d={suggestion:{texto:'Sugestão fictícia'},requires_human_review:true}}
    else if(p.endsWith('/communication-print')&&method==='POST'){assert.equal(b.id,'comm-a');d={id:'comm-job'};status=201}
    else if(p.endsWith('/editorial-inbox')&&method==='GET')d={documents:delivery?[delivery]:[]};
    else if(p.endsWith('/editorial-inbox')&&method==='PATCH'){assert.equal(b.id,delivery.id);delivery.read_at='2027-03-15T12:00:00Z';d={saved:true}}
    else return route.abort();
   }
   return route.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(d)});
  });
  const editorial=base+'/editorial-central/?institution_id='+institution;
  await page.goto(editorial+'&view=editor');await page.locator('#editor').waitFor();
  await page.locator('#day').fill(day);await page.locator('#fclassContent').fill(content.classContent);await page.locator('#save').click();
  await page.getByText('Rascunho salvo. Você já pode enviar à revisão.').waitFor();assert.equal(await page.locator('#day').inputValue(),day);
  await page.locator('#submit').click();await page.getByText('Lançamento enviado à revisão.',{exact:false}).waitFor();
  role='manager';await page.goto(editorial);await page.locator('#entries .record').click();await page.locator('#note').fill('Confira a atividade');await page.getByRole('button',{name:'Devolver ao professor'}).click();await page.getByText('Registro devolvido com justificativa ao professor.').waitFor();
  role='teacher';await page.goto(editorial);await page.locator('#entries .record').click();await page.locator('#review').waitFor();assert.equal(await page.locator('#note').inputValue(),'Confira a atividade');await page.getByRole('button',{name:'Editar lançamento'}).click();await page.locator('#fclassActivity').fill('Atividade corrigida');await page.locator('#submit').click();await page.getByText('Lançamento enviado à revisão.',{exact:false}).waitFor();
  role='manager';await page.goto(editorial);await page.locator('#entries .record').click();await page.getByRole('button',{name:'Solicitar revisão por IA'}).click();await page.getByRole('button',{name:'Aceitar sugestão sem editar'}).waitFor();assert.equal(record.status,'submitted');assert.equal(await page.locator('#rclassContent').inputValue(),'Conteúdo revisado por IA');await page.locator('#rclassContent').fill('Ajuste humano');await page.getByRole('button',{name:'Aprovar revisão humana'}).waitFor();await page.getByRole('button',{name:'Restaurar texto original'}).click();assert.equal(await page.locator('#rclassContent').inputValue(),content.classContent);await page.getByRole('button',{name:'Solicitar revisão por IA'}).click();await page.getByRole('button',{name:'Aceitar sugestão sem editar'}).click();await page.getByText('Revisão aprovada.',{exact:false}).waitFor();assert.equal(record.review_content.classContent,'Conteúdo revisado por IA');assert.ok(writes.filter(x=>x.b.action==='approve').at(-1).b.note.includes('IA aceita sem edição'));
  await page.locator('#tabCompile').click();await page.locator('#cg').fill('5º');await page.locator('#cc').fill('A');await page.locator('#cd').fill(day);await page.locator('#generate').click();await page.getByText('Atribuições sem lançamento nesta data: Artes.',{exact:false}).waitFor();await page.locator('#copies').fill('3');await page.locator('#validated').check();await page.locator('#release').click();await page.getByRole('link',{name:'Distribuir na caixa interna'}).waitFor();
  assert.match(await page.getByRole('link',{name:'Abrir na reprografia'}).getAttribute('href'),/task=job-a/);
  await page.getByRole('link',{name:'Distribuir na caixa interna'}).click();await page.locator('#workspace').waitFor();assert.equal(await page.locator('#document').inputValue(),job.id);await page.locator('#grade').selectOption('5º');await page.locator('#classroom').selectOption('A');assert.equal(await page.getByText('Docente ano anterior').count(),0);await page.locator('#all').click();await page.locator('#queue').click();await page.getByText('1 novos envios agendados.').waitFor();
  role='teacher';await page.goto(base+'/caixa-editorial/?institution_id='+institution+'&from=teacher');await page.getByText('1 documento(s) · 1 não lidos').waitFor();await page.getByRole('button',{name:'Marcar como lido'}).click();await page.getByText('1 documento(s) · 0 não lidos').waitFor();assert.equal(await page.locator('#agendaSignOut').count(),1);
  role='technician';await page.goto(base+'/reprografia/?institution_id='+institution+'&task=job-a');await page.locator('#workspace').waitFor();await page.getByRole('button',{name:'Registrar cópias realizadas'}).click();await page.getByText('Não foi possível confirmar o registro.',{exact:false}).waitFor();await page.getByRole('button',{name:'Registrar cópias realizadas'}).click();await page.getByText('Cópias registradas com sucesso.').waitFor();assert.equal(job.printed_copies,2);
  role='manager';await page.goto(base+'/comunicacao-escolar/?institution_id='+institution+'&task=comm-a');await page.locator('#protectedMain').waitFor();await page.getByRole('button',{name:'Liberar à Reprografia'}).click();await page.getByText('Documento liberado. Use Reprografia ou Distribuição para continuar.').waitFor();
  assert.match(await page.locator('#printLink').getAttribute('href'),/institution_id=school-a&task=comm-job/);assert.match(await page.locator('#distributionLink').getAttribute('href'),/institution_id=school-a&job_id=comm-job/);assert.deepEqual(errors,[]);
  await page.locator('#documentos').selectOption('comm-b');await page.locator('#abrirNeon').click();await page.getByRole('button',{name:'Solicitar revisão por IA'}).click();await page.getByRole('button',{name:'Aceitar sugestão sem editar'}).waitFor();assert.equal(await page.locator('#texto').inputValue(),'Sugestão fictícia');await page.locator('#texto').fill('Revisão humana');await page.getByRole('button',{name:'Aprovar',exact:true}).waitFor();await page.getByRole('button',{name:'Restaurar original'}).click();assert.equal(await page.locator('#texto').inputValue(),'Original');assert.equal(writes.filter(x=>x.p.endsWith('/communication-suggest')).length,1);assert.deepEqual(errors,[]);
  console.log('Fluxo editorial completo, entrega e retry idempotente:',width);await page.close();
 }
}finally{await browser.close()}
