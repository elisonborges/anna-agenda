import {LOGIN,readReturn,editorialDestination,destination,verifyAccess,signOutCentral} from './agenda-access.js';
const $=id=>document.getElementById(id);
const key='anna-agenda-return-v1';
function loadStored(){try{return JSON.parse(sessionStorage.getItem(key)||'null')}catch{return null}}
function clearStored(){try{sessionStorage.removeItem(key)}catch{}}
const params=new URLSearchParams(location.search);
const requested=readReturn(params,loadStored());
if(requested&&params.get('return')==='editorial')$('anna-back-link').setAttribute('href',editorialDestination(requested.institution));
$('portalLogin').href=LOGIN;
$('portalLogin').addEventListener('click',()=>{try{if(requested)sessionStorage.setItem(key,JSON.stringify(requested));else clearStored()}catch{}});
async function check(){
 $('retry').disabled=true;$('status').textContent='Validando sessão e permissões do Portal…';$('switchAccount').hidden=true;
 try{
  const result=await verifyAccess();
  if(result.state==='authorized'){
   const target=destination(result.access,requested);
   if(target){clearStored();location.replace(target);return}
  }
  if(result.state==='anonymous'){
   $('status').textContent='Entre no Portal AnnA One com sua conta institucional. Depois do login, você será encaminhado ao ambiente autorizado.';
  }else{
   $('status').textContent='Sua conta não possui acesso ativo ao AnnA Agenda. Solicite a liberação à administração da sua instituição.';
   $('switchAccount').hidden=false;
  }
 }catch(e){$('status').textContent=e.message||'Não foi possível validar o acesso. Tente novamente.';if(requested&&e.message.startsWith('Instituição não autorizada')){clearStored();$('anna-back-link').href='./';$('anna-back-link').textContent='Acessar meu ambiente';}}
 finally{$('retry').disabled=false;$('controls').hidden=false}
}
$('retry').addEventListener('click',check);
$('switchAccount').addEventListener('click',async()=>{
 $('switchAccount').disabled=true;
 try{await signOutCentral();clearStored();location.replace(LOGIN)}
 catch{$('status').textContent='Não foi possível encerrar a sessão. Tente novamente.';$('switchAccount').disabled=false}
});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
check();
