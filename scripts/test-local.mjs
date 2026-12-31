import assert from 'node:assert/strict';
import {localizeGroups} from '../src/localRecords.js';
import {readFileSync,readdirSync} from 'node:fs';
const original={tx:[{id:'expense',amount:400}],tasks:[{id:'task'}],groups:[{id:'old',cloud:{id:'remote',token:'private'},members:['A','B'],items:[{id:'i',amount:400}],log:[{id:'log'}],upi:{A:'a@upi'}},{id:'new',items:[]}]};
const copy=localizeGroups(original);
assert.deepEqual(copy.groups[0],{id:'old',formerlyShared:true,members:['A','B'],items:[{id:'i',amount:400}],log:[{id:'log'}],upi:{A:'a@upi'}});
assert.equal(original.groups[0].cloud.id,'remote');
assert.equal(copy.tx,original.tx);
assert.equal(copy.tasks,original.tasks);
assert.equal(copy.groups[1],original.groups[1]);
assert.equal(localizeGroups(copy),copy);
for(const f of readdirSync('src',{recursive:true}).filter(f=>/\.(js|jsx)$/.test(f))){
 const s=readFileSync('src/'+f,'utf8');
 assert(!/firestore\.googleapis\.com|@firebase\/firestore|firebase\/firestore|\/api\/groups|AccountSync|useGroupSync/.test(s),f);
}
console.log('Local snapshot migration and no automatic record sync checks passed.');
