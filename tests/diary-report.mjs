import assert from "node:assert/strict";
import {mkdirSync,writeFileSync,readFileSync} from "node:fs";
import {periodBounds,buildDiaryReport,diaryPdf,diaryDocx,diaryXlsx} from "../assets/diary-report.js";
const institution={id:"school-test",name:"Escola & Educação"},selected={id:"assignment-test",teacher_name:"Docente fictício",grade:"5º ano",classroom:"A",subject:"Ciências"};
const entries=[{agenda_date:"2028-02-01",confirmed_at:"yes",lesson_count:2,taught_content:"Introdução à ciência & experiências.\nAção < reação.",source_changed:false},{agenda_date:"2028-02-02",confirmed_at:"yes",lesson_count:1,taught_content:"=1+1",source_changed:true},{agenda_date:"2028-02-03",confirmed_at:null,taught_content:"NÃO EXPORTAR RASCUNHO"},{agenda_date:"2028-03-01",confirmed_at:"yes",lesson_count:1,taught_content:"Fora do período"}];
const diary={institution,selected,year:2028,entries},calendar={institution,selected,year:2028,today:"2028-02-10",plan:{configured:true,rows:[{date:"2028-02-01",planned:2,confirmed:2,expected_minutes:100,status:"complete"},{date:"2028-02-02",planned:2,confirmed:1,expected_minutes:100,status:"partial"},{date:"2028-02-03",planned:1,confirmed:0,expected_minutes:50,status:"unconfirmed"},{date:"2028-02-04",planned:1,confirmed:0,expected_minutes:50,status:"missing"},{date:"2028-02-20",planned:2,confirmed:0,expected_minutes:100,status:"future"}]}};
assert.deepEqual(periodBounds(2028,"monthly",2),{start:"2028-02-01",end:"2028-02-29"});
assert.deepEqual(periodBounds(2027,"bimonthly",6),{start:"2027-11-01",end:"2027-12-31"});
assert.throws(()=>periodBounds(2026,"annual"));
const r=buildDiaryReport(diary,calendar,periodBounds(2028,"monthly",2));
assert.equal(r.entries.length,2);assert.equal(r.pending.length,3);assert.ok(r.summary.includes("Aulas confirmadas: 3"));assert.ok(r.summary.includes("Aulas previstas no período: 8"));assert.ok(r.summary.includes("Aulas previstas até a emissão: 6"));assert.ok(!JSON.stringify(r).includes("NÃO EXPORTAR RASCUNHO"));assert.throws(()=>buildDiaryReport(diary,{...calendar,selected:{id:"other"}},r.period));
const noPlan=buildDiaryReport(diary,{...calendar,plan:{configured:false}},r.period);assert.equal(noPlan.pending.length,1);assert.ok(noPlan.summary.some(s=>s.includes("não configurado")));
mkdirSync("test-output",{recursive:true});writeFileSync("test-output/diario.pdf",diaryPdf(r));writeFileSync("test-output/diario.docx",diaryDocx(r));writeFileSync("test-output/diario.xlsx",diaryXlsx(r));
const long={...r,entries:Array.from({length:366},(_,i)=>({date:"2028-02-01",lessons:1,content:"Conteúdo detalhado ".repeat(45)+i,changed:false}))};writeFileSync("test-output/longo.pdf",diaryPdf(long));
assert.throws(()=>diaryPdf({...r,entries:[{date:"2028-02-01",lessons:1,content:"🧪"}]}));
for(const path of ["diario-relatorios/index.html","diario-classe/index.html","diario-replicar/index.html"]){const html=readFileSync(path,"utf8"),script=html.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1];assert.ok(script);writeFileSync("test-output/"+path.split("/")[0]+".mjs",script)}
console.log("Relatórios e exportações gerados; filtros, integridade e proteção de rascunhos aprovados.");
