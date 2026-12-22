// Stable event ID for a deliberate physical-print confirmation. A failed response
// keeps the same operation available for retry on this page; a new confirmation
// is generated only after success. Downloading and printing do not call this.
export function createPrintConfirmation({ask=prompt,approve=confirm,uuid=()=>crypto.randomUUID()}={}){
 const pending=new Map();
 return async function confirmCopies(job,scope,send){
  const key=scope+":"+job.id;
  let event=pending.get(key);
  if(event){
   if(!approve("Há uma confirmação pendente de "+event.copies+" cópia(s). Repetir a mesma operação sem duplicar o registro?"))return false;
  }else{
   const remaining=Math.max(1,Math.min(500,Number(job.copies)-Number(job.printed_copies||0)));
   const value=ask("Quantidade de NOVAS cópias efetivamente impressas (1 a 500):",String(remaining));
   if(value===null)return false;
   const copies=Number(value);
   if(!Number.isInteger(copies)||copies<1||copies>500)throw Error("Informe um número inteiro entre 1 e 500.");
   if(!approve("Registrar mais "+copies+" cópia(s) para este documento?"))return false;
   event={id:job.id,copies,confirmed:true,event_id:uuid()};pending.set(key,event);
  }
  try{await send(event);pending.delete(key);return true;}
  catch{throw Error("Não foi possível confirmar o registro. Repita a confirmação nesta tela para tentar novamente sem duplicar cópias.")}
 };
}
