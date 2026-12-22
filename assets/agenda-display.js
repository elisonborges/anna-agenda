import {AUTH,API,tokenOf,selectRequestedInstitution} from './agenda-access.js';
import {formatDateBR,formatDateTimeBR} from './agenda-date.js';
const $=id=>document.getElementById(id),endpoint=API.replace('/access','/display'),q=new URLSearchParams(location.search);
const labels={inicio_aulas:'Início das aulas',encerramento_aulas:'Encerramento das aulas',avaliacoes:'Calendário de avaliações',reuniao:'Reunião escolar',evento_escolar:'Evento escolar',feriado:'Feriado',sem_aulas:'Dia sem aulas',comunicado_secretaria:'Consulte a secretaria escolar',alteracao_horario:'Alteração de horário escolar'};
const states={revoked:'Revogado',disabled:'Desabilitado',expired:'Expirado',scheduled:'Programado',active:'Na janela autorizada'};
let token,busy=false,state=null,requestId=null,master=false;
const status=(s,error=false)=>{$('status').textContent=s;$('status').classList.toggle('error',error)};
const scope=()=>$('institution').value;
const validID=s=>/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(s||'');
function preview(){const d=$('eventDate').value;$('preview').textContent='AGENDA · '+labels[$('template').value]+(d?' · '+formatDateBR(d):'')+($('eventTime').value?' às '+$('eventTime').value:'')}
function lock(v){busy=v;for(const e of document.querySelectorAll('#scope input,#scope select,#scope button,#publishForm input,#publishForm select,#publishForm button,#history button'))e.disabled=v}
async function call(method='GET',body){const r=await fetch(endpoint+'?'+new URLSearchParams({institution_id:scope()}),{method,cache:'no-store',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});const j=await r.json();if(!r.ok)throw Error(j.error||'Não foi possível concluir');return j}
function element(tag,text,parent){const n=document.createElement(tag);n.textContent=text;parent.append(n);return n}
function draw(){
 $('policy').textContent=state.enabled?'Integração liberada':'Integração desativada';$('toggle').hidden=!state.master;$('toggle').textContent=state.enabled?'Desativar integração':'Ativar integração';
 $('publishPanel').hidden=!state.enabled||!state.agenda_enabled;$('historyPanel').hidden=false;$('calendarLink').href='../calendario-letivo/?'+new URLSearchParams({institution_id:scope()});
 const host=$('history');host.replaceChildren();
 for(const x of state.publications){const row=element('div','',host);row.className='entry';const info=element('div','',row);element('strong',labels[x.template]+' · '+formatDateBR(x.event_date)+' · '+(states[x.status]||'Indisponível'),info);element('small','Exibição: '+formatDateTimeBR(x.starts_at)+' a '+formatDateTimeBR(x.ends_at),info);element('small','Canal: '+x.channel_id+' · Tela: '+x.screen_id,info);if(['scheduled','active'].includes(x.status)){const b=element('button','Revogar',row);b.className='warn';b.onclick=()=>action(async()=>{if(!confirm('Revogar imediatamente este aviso? Ele permanecerá no histórico.'))return;await call('PATCH',{id:x.id});await refresh();status('Aviso revogado. A tela o removerá na próxima atualização ou no fim da autorização temporária.')})}}
 if(!state.publications.length)element('p','Nenhuma publicação nesta instituição.',host);
}
async function refresh(){state=await call();draw()}
async function action(fn){if(busy)return;lock(true);try{await fn()}catch(e){status(e.message,true)}finally{lock(false)}}
for(const [v,t] of Object.entries(labels))$('template').add(new Option(t,v));
for(const id of ['template','eventDate','eventTime'])$(id).addEventListener('input',preview);
$('institution').onchange=()=>action(async()=>{$('channel').value=$('screen').value='';$('confirm').checked=false;requestId=null;$('publishPanel').hidden=$('historyPanel').hidden=true;$('history').replaceChildren();$('toggle').hidden=true;await refresh();status('Instituição atualizada.')});
$('reload').onclick=()=>action(async()=>{await refresh();status('Histórico atualizado.')});
$('toggle').onclick=()=>action(async()=>{if(!state?.master)return;const next=!state.enabled;if(!confirm(next?'Liberar a integração nesta unidade? Nenhum aviso será publicado automaticamente.':'Desativar a integração e encerrar todos os avisos vigentes?'))return;await call('PUT',{enabled:next});await refresh();status(next?'Integração habilitada. Nenhum aviso foi publicado.':'Integração desabilitada.')});
$('publishForm').onsubmit=e=>{e.preventDefault();action(async()=>{
 if(!state?.enabled||!$('confirm').checked)throw Error('Confirme a autorização deste aviso.');
 const channel=$('channel').value.trim(),screen=$('screen').value.trim();if(!validID(channel)||!validID(screen))throw Error('Informe identificadores válidos da tela e do canal.');
 const starts=$('starts').value+'-03:00',ends=$('ends').value+'-03:00';if(!Number.isFinite(Date.parse(starts))||!Number.isFinite(Date.parse(ends))||Date.parse(ends)<=Date.parse(starts)||Date.parse(ends)<=Date.now()||Date.parse(ends)-Date.parse(starts)>31*86400000)throw Error('Revise o início e fim: vigência máxima de 31 dias, com término futuro.');
 if(!confirm('Programar este aviso exclusivamente na tela indicada?'))return;
 requestId??=crypto.randomUUID();await call('POST',{id:requestId,channel_id:channel,screen_id:screen,template:$('template').value,event_date:$('eventDate').value,event_time:$('eventTime').value||null,starts_at:starts,ends_at:ends,confirmed:true});
 requestId=null;$('confirm').checked=false;await refresh();status('Aviso programado e registrado na auditoria.');
})};
for(const e of $('publishForm').querySelectorAll('input,select'))e.addEventListener('change',()=>{requestId=null});
try{
 const r=await fetch(AUTH+'/token',{credentials:'include',cache:'no-store'});token=tokenOf(await r.json());if(!r.ok||!token)throw Error('Entre pelo Portal AnnA One.');
 const ar=await fetch(API,{headers:{Authorization:'Bearer '+token},cache:'no-store'}),a=await ar.json();if(!ar.ok||!a.authorized)throw Error('Acesso à Agenda não autorizado.');
 master=a.is_master===true;
 for(const i of a.institutions||[])if(master||i.role==='institution_admin')$('institution').add(new Option(i.institution_name,i.institution_id));
 selectRequestedInstitution($('institution'),q.get('institution_id'));
 if(validID(q.get('channel_id'))&&validID(q.get('screen_id'))&&q.get('institution_id')===scope()){$('channel').value=q.get('channel_id');$('screen').value=q.get('screen_id')}
 if(Object.hasOwn(labels,q.get('template')))$('template').value=q.get('template');
 if(/^20\d\d-\d\d-\d\d$/.test(q.get('event_date')||''))$('eventDate').value=q.get('event_date');
 preview();await refresh();$('scope').hidden=false;status('Acesso confirmado.');
}catch(e){$('login').hidden=false;status(e.message,true)}
