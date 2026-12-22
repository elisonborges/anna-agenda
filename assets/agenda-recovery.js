/* Local-only interoperable recovery envelope. No key material is sent to the server. */
import {openArchive,sealAnnualArchive} from "./agenda-history.js";
const enc=new TextEncoder(),dec=new TextDecoder("utf-8",{fatal:true}),MAGIC=enc.encode("ANNA-RECOVERY-2\n"),MAX=100*1024*1024,HEAD_MAX=16384,KEY_MAX=16384,ITER=600000;
const rsa={name:"RSA-OAEP",hash:"SHA-256"},hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
const b64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))),un64=s=>new Uint8Array(Array.from(atob(s),c=>c.charCodeAt(0)));
const digest=async bytes=>hex(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)));
const tag=(kind,sha)=>enc.encode("ANNA-RECOVERY-2:"+kind+":"+sha);
const idOk=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
const keyAAD=k=>enc.encode("ANNA-RECOVERY-KEY-2:"+k);
const blob=j=>new Blob([JSON.stringify(j)],{type:"application/json"});
async function jsonFile(file){if(!file||file.size<1||file.size>KEY_MAX)throw Error("Arquivo de chave inválido.");try{return JSON.parse(await file.text())}catch{throw Error("Arquivo de chave inválido.")}}
async function derive(pass,salt,usage){
 if(typeof pass!=="string"||pass.length<14||pass.length>512)throw Error("Senha de recuperação: use de 14 a 512 caracteres.");
 const seed=await crypto.subtle.importKey("raw",enc.encode(pass),"PBKDF2",false,["deriveKey"]);
 return crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations:ITER},seed,{name:"AES-GCM",length:256},false,[usage]);
}
export async function createRecoveryPair(pass){
 const pair=await crypto.subtle.generateKey({...rsa,modulusLength:3072,publicExponent:new Uint8Array([1,0,1])},true,["encrypt","decrypt"]);
 const spki=new Uint8Array(await crypto.subtle.exportKey("spki",pair.publicKey)),kid=await digest(spki),pkcs8=new Uint8Array(await crypto.subtle.exportKey("pkcs8",pair.privateKey));
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 try{const key=await derive(pass,salt,"encrypt"),cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:keyAAD(kid)},key,pkcs8);
 return {kid,publicFile:blob({format:2,type:"anna-recovery-public",kid,spki:b64(spki)}),privateFile:blob({format:2,type:"anna-recovery-private",kid,iterations:ITER,salt:b64(salt),iv:b64(iv),ciphertext:b64(cipher)})};
 }finally{pkcs8.fill(0)}
}
async function readPublic(file){
 const j=await jsonFile(file);
 if(j.format!==2||j.type!=="anna-recovery-public"||!idOk(j.kid))throw Error("Selecione uma chave pública de recuperação.");
 let data,key;try{data=un64(j.spki);if(await digest(data)!==j.kid)throw Error();key=await crypto.subtle.importKey("spki",data,rsa,false,["encrypt"])}catch{throw Error("Chave pública inválida.")}
 if(key.algorithm.modulusLength!==3072)throw Error("Chave pública incompatível.");
 return {kid:j.kid,key};
}
async function readPrivate(file,pass){
 const j=await jsonFile(file);
 if(j.format!==2||j.type!=="anna-recovery-private"||j.iterations!==ITER||!idOk(j.kid))throw Error("Selecione a chave privada de recuperação.");
 let raw;
 try{const salt=un64(j.salt),iv=un64(j.iv);if(salt.length!==16||iv.length!==12)throw Error();
 const key=await derive(pass,salt,"decrypt");raw=new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:keyAAD(j.kid)},key,un64(j.ciphertext)));
 const privateKey=await crypto.subtle.importKey("pkcs8",raw,rsa,false,["decrypt"]);if(privateKey.algorithm.modulusLength!==3072)throw Error();
 return {kid:j.kid,key:privateKey};
 }catch{throw Error("Senha incorreta ou chave privada inválida.")}finally{raw?.fill(0)}
}
async function wrap(inner,dek,kind,files){
 if(!["agenda-year","database"].includes(kind)||inner.size>MAX||dek.length!==32||files.length!==2)throw Error("Pacote ou seleção de chaves inválidos.");
 const keys=await Promise.all(files.map(readPublic));if(keys[0].kid===keys[1].kid)throw Error("As duas chaves públicas devem ser independentes.");
 const sha=await digest(await inner.arrayBuffer());
 const recipients=await Promise.all(keys.map(async k=>({kid:k.kid,wrapped_key:b64(await crypto.subtle.encrypt({name:"RSA-OAEP",label:tag(kind,sha)},k.key,dek))})));
 const header=enc.encode(JSON.stringify({format:2,algorithm:"RSA-OAEP-256",kind,payload_sha256:sha,recipients})),n=new Uint8Array(4);new DataView(n.buffer).setUint32(0,header.length);
 return new Blob([MAGIC,n,header,inner],{type:"application/octet-stream"});
}
async function unwrap(file,keyFile,pass){
 if(file.size>MAX+HEAD_MAX+20)throw Error("Pacote excede o limite do leitor.");
 const prefix=new Uint8Array(await file.slice(0,MAGIC.length+4).arrayBuffer());
 if(!MAGIC.every((x,i)=>prefix[i]===x)){
  if(keyFile?.size!==32)throw Error("Use a chave original de 32 bytes para um pacote antigo.");
  return {inner:file,dek:new Uint8Array(await keyFile.arrayBuffer()),legacy:true}
 }
 if(prefix.length!==MAGIC.length+4)throw Error("Pacote inválido.");
 const n=new DataView(prefix.buffer).getUint32(MAGIC.length);if(n<1||n>HEAD_MAX||file.size<=prefix.length+n)throw Error("Manifesto inválido.");
 let h;try{h=JSON.parse(dec.decode(await file.slice(prefix.length,prefix.length+n).arrayBuffer()))}catch{throw Error("Manifesto inválido.")}
 if(h.format!==2||h.algorithm!=="RSA-OAEP-256"||h.kind!=="agenda-year"||!idOk(h.payload_sha256)||!Array.isArray(h.recipients)||h.recipients.length!==2||h.recipients.some(r=>!idOk(r?.kid)||typeof r.wrapped_key!=="string")||h.recipients[0].kid===h.recipients[1].kid)throw Error("Formato ou escopo de recuperação inválido.");
 const inner=file.slice(prefix.length+n);if(await digest(await inner.arrayBuffer())!==h.payload_sha256)throw Error("Pacote adulterado ou incompleto.");
 const key=await readPrivate(keyFile,pass),slot=h.recipients.find(r=>r.kid===key.kid);if(!slot)throw Error("A chave não é destinatária deste pacote.");
 let dek;try{const wrapped=un64(slot.wrapped_key);if(wrapped.length!==384)throw Error();dek=new Uint8Array(await crypto.subtle.decrypt({name:"RSA-OAEP",label:tag(h.kind,h.payload_sha256)},key.key,wrapped));if(dek.length!==32)throw Error()}catch{throw Error("Não foi possível recuperar a chave do pacote.")}
 return {inner,dek,legacy:false}
}
export async function sealWithRecovery(records,keys,institution,year){
 const dek=crypto.getRandomValues(new Uint8Array(32));try{return await wrap(await sealAnnualArchive(records,new Blob([dek]),institution,year),dek,"agenda-year",keys)}finally{dek.fill(0)}
}
export async function openWithRecovery(file,key,pass,institution){
 const x=await unwrap(file,key,pass);try{return await openArchive(x.inner,new Blob([x.dek]),institution)}finally{x.dek.fill(0)}
}
export async function renewRecovery(file,key,pass,institution,keys){
 const x=await unwrap(file,key,pass);
 const next=crypto.getRandomValues(new Uint8Array(32));let plain;
 try{
  await openArchive(x.inner,new Blob([x.dek]),institution);
  const bytes=new Uint8Array(await x.inner.arrayBuffer()),legacyMagic=enc.encode("ANNA-BACKUP-1\n"),head=bytes.slice(0,legacyMagic.length+12);
  const oldKey=await crypto.subtle.importKey("raw",x.dek,"AES-GCM",false,["decrypt"]);
  plain=new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM",iv:head.slice(legacyMagic.length),additionalData:head},oldKey,bytes.slice(head.length)));
  const newHead=new Uint8Array(head.length);newHead.set(legacyMagic);newHead.set(crypto.getRandomValues(new Uint8Array(12)),legacyMagic.length);
  const newKey=await crypto.subtle.importKey("raw",next,"AES-GCM",false,["encrypt"]),cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv:newHead.slice(legacyMagic.length),additionalData:newHead},newKey,plain);
  const changed=new Blob([newHead,cipher]);await openArchive(changed,new Blob([next]),institution);
  return await wrap(changed,next,"agenda-year",keys)
 }finally{x.dek.fill(0);next.fill(0);plain?.fill(0)}
}
