import {editorialPdf} from "./editorial-pdf.js";
import {formatDateBR} from "./agenda-date.js";
const date=v=>String(v??"").slice(0,10);
export const formatDate=formatDateBR;
export const states={missing:"Sem registro",unconfirmed:"Sem confirmação",partial:"Quantidade inferior à prevista",extra:"Quantidade superior à prevista",unplanned:"Registro sem previsão",changed:"Agenda alterada após confirmação",complete:"Completa",future:"Futura",no_class:"Sem aula prevista"};
export function periodBounds(year,mode,index=1){
 const y=Number(year),n=Number(index),months={monthly:1,bimonthly:2,semester:6,annual:12}[mode];
 if(!Number.isInteger(y)||y<2027||y>2100||!months||!Number.isInteger(n)||n<1||n>12/months)throw Error("Período inválido.");
 const start=new Date(Date.UTC(y,(n-1)*months,1)).toISOString().slice(0,10);
 const end=new Date(Date.UTC(y,n*months,0)).toISOString().slice(0,10);
 return {start,end};
}
export function buildDiaryReport(diary,calendar,period){
 if(!diary?.selected||!calendar?.selected||diary.selected.id!==calendar.selected.id||diary.institution.id!==calendar.institution.id||diary.year!==calendar.year)throw Error("Dados institucionais divergentes. Atualize a consulta.");
 const {start,end}=period,inside=v=>date(v)>=start&&date(v)<=end;
 const entries=diary.entries.filter(x=>inside(x.agenda_date)),confirmed=entries.filter(x=>x.confirmed_at).map(e=>({date:date(e.agenda_date),lessons:Number(e.lesson_count),content:String(e.taught_content??"")+(e.curriculum_items?.length?"\n\nCurrículo trabalhado:\n"+e.curriculum_items.map(p=>p.content.object+" — "+p.content.skills.map(h=>h.framework+" "+h.code+": "+h.description).join("; ")).join("\n"):""),changed:!!e.source_changed})).sort((a,b)=>a.date.localeCompare(b.date));
 const configured=calendar.plan?.configured===true,plan=configured?calendar.plan.rows.filter(r=>inside(r.date)):[];
 const pending=plan.filter(r=>["missing","unconfirmed","partial","extra","unplanned","changed"].includes(r.status)).map(r=>({date:date(r.date),status:states[r.status],planned:r.planned,confirmed:r.confirmed,reason:r.reason||""}));
 const tracked=new Set(pending.map(r=>r.date));
 for(const e of entries){const day=date(e.agenda_date);if(day>calendar.today)continue;if(!e.confirmed_at&&!tracked.has(day))pending.push({date:day,status:"Sem confirmação",planned:null,confirmed:0,reason:""});else if(e.confirmed_at&&e.source_changed){const prior=pending.find(x=>x.date===day);if(prior&&prior.status!==states.changed)prior.reason=[prior.reason,states.changed].filter(Boolean).join(" · ");else if(!prior)pending.push({date:day,status:states.changed,planned:null,confirmed:Number(e.lesson_count),reason:""});}}
 pending.sort((a,b)=>a.date.localeCompare(b.date));
 const s=diary.selected,metadata=["Ano letivo: "+diary.year,"Período: "+formatDate(start)+" a "+formatDate(end),"Professor: "+s.teacher_name,"Série/turma: "+[s.grade,s.classroom].filter(Boolean).join(" · "),"Disciplina: "+s.subject,"Emissão: "+formatDate(calendar.today)];
 const total=confirmed.reduce((n,e)=>n+e.lessons,0);
 const summary=["Aulas confirmadas: "+total,"Datas confirmadas: "+confirmed.length,"Datas sem confirmação registradas: "+entries.filter(e=>!e.confirmed_at&&date(e.agenda_date)<=calendar.today).length,"Registros confirmados com alteração posterior na Agenda: "+confirmed.filter(e=>e.changed).length];
 if(configured){summary.push("Aulas previstas no período: "+plan.reduce((n,r)=>n+Number(r.planned),0),"Aulas previstas até a emissão: "+plan.filter(r=>r.date<=calendar.today).reduce((n,r)=>n+Number(r.planned),0),"Minutos previstos no período: "+plan.reduce((n,r)=>n+Number(r.expected_minutes),0));}
 else summary.push("Calendário ou grade não configurado: previsão e lacunas não aferidas.");
 return {institution:diary.institution.name,year:diary.year,metadata,summary,entries:confirmed,pending,configured,period,disclaimer:"Relatório de acompanhamento; não constitui fechamento oficial nem comprovação de frequência, notas ou duração efetiva."};
}
const xml=v=>{const s=String(v??"");for(const c of s){const n=c.codePointAt(0);if((n<32&&![9,10,13].includes(n))||n===65534||n===65535||(n>=55296&&n<=57343))throw Error("O conteúdo contém caracteres inválidos para documentos Office. Revise o registro.");}return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");};
const declaration='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const encoder=new TextEncoder();
function crc32(bytes){let crc=0xffffffff;for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;}
export function zipStore(files){
 const chunks=[],central=[];let offset=0,centralSize=0;
 for(const [name,content] of Object.entries(files)){
  const filename=encoder.encode(name),data=typeof content==="string"?encoder.encode(content):content,crc=crc32(data);
  const h=new Uint8Array(30+filename.length),v=new DataView(h.buffer);
  v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,filename.length,true);h.set(filename,30);
  const c=new Uint8Array(46+filename.length),w=new DataView(c.buffer);
  w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint16(14,33,true);w.setUint32(16,crc,true);w.setUint32(20,data.length,true);w.setUint32(24,data.length,true);w.setUint16(28,filename.length,true);w.setUint32(42,offset,true);c.set(filename,46);
  chunks.push(h,data);central.push(c);offset+=h.length+data.length;centralSize+=c.length;
 }
 const end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,central.length,true);v.setUint16(10,central.length,true);v.setUint32(12,centralSize,true);v.setUint32(16,offset,true);
 const out=new Uint8Array(offset+centralSize+22);let p=0;for(const c of [...chunks,...central,end]){out.set(c,p);p+=c.length}return out;
}
const relNs="http://schemas.openxmlformats.org/package/2006/relationships",docRel="http://schemas.openxmlformats.org/officeDocument/2006/relationships/",ctNs="http://schemas.openxmlformats.org/package/2006/content-types";
function rootRel(target){return declaration+'<Relationships xmlns="'+relNs+'"><Relationship Id="rId1" Type="'+docRel+'officeDocument" Target="'+target+'"/></Relationships>';}
function types(overrides){return declaration+'<Types xmlns="'+ctNs+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+overrides.map(([p,t])=>'<Override PartName="/'+p+'" ContentType="'+t+'"/>').join("")+"</Types>";}
const pendingLine=p=>formatDate(p.date)+" · "+p.status+(p.planned===null?"":" · previstas: "+p.planned+" · confirmadas: "+p.confirmed)+(p.reason?" · "+p.reason:"");
export function diaryPdf(report){return editorialPdf([{snapshot:{kind:"class_diary",institution:report.institution,title:report.title,disclaimer:report.disclaimer,metadata:report.metadata,summary:report.summary,entries:report.entries.map(e=>({...e,date:formatDate(e.date)})),pending:report.pending.map(pendingLine)}}]);}
const p=(value,bold=false,size=22)=>'<w:p><w:pPr><w:spacing w:after="100"/></w:pPr><w:r><w:rPr>'+(bold?"<w:b/>":"")+'<w:sz w:val="'+size+'"/></w:rPr>'+String(value??"").split(/\r\n?|\n/).map((s,i)=>(i?"<w:br/>":"")+'<w:t xml:space="preserve">'+xml(s)+'</w:t>').join("")+"</w:r></w:p>";
export function diaryDocx(r){
 const body=[p(r.institution,true,30),p(r.title||"Diário de Classe — relatório de acompanhamento",true,26),...r.metadata.map(x=>p(x)),...r.summary.map(x=>p(x)),p("Conteúdos confirmados pelo docente",true,26)];
 if(!r.entries.length)body.push(p("Nenhum conteúdo confirmado no período."));
 for(const e of r.entries)body.push(p(formatDate(e.date)+" · "+e.lessons+" aula(s)"+(e.changed?" · Conferir alteração da Agenda":""),true),p(e.content));
 body.push(p("Pendências e divergências",true,26),...(r.pending.length?r.pending.map(x=>p(pendingLine(x))):[p("Nenhuma pendência identificada nos dados disponíveis.")]),p(r.disclaimer));
 const document=declaration+'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body.join("")+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>';
 return zipStore({"[Content_Types].xml":types([["word/document.xml","application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"]]),"_rels/.rels":rootRel("word/document.xml"),"word/document.xml":document});
}
function colName(i){let s="";for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s;}
function sheet(rows,widths){
 const cells=rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((value,j)=>{if(value===null||value===undefined)return "";const ref=colName(j)+(i+1);return typeof value==="number"?'<c r="'+ref+'"><v>'+value+'</v></c>':'<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+xml(value)+'</t></is></c>';}).join("")+"</row>").join("");
 return declaration+'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join("")+'</cols><sheetData>'+cells+"</sheetData></worksheet>";
}
export function diaryXlsx(r){
 const names=["Resumo","Aulas confirmadas","Pendências"],files={},overrides=[["xl/workbook.xml","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"]];
 const sets=[[[r.institution],[r.title||"Diário de Classe — relatório de acompanhamento"],...r.metadata.map(x=>[x]),...r.summary.map(x=>[x]),[r.disclaimer]], [ ["Data","Aulas","Conteúdo ministrado","Alteração posterior da Agenda"],...r.entries.map(e=>[formatDate(e.date),e.lessons,e.content,e.changed?"Sim":"Não"])], [["Data","Situação","Aulas previstas","Aulas confirmadas","Motivo"],...r.pending.map(p=>[formatDate(p.date),p.status,p.planned,p.confirmed,p.reason])]];
 const widths=[[110],[14,12,90,30],[14,42,18,18,48]];
 for(let i=0;i<names.length;i++){const path="xl/worksheets/sheet"+(i+1)+".xml";files[path]=sheet(sets[i],widths[i]);overrides.push([path,"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"]);}
 files["[Content_Types].xml"]=types(overrides);files["_rels/.rels"]=rootRel("xl/workbook.xml");files["xl/workbook.xml"]=declaration+'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="'+docRel.slice(0,-1)+'"><sheets>'+names.map((n,i)=>'<sheet name="'+xml(n)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join("")+"</sheets></workbook>";
 files["xl/_rels/workbook.xml.rels"]=declaration+'<Relationships xmlns="'+relNs+'">'+names.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+docRel+'worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join("")+"</Relationships>";
 return zipStore(files);
}
export function downloadDiary(report,kind){
 const formats={pdf:[diaryPdf,"application/pdf"],docx:[diaryDocx,"application/vnd.openxmlformats-officedocument.wordprocessingml.document"],xlsx:[diaryXlsx,"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"]};
 if(!formats[kind])throw Error("Formato inválido.");
 const [generate,mime]=formats[kind],url=URL.createObjectURL(new Blob([generate(report)],{type:mime})),a=document.createElement("a");
 a.href=url;a.download="anna-diario-"+report.period.start+"_"+report.period.end+(report.versionTag?"_"+report.versionTag:"")+"."+kind;a.hidden=true;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}

export function buildClosureReport(version){
 const s=version?.snapshot,m=s?.metadata;if(!m||!Array.isArray(s.entries)||!Array.isArray(s.pending)||!["submitted","closed","returned","reopened"].includes(version.status))throw Error("Versão indisponível.");
 const closed=version.status==="closed",states={submitted:"Encaminhado",closed:"Fechado pela gestão",returned:"Devolvido",reopened:"Reaberto"};
 return {institution:m.institution,year:m.year,title:closed?"Diário de Classe — versão fechada":"Diário de Classe — versão "+states[version.status].toLowerCase(),period:{start:m.start,end:m.end},versionTag:"v"+version.revision+"_"+version.status,metadata:["Ano letivo: "+m.year,"Período: "+formatDate(m.start)+" a "+formatDate(m.end),"Professor: "+m.teacher,"Série/turma: "+[m.grade,m.classroom].filter(Boolean).join(" · "),"Disciplina: "+m.subject,"Versão: "+version.revision+" · "+states[version.status],"Identificador: "+version.id,"Data do registro da versão: "+formatDate(version.updated_at)],summary:["Aulas confirmadas: "+s.totals.confirmed_lessons,"Datas confirmadas: "+s.totals.confirmed_dates,"Aulas previstas: "+(s.totals.expected_lessons??"Não aferidas"),"Minutos previstos: "+(s.totals.expected_minutes??"Não aferidos")],entries:s.entries.map(e=>({...e,content:e.content+(e.curriculum_items?.length?"\n\nCurrículo trabalhado:\n"+e.curriculum_items.map(p=>p.content.object+" — "+p.content.skills.map(h=>h.framework+" "+h.code+": "+h.description).join("; ")).join("\n"):"")})),pending:s.pending,disclaimer:closed?"Registro de aprovação institucional no sistema. Versão histórica preservada; não constitui assinatura digital certificada nem comprovação de frequência, notas ou duração efetiva.":"Versão histórica não fechada; não constitui aprovação institucional."};
}
