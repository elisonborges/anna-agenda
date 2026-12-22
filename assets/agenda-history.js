const MAGIC=new TextEncoder().encode("ANNA-BACKUP-1\n"),MAX=100*1024*1024;
export async function openArchive(file,key,allowedInstitution){
 if(file.size>MAX||key.size!==32)throw Error("Pacote de até 100 MiB e chave de 32 bytes obrigatórios.");
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(bytes.length<MAGIC.length+12+16+4||!MAGIC.every((x,i)=>bytes[i]===x))throw Error("Formato inválido.");
 const head=bytes.slice(0,MAGIC.length+12),nonce=head.slice(MAGIC.length);
 const secret=await crypto.subtle.importKey("raw",await key.arrayBuffer(),"AES-GCM",false,["decrypt"]);
 let raw;try{raw=new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM",iv:nonce,additionalData:head,tagLength:128},secret,bytes.slice(head.length)))}catch{throw Error("Chave incorreta ou pacote adulterado.")}
 const n=new DataView(raw.buffer).getUint32(0);if(n<1||n>65536||4+n>raw.length)throw Error("Manifesto inválido.");
 const decoder=new TextDecoder("utf-8",{fatal:true}),meta=JSON.parse(decoder.decode(raw.slice(4,4+n))),payload=raw.slice(4+n);
 if(meta.format!==1||meta.kind!=="agenda-year"||meta.scope?.institution_id!==allowedInstitution||meta.bytes!==payload.length)throw Error("Pacote não pertence à instituição selecionada ou formato incompatível.");
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",payload)),x=>x.toString(16).padStart(2,"0")).join("");
 if(digest!==meta.sha256)throw Error("Integridade inválida.");
 const reader=new Blob([payload]).stream().pipeThrough(new DecompressionStream("gzip")).getReader(),parts=[];let length=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>MAX){await reader.cancel();throw Error("Histórico descompactado excede 100 MiB; utilize o utilitário local.")}parts.push(value)}}finally{reader.releaseLock()}
 const text=await new Blob(parts).text(),rows=text.trimEnd().split("\n").map(line=>JSON.parse(line)),scope=rows.shift();
 if(scope?.table!=="_scope"||scope.row?.institution_id!==allowedInstitution||scope.row?.academic_year!==meta.scope.academic_year||scope.row?.deletion_authorized!==false||!scope.row.institution_exists)throw Error("Escopo do histórico inválido.");
 validateAnnualRows([scope,...rows],allowedInstitution,meta.scope.academic_year);
 return {scope:scope.row,rows,meta};
}

// V2 archives include the full defined annual scope. Legacy V1 remains readable.
export function validateAnnualRows(records,institution,year){
 const scope=records?.[0];if(scope?.table!=="_scope"||scope.row?.institution_id!==institution||scope.row?.academic_year!==year||scope.row?.deletion_authorized!==false||!scope.row.institution_exists)throw Error("Escopo do histórico inválido.");
 if(scope.row.export_version!==2)return;
 const rows=records.slice(1),allowed=new Set(["institutions","agenda_teaching_assignments","agenda_daily_entries","agenda_daily_entry_history","agenda_class_diary","agenda_class_diary_history","agenda_school_calendars","agenda_class_schedules","agenda_calendar_history","agenda_diary_closures","agenda_diary_closure_history","agenda_curriculum_items","agenda_curriculum_links","agenda_curriculum_history","agenda_diary_export_events","agenda_diary_export_receipts","agenda_diary_export_templates","agenda_study_guides","agenda_study_guide_subjects","agenda_notifications","agenda_print_jobs","agenda_print_events","agenda_editorial_delivery","agenda_communications_central","agenda_distribution","agenda_assignment_import_batches"]);
 const ids=t=>new Set(rows.filter(x=>x.table===t).map(x=>x.row.id));
 const a=ids("agenda_teaching_assignments"),d=ids("agenda_daily_entries"),c=ids("agenda_diary_closures"),g=ids("agenda_study_guides"),j=ids("agenda_print_jobs"),ex=ids("agenda_diary_export_events"),docs=ids("agenda_communications_central");
 const deps={agenda_daily_entries:["assignment_id",a],agenda_daily_entry_history:["entry_id",d],agenda_class_diary:["entry_id",d],agenda_class_diary_history:["entry_id",d],agenda_class_schedules:["assignment_id",a],agenda_diary_closures:["assignment_id",a],agenda_diary_closure_history:["closure_id",c],agenda_curriculum_items:["assignment_id",a],agenda_curriculum_links:["entry_id",d],agenda_curriculum_history:["assignment_id",a],agenda_diary_export_events:["assignment_id",a],agenda_diary_export_receipts:["export_id",ex],agenda_study_guide_subjects:["guide_id",g],agenda_notifications:["guide_id",g],agenda_print_events:["job_id",j],agenda_editorial_delivery:["job_id",j],agenda_distribution:["document_id",docs]};
 if(a.size!==scope.row.assignment_count||rows.filter(x=>x.table==="institutions"&&x.row?.id===institution).length!==1)throw Error("Manifesto ou contagem de atribuições divergente.");
 for(const x of rows){if(!allowed.has(x.table)||!x.row||typeof x.row!=="object"||("institution_id" in x.row&&x.row.institution_id!==institution)||(x.table==="institutions"&&x.row.id!==institution))throw Error("Registro fora do escopo autorizado.");
 const dep=deps[x.table];if(dep&&!dep[1].has(x.row[dep[0]]))throw Error("Dependência anual ausente ou fora do escopo.");
 if(["agenda_teaching_assignments","agenda_school_calendars","agenda_calendar_history","agenda_study_guides"].includes(x.table)&&x.row.academic_year!==year)throw Error("Ano letivo divergente.");}
}
export async function sealAnnualArchive(records,key,institution,year){
 if(key.size!==32)throw Error("Selecione uma chave AES de 32 bytes.");
 validateAnnualRows(records,institution,year);if(records[0].row.export_version!==2)throw Error("Versão de exportação inválida.");
 const encoder=new TextEncoder(),raw=encoder.encode(records.map(x=>JSON.stringify(x)).join("\n")+"\n");
 if(raw.length>MAX)throw Error("Pacote excede o limite seguro local.");
 const payload=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",payload)),x=>x.toString(16).padStart(2,"0")).join("");
 const meta=encoder.encode(JSON.stringify({format:1,kind:"agenda-year",created_at:new Date().toISOString(),sha256:hash,bytes:payload.length,scope:{institution_id:institution,academic_year:year,snapshot:records[0].row}}));
 const head=new Uint8Array(MAGIC.length+12);head.set(MAGIC);head.set(crypto.getRandomValues(new Uint8Array(12)),MAGIC.length);
 const plain=new Uint8Array(4+meta.length+payload.length);new DataView(plain.buffer).setUint32(0,meta.length);plain.set(meta,4);plain.set(payload,4+meta.length);
 const secret=await crypto.subtle.importKey("raw",await key.arrayBuffer(),"AES-GCM",false,["encrypt"]);
 const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv:head.slice(MAGIC.length),additionalData:head,tagLength:128},secret,plain);
 const file=new Blob([head,cipher],{type:"application/octet-stream"});
 // Verify the actual encrypted output before allowing a download.
 const verified=await openArchive(file,key,institution);if(verified.rows.length!==records.length-1)throw Error("Contagem de recuperação divergente.");
 return file;
}
