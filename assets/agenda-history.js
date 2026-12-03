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
 return {scope:scope.row,rows,meta};
}
