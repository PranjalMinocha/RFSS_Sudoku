(function(root){
 'use strict';
 function parse(text){const clean=text.replace(/[\s,;|]/g,'');if(!/^[0-9.]{81}$/.test(clean))throw new Error('Enter exactly 81 digits or dots. Use 0 or . for empty cells.');return [...clean].map(c=>c==='.'?0:Number(c));}
 function conflicts(board){
  if(!Array.isArray(board)||board.length!==81||board.some(v=>!Number.isInteger(v)||v<0||v>9))throw new Error('The grid must contain 81 integers from 0 to 9.');
  const cells=new Set(),groups={rows:[],columns:[],blocks:[]};
  for(const kind of Object.keys(groups))for(let g=0;g<9;g++){
   const indices=Array.from({length:9},(_,k)=>kind==='rows'?g*9+k:kind==='columns'?k*9+g:(Math.floor(g/3)*3+Math.floor(k/3))*9+(g%3)*3+k%3),seen=new Map();let invalid=false;
   for(const i of indices){if(!board[i])continue;if(seen.has(board[i])){cells.add(i);cells.add(seen.get(board[i]));invalid=true;}else seen.set(board[i],i);}
   if(invalid)groups[kind].push(g);
  }return {cells:[...cells],...groups};
 }
 function candidates(board,index){if(board[index])return [];const r=Math.floor(index/9),c=index%9,used=new Set();for(let k=0;k<9;k++){used.add(board[r*9+k]);used.add(board[k*9+c]);used.add(board[(Math.floor(r/3)*3+Math.floor(k/3))*9+Math.floor(c/3)*3+k%3]);}return [1,2,3,4,5,6,7,8,9].filter(v=>!used.has(v));}
 function solve(original,maxNodes=250000){
  const invalid=conflicts(original);if(invalid.cells.length)return {status:'invalid',conflicts:invalid,solution:null,trace:[],nodes:0,backtracks:0};
  const board=[...original];let nodes=0,backtracks=0,count=0,solution=null,trace=[],savedTrace=[],truncated=false,limited=false;
  function record(index,value,action){if(count)return;if(trace.length<12000)trace.push({index,value,action});else truncated=true;}
  function search(){
   if(count>=2||limited)return;if(nodes>=maxNodes){limited=true;return;}nodes++;
   let chosen=-1,choices=null;
   for(let i=0;i<81;i++)if(!board[i]){const possible=candidates(board,i);if(!possible.length)return;if(!choices||possible.length<choices.length){chosen=i;choices=possible;if(choices.length===1)break;}}
   if(chosen<0){count++;if(!solution){solution=[...board];savedTrace=[...trace];}return;}
   for(const value of choices){board[chosen]=value;record(chosen,value,'place');search();board[chosen]=0;if(count<1){backtracks++;record(chosen,0,'backtrack');}if(count>=2||limited)return;}
  }
  search();return {status:count>=2?'multiple':limited?'limit':count===1?'unique':'unsolvable',solution,trace:solution?savedTrace:trace,nodes,backtracks,truncated,solutionsFound:count};
 }
 function replay(initial,trace,step){const result=[...initial];for(let i=0;i<Math.min(step,trace.length);i++)result[trace[i].index]=trace[i].value;return result;}
 const api={parse,conflicts,candidates,solve,replay};if(typeof module!=='undefined')module.exports=api;else root.SudokuEngine=api;
})(typeof self==='undefined'?globalThis:self);
