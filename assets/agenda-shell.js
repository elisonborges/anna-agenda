import {PORTAL,signOutCentral} from './agenda-access.js';
// The operational pages retain their specific authorization and scope checks.
// This shell adds consistent, verified logout without obtaining another token.
const header=document.querySelector('header.anna-top');
if(header&&!document.getElementById('signOut')){
 const existing=document.getElementById('agenda-shell-actions');
 const actions=existing||document.createElement('div');
 if(!existing){actions.id='agenda-shell-actions';actions.className='agenda-shell-actions';
  const children=[...header.children].filter(x=>!x.classList.contains('brand'));
  for(const child of children)actions.append(child);
  header.append(actions);
 }
 const button=document.createElement('button');button.type='button';button.className='anna-back agenda-logout';button.textContent='Sair';button.id='agendaSignOut';
 const notice=document.createElement('p');notice.className='agenda-logout-notice';notice.setAttribute('role','status');notice.hidden=true;
 actions.append(button,notice);
 button.addEventListener('click',async()=>{
  const main=document.querySelector('main');if(button.disabled)return;
  button.disabled=true;button.textContent='Saindo…';notice.hidden=true;if(main)main.inert=true;
  try{await signOutCentral();try{sessionStorage.removeItem('anna-agenda-return-v1')}catch{}location.replace(PORTAL+'login-neon.html?signed_out=1')}
  catch{button.disabled=false;button.textContent='Sair';notice.hidden=false;notice.textContent='Não foi possível confirmar o encerramento da sessão. Tente novamente.';if(main)main.inert=false}
 });
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
