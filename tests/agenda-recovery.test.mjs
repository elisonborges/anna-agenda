import {test} from "node:test";
import assert from "node:assert/strict";
import {createRecoveryPair,sealWithRecovery,openWithRecovery,renewRecovery} from "../assets/agenda-recovery.js";
import {sealAnnualArchive} from "../assets/agenda-history.js";
const A="10000000-0000-4000-8000-000000000001",B="10000000-0000-4000-8000-000000000002",year=2027;
const records=[{table:"_scope",row:{institution_exists:true,institution_id:A,academic_year:year,export_version:2,assignment_count:1,deletion_authorized:false}},{table:"institutions",row:{id:A}},{table:"agenda_teaching_assignments",row:{id:"one",institution_id:A,academic_year:year}},{table:"agenda_daily_entries",row:{id:"two",assignment_id:"one",content:"fictitious confidential text"}}];
const masterPass="test Master passphrase",adminPass="test Admin passphrase",recoveryPass="test Recovery passphrase",master=await createRecoveryPair(masterPass),admin=await createRecoveryPair(adminPass),replacement=await createRecoveryPair(recoveryPass);
test("both independently generated keys recover the same encrypted archive",async()=>{
 const file=await sealWithRecovery(records,[master.publicFile,admin.publicFile],A,year);
 assert.notEqual(master.kid,admin.kid);assert.ok(!(await file.text()).includes("fictitious confidential text"));
 assert.deepEqual((await openWithRecovery(file,master.privateFile,masterPass,A)).rows,records.slice(1));
 assert.deepEqual((await openWithRecovery(file,admin.privateFile,adminPass,A)).rows,records.slice(1));
 await assert.rejects(()=>openWithRecovery(file,master.privateFile,"wrong passphrase 123",A),/Senha incorreta/);
 await assert.rejects(()=>openWithRecovery(file,master.privateFile,masterPass,B),/não pertence/);
 await assert.rejects(()=>openWithRecovery(file,replacement.privateFile,recoveryPass,A),/não é destinatária/);
 const bad=new Uint8Array(await file.arrayBuffer());bad[bad.length-18]^=1;await assert.rejects(()=>openWithRecovery(new Blob([bad]),master.privateFile,masterPass,A),/adulterado/);
 await assert.rejects(()=>sealWithRecovery(records,[master.publicFile,master.publicFile],A,year),/independentes/);
});
test("retained valid key can issue a new independent copy; old archive stays recoverable",async()=>{
 const file=await sealWithRecovery(records,[master.publicFile,admin.publicFile],A,year);
 const renewed=await renewRecovery(file,master.privateFile,masterPass,A,[master.publicFile,replacement.publicFile]);
 assert.deepEqual((await openWithRecovery(renewed,replacement.privateFile,recoveryPass,A)).rows,records.slice(1));
 await assert.rejects(()=>openWithRecovery(renewed,admin.privateFile,adminPass,A),/não é destinatária/);
 assert.deepEqual((await openWithRecovery(file,admin.privateFile,adminPass,A)).rows,records.slice(1));
});
test("legacy archive stays readable and can be wrapped using original key",async()=>{
 const old=new Blob([new Uint8Array(32).fill(7)]),file=await sealAnnualArchive(records,old,A,year);
 assert.equal((await openWithRecovery(file,old,"",A)).rows.length,3);
 const renewed=await renewRecovery(file,old,"",A,[master.publicFile,admin.publicFile]);
 assert.equal((await openWithRecovery(renewed,admin.privateFile,adminPass,A)).rows.length,3);
});
