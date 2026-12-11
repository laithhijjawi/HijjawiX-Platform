import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=(path)=>readFileSync(new URL('../public/'+path,import.meta.url),'utf8');
test('Hussein Hijjawi Est. featured and crawlable on platform homepage',()=>{
 const html=read('index.html');
 assert.match(html,/id="hussein-hijjawi"/);
 assert.match(html,/href="https:\/\/hussein\.hijjawix\.com\/"/);
 assert.match(html,/مؤسسة حسين حجاوي/);
});
test('both languages and engineering category link to company site',()=>{
 const js=read('app.js');
 assert.match(js,/ventureVisit:'زيارة موقع المؤسسة'/);
 assert.match(js,/ventureVisit:'Visit company website'/);
 assert.match(js,/nameEn:'Hussein Hijjawi Est.'/);
 assert.ok(js.includes("url:'https://hussein.hijjawix.com/'"));
});
