import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifyAccess, destination, readReturn, AUTH, API, tokenOf} from '../assets/agenda-access.js';
const institution=(id,role)=>({institution_id:id,role});
const access=(institutions,is_master=false)=>({authorized:true,institutions,is_master});
test('default role routes and fail closed',()=>{
 assert.equal(destination(access([],true)), 'administracao/');
 for(const role of ['institution_admin','manager','coordinator','coordenacao','coordenador']) assert.equal(destination(access([institution('one',role)])),'administracao/');
 assert.equal(destination(access([institution('one','teacher')])),'minha-agenda/');
 assert.equal(destination(access([institution('one','technician')])),'reprografia/');
 assert.equal(destination(access([institution('one','reviewer')])),'revisora/');
 assert.equal(destination(access([institution('one','reviewer'),institution('two','teacher')])),'revisora/');
 assert.equal(destination(access([institution('one','technician'),institution('two','teacher')])),'minha-agenda/');
 assert.equal(destination(access([institution('one','guest')])),null);
 assert.equal(destination({authorized:false,is_master:true}),null);
 assert.equal(destination({authorized:'true',is_master:true}),null);
});
test('return only to approved editorial scope, no route injection',()=>{
 assert.deepEqual(readReturn(new URLSearchParams('next=https://evil.invalid')),null);
 assert.deepEqual(readReturn(new URLSearchParams('return=editorial&institution_id=one')),{view:'editorial',institution:'one'});
 assert.equal(destination(access([institution('one','teacher')]),{view:'editorial',institution:'one'}),'editorial-central/?institution_id=one');
 assert.throws(()=>destination(access([institution('one','teacher')]),{view:'editorial',institution:'unauthorized'}),/Instituição não autorizada/);
 assert.throws(()=>destination(access([institution('one','technician')]),{view:'editorial',institution:'one'}),/Instituição não autorizada/);
 assert.throws(()=>destination(access([],true),{view:'editorial',institution:'https://evil.invalid'}),/Instituição não autorizada/);
 assert.equal(destination(access([institution('one','teacher')]),{view:'https://evil.invalid'}),'minha-agenda/');
});
const response=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
test('only central read endpoints, token in header only',async()=>{
 const calls=[];
 const result=await verifyAccess(async(url,options)=>{
  calls.push({url,options});
  if(url===AUTH+'/get-session')return response({data:{user:{id:'demo'}}});
  if(url===AUTH+'/token')return response({data:{access_token:'mock-token'}});
  assert.equal(url,API);assert.equal(options.headers.Authorization,'Bearer mock-token');return response(access([institution('one','teacher')]));
 });
 assert.equal(result.state,'authorized');
 assert.equal(calls.length,3);
 assert.equal(calls[0].options.credentials,'include');
 assert.ok(calls.every(x=>x.options.cache==='no-store'&&!x.options.method));
 assert.equal(tokenOf('raw-token'),'raw-token');
});
test('anonymous, revoked and unavailable access blocks navigation',async()=>{
 const fake=(session,token,permission)=>async (u)=>u.endsWith('/get-session')?session:u.endsWith('/token')?token:permission;
 assert.equal((await verifyAccess(fake(response(null),null,null))).state,'anonymous');
 assert.equal((await verifyAccess(fake(response({user:{id:'demo'}}),response({},401),null))).state,'anonymous');
 assert.equal((await verifyAccess(fake(response({user:{id:'demo'}}),response({token:'t'}),response({},403)))).state,'denied');
 assert.equal((await verifyAccess(fake(response({user:{id:'demo'}}),response({token:'t'}),response({authorized:false})))).state,'denied');
 await assert.rejects(()=>verifyAccess(fake(response({},503),null,null)));
 await assert.rejects(()=>verifyAccess(fake(response({user:{id:'demo'}}),response({token:'t'}),response({},503))));
});
