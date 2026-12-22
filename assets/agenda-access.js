export const AUTH = 'https://ep-spring-snow-b6mci3yx.neonauth.c-2.sa-east-1.aws.neon.tech/neondb/auth';
export const API = 'https://anna-one-auditoria.elisonborg.workers.dev/v1/agenda/access';
export const LOGIN = 'https://annaone.com.br/app/login-neon.html?next=agenda';
export const PORTAL = 'https://annaone.com.br/app/';
export const RECOVERY = PORTAL + 'password-recovery.html';
const managers = new Set(['master','institution_admin','manager','coordinator','coordenacao','coordenador']);
export const sessionUser = s => s?.user || s?.data?.user || s?.session?.user || s?.data?.session?.user || null;
export const tokenOf = t => typeof t === 'string' ? t : t?.token || t?.data?.token || t?.access_token || t?.data?.access_token;
export function editorialDestination(institution='') {
 const q=new URLSearchParams();
 if(institution) q.set('institution_id',institution);
 return 'editorial-central/'+(q.size?'?'+q:'');
}
export function readReturn(params,stored=null){
 // Only retain the existing named editorial route, never an arbitrary URL or old invite token.
 if(params.get('return')==='editorial')return {view:'editorial',institution:(params.get('institution_id')||'').slice(0,128)};
 if(stored?.view==='editorial'&&typeof stored.institution==='string') return {view:'editorial',institution:stored.institution.slice(0,128)};
 return null;
}
export function destination(access,requested){
 if(access?.authorized!==true)return null;
 const institutions=Array.isArray(access.institutions)?access.institutions:[];
 const master=access.is_master===true;
 if(requested?.view==='editorial'){
  const eligible=institutions.filter(i=>managers.has(i.role)||i.role==='teacher');
  const selected=eligible.find(i=>i.institution_id===requested.institution);
  if(requested.institution&&!selected)throw Error('Instituição não autorizada para o ambiente editorial. Volte ao Portal ou acesse seu ambiente habitual.');
  if(master||eligible.length)return editorialDestination(selected?.institution_id||'');
 }
 if(master||institutions.some(i=>managers.has(i.role)))return 'administracao/';
 if(institutions.some(i=>i.role==='reviewer'))return 'revisora/';
 if(institutions.some(i=>i.role==='teacher'))return 'minha-agenda/';
 if(institutions.some(i=>i.role==='technician'))return 'reprografia/';
 return null;
}
export async function verifyAccess(fetcher=fetch){
 const s=await fetcher(AUTH+'/get-session',{credentials:'include',cache:'no-store'});
 if(s.status===401||s.status===403)return {state:'anonymous'};
 if(!s.ok)throw Error('Não foi possível consultar a sessão central. Tente novamente.');
 const session=await s.json();
 if(!sessionUser(session)?.id)return {state:'anonymous'};
 const r=await fetcher(AUTH+'/token',{credentials:'include',cache:'no-store'});
 if(r.status===401||r.status===403)return {state:'anonymous'};
 if(!r.ok)throw Error('Não foi possível renovar a sessão central. Tente novamente.');
 const token=tokenOf(await r.json());
 if(typeof token!=='string'||!token)return {state:'anonymous'};
 const a=await fetcher(API,{headers:{Authorization:'Bearer '+token},cache:'no-store'});
 if(a.status===401)return {state:'anonymous'};
 if(a.status===403)return {state:'denied'};
 if(!a.ok)throw Error('A autorização da Agenda está indisponível. Tente novamente.');
 const access=await a.json();
 if(access?.authorized!==true)return {state:'denied'};
 return {state:'authorized',access};
}
export async function signOutCentral(){
 const {createAuthClient}=await import('https://esm.sh/@neondatabase/auth@0.5.0-beta?bundle');
 const auth=createAuthClient(AUTH);
 const res=await auth.signOut();
 if(res?.error)throw Error('Falha no encerramento.');
 const remaining=await auth.getSession();
 if(remaining?.error||sessionUser(remaining))throw Error('Sessão não confirmada como encerrada.');
}

// An explicit institution in an internal link is a constraint, not a hint.
// Never silently operate in another school if access was revoked.
export function selectRequestedInstitution(picker,requested){
 if(requested){if(!Array.from(picker.options).some(o=>o.value===requested))throw Error("Instituição não autorizada. Volte ao seu ambiente e selecione uma instituição disponível.");picker.value=requested;}
 if(!picker.value)throw Error("Nenhuma instituição autorizada.");
 return picker.value;
}
