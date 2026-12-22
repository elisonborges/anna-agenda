// Dates of school activities are calendar dates: never convert them via UTC.
// Only display changes; inputs, API payloads, database values and archive data stay ISO.
const valid=(y,m,d)=>{if(m<1||m>12||d<1)return false;const n=[31,(y%4===0&&(y%100!==0||y%400===0))?29:28,31,30,31,30,31,31,30,31,30,31];return d<=n[m-1]};
export function formatDateBR(value){
 if(value===null||value===undefined||value==="")return "";
 const s=String(value),match=/^(\d{4})-(\d{2})-(\d{2})(?=$|[T ])/.exec(s);
 if(!match)return s;
 const [,y,m,d]=match;if(!valid(+y,+m,+d))return s;
 return d+"/"+m+"/"+y;
}
export function formatDateTimeBR(value){
 if(value===null||value===undefined||value==="")return "";
 const s=String(value);
 if(/^\d{4}-\d{2}-\d{2}$/.test(s))return formatDateBR(s);
 const local=/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}(?::\d{2})?)(?:\.\d+)?$/.exec(s);if(local)return formatDateBR(local[1])+", "+local[2];
 const normalized=s.replace(/^(\d{4}-\d{2}-\d{2}) /,"$1T").replace(/([+-]\d{2})$/,"$1:00");
 const date=new Date(normalized);if(!Number.isFinite(+date))return s;
 return new Intl.DateTimeFormat("pt-BR",{timeZone:"America/Fortaleza",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).format(date);
}
// For system-generated context strings (not editable pedagogical content).
export function formatDateContextBR(value){return String(value??"").replace(/(?<!\d)\d{4}-\d{2}-\d{2}(?![\dT])/g,m=>formatDateBR(m))}
export function formatEventDatesBR(value){return String(value??"").replace(/^(\s*)(\d{4}-\d{2}-\d{2})(?=\s*\|)/gm,(_,space,date)=>space+formatDateBR(date))}
