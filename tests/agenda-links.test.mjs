import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync,existsSync,statSync} from 'node:fs';
import {join,relative} from 'node:path';
const root=process.cwd(),origin='https://agenda.annaone.com.br';
function* html(dir){for(const e of readdirSync(dir,{withFileTypes:true})){if(e.name.startsWith('.')||['node_modules','test-output'].includes(e.name))continue;const p=join(dir,e.name);if(e.isDirectory())yield*html(p);else if(e.isFile()&&p.endsWith('.html'))yield p}}
test('all published static HTML links and assets resolve locally',()=>{
 let checked=0;const missing=[];
 for(const p of html(root)){for(const m of readFileSync(p,'utf8').matchAll(/<(?:a|link|script|img|form)\b[^>]*?\b(?:href|src|action)=["']([^"']+)["']/gi)){
  const value=m[1];if(value.startsWith('#')||value.includes('$'+'{')||value.includes("'+")||value.includes('"+'))continue;
  const u=new URL(value,origin+'/'+relative(root,p));if(u.origin!==origin)continue;
  let dest=join(root,decodeURIComponent(u.pathname));if(existsSync(dest)&&statSync(dest).isDirectory())dest=join(dest,'index.html');checked++;if(!existsSync(dest))missing.push(relative(root,p)+' → '+value)
 }}
 assert.ok(checked>100);assert.deepEqual(missing,[]);
});
