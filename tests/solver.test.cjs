const {test}=require('node:test'),assert=require('node:assert/strict');
const {parse,conflicts,candidates,solve,replay}=require('../web/engine.js');
const puzzle=parse('530070000600195000098000060800060003400803001700020006060000280000419005000080079');
test('parsing accepts nine rows, dots and separators but rejects malformed grids',()=>{
 assert.deepEqual(parse(puzzle.join('').replace(/0/g,'.')),puzzle);assert.deepEqual(parse(puzzle.join(', ')),puzzle);
 assert.throws(()=>parse('0'.repeat(80)),/81/);assert.throws(()=>parse('a'.repeat(81)),/81/);assert.throws(()=>conflicts(Array(80).fill(0)));assert.throws(()=>conflicts(Array(81).fill(10)));
});
test('duplicate detection includes index zero, ignores blanks and checks every unit',()=>{
 const grid=Array(81).fill(0);assert.equal(conflicts(grid).cells.length,0);grid[0]=5;grid[1]=5;grid[9]=5;
 const bad=conflicts(grid);assert.deepEqual([...bad.cells].sort((a,b)=>a-b),[0,1,9]);assert.deepEqual(bad.rows,[0]);assert.deepEqual(bad.columns,[0]);assert.deepEqual(bad.blocks,[0]);assert.equal(solve(grid).status,'invalid');
});
test('a known puzzle has exactly one valid solution with clues preserved',()=>{
 const original=[...puzzle],result=solve(puzzle);assert.equal(result.status,'unique');assert.equal(conflicts(result.solution).cells.length,0);assert.ok(result.solution.every(v=>v>=1&&v<=9));
 original.forEach((v,i)=>{if(v)assert.equal(result.solution[i],v);});assert.deepEqual(puzzle,original);
 assert.deepEqual(replay(puzzle,result.trace,result.trace.length),result.solution);
});
test('distinguishes locally consistent but unsatisfiable grids, multiple solutions and search limits',()=>{
 const impossible=[...puzzle];impossible[2]=1;assert.equal(conflicts(impossible).cells.length,0);assert.equal(solve(impossible).status,'unsolvable');
 assert.equal(solve(Array(81).fill(0)).status,'multiple');assert.equal(solve(puzzle,1).status,'limit');
});
test('trace events are legal placements/removals and replay to the first solution',()=>{
 const hard=parse('100007090030020008009600500005300900010080002600004000300000010040000007007000300'),result=solve(hard),state=[...hard];assert.equal(result.status,'unique');
 for(const event of result.trace){if(event.value){assert.equal(state[event.index],0);assert.ok(candidates(state,event.index).includes(event.value));}state[event.index]=event.value;assert.equal(conflicts(state).cells.length,0);}
 assert.deepEqual(state,result.solution);assert.ok(result.backtracks>0);
});
