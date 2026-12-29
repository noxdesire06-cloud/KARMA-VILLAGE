const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const els = new Map(),store = new Map();
const el = (s)=>{if(!els.has(s))els.set(s,{addEventListener(){},innerHTML:''});return els.get(s)};
let calls=[],fail=true;
const mock={
 from(t){return {
  insert(v){assert.equal(t,"project_members");calls.push(v);this.write=true;return this},
  delete(){assert.equal(t,"project_members");calls.push('delete');this.write=true;return this},
  eq(){return this},order(){return this},limit(){return {data:[]}},
  select(){if(!this.write)return this;return fail?{error:'interruption'}:{data:[{user_id:'u'}]}}
 }}
};
const context={console,document:{querySelector:el,addEventListener(){}},window:{KARMA_CONFIG:{supabaseUrl:"mock",supabaseAnonKey:"mock"},supabase:{createClient(){return mock}},scrollTo(){},addEventListener(){}},navigator:{},location:{hash:''},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},setTimeout(){},structuredClone,confirm(){return true}};
const run=code=>vm.runInNewContext(code,context);
run(fs.readFileSync('app.js','utf8'));
(async()=>{
assert.match(el('#app').innerHTML,/Cagnotte en préparation/);
assert.match(el('#app').innerHTML,/Participer près de chez moi/);
assert.match(el('#app').innerHTML,/via=application/);
await run('joinProject("p1")');
assert.match(context.location.href,/theme=5#participer/);
assert.equal(calls.length,0);
run('DB.users=[{id:"u",name:"test"}];DB.session="u";DB.projects.unshift({...DB.projects[0],id:"distant",team:[]})');
await run('joinProject("distant")');
assert.equal(run('DB.projects[0].team.length'),0);
fail=false;
await run('joinProject("distant")');assert.equal(run('DB.projects[0].team[0]'),'u');
await run('joinProject("distant")');assert.equal(run('DB.projects[0].team.length'),0);assert.equal(calls.at(-1),'delete');
console.log('OK · Home, local sector routing, failed write, confirmed join and withdrawal via simulated remote adapter');
})().catch(err=>{console.error(err);process.exitCode=1});
