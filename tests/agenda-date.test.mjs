import {test} from "node:test";
import assert from "node:assert/strict";
import {formatDateBR,formatDateTimeBR,formatDateContextBR,formatEventDatesBR} from "../assets/agenda-date.js";
import {editorialPdf} from "../assets/editorial-pdf.js";
const BR=(pdf)=>[...pdf.matchAll(/<([0-9a-f]+)\s*> Tj/g)].map(m=>Buffer.from(m[1],"hex").toString("latin1")).join("\n");
test("date-only values are Brazilian and never shift by timezone",()=>{
 assert.equal(formatDateBR("2027-03-15"),"15/03/2027");
 assert.equal(formatDateBR("2028-02-29"),"29/02/2028");
 assert.equal(formatDateBR("2027-02-29"),"2027-02-29");
 assert.equal(formatDateBR("15/03/2027"),"15/03/2027");
 assert.equal(formatDateBR(null),"");
 assert.equal(formatDateTimeBR("2027-03-15T02:30:00Z"),"14/03/2027, 23:30:00");
 assert.equal(formatDateTimeBR("2027-03-15T10:30:00"),"15/03/2027, 10:30:00");
 assert.equal(formatDateContextBR("5º A · 2027-03-15"),"5º A · 15/03/2027");
 assert.equal(formatEventDatesBR("2027-03-15 | reunião\n16/03/2027 | outra\nTexto 2027-03-17"),"15/03/2027 | reunião\n16/03/2027 | outra\nTexto 2027-03-17");
});
test("daily, guide, communications and diary PDFs display structured dates in BR without rewriting pedagogical text",()=>{
 const jobs=[
 {grade:"5º",classroom:"A",agenda_date:"2027-03-15",snapshot:{institution:"Escola fictícia",entries:[{subject:"Ciências",content:{classContent:"Exemplo de código 2027-03-15"}}]}},
 {grade:"5º",classroom:"A",snapshot:{kind:"study_guide",institution:"Escola fictícia",title:"Roteiro",entries:[{subject:"Ciências",exam_date:"2027-03-16",topics:"Tema",materials:"Livro"}]}},
 {snapshot:{kind:"communication",institution:"Escola fictícia",fields:{tipo:"Comunicado",titulo:"Reunião",data:"2027-03-17",texto:"Não altere 2027-03-17 no texto",eventos:"2027-03-18 | Evento"}}},
 {snapshot:{kind:"class_diary",institution:"Escola fictícia",entries:[{date:"2027-03-19",lessons:1,content:"Fictício"}]}}];
 const before=JSON.stringify(jobs),pdf=BR(editorialPdf(jobs));
 for(const date of ["15/03/2027","16/03/2027","17/03/2027","18/03/2027","19/03/2027"])assert.ok(pdf.includes(date),date);
 assert.ok(pdf.includes("Exemplo de código 2027-03-15"));assert.equal(JSON.stringify(jobs),before);
});
