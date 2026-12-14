'use strict';
const $=id=>document.getElementById(id);
const classic='530070000600195000098000060800060003400803001700020006060000280000419005000080079';
const presets={classic,hard:'100007090030020008009600500005300900010080002600004000300000010040000007007000300',conflict:'550070000'+classic.slice(9),empty:'0'.repeat(81)};
let board=SudokuEngine.parse(classic),initial=[...board],givens=board.map(Boolean),selected=0,undo=[],worker=null,request=0,timeout=null,result=null,traceInitial=null,playing=null,solving=false;
const inputs=[];
function stop(){clearInterval(playing);playing=null;$('play').textContent='Play trace';}
function invalidate(){request++;stop();result=null;traceInitial=null;$('step').disabled=true;$('step').max=0;$('step').value=0;$('step-label').textContent='0 / 0';for(const id of ['play','start','finish'])$(id).disabled=true;$('solver-info').textContent='Run the solver to inspect placements, backtracking and solution count.';$('step-info').textContent='No trace recorded yet.';}
function select(index){selected=index;render();}
function edit(index,value){if(solving)return;if(givens[index]&&!$('edit-givens').checked){$('status').textContent='This is a given clue. Enable editing given clues to change it.';render();return;}if(board[index]===value)return;undo.push([...board]);invalidate();board[index]=value;$('status').textContent='Grid updated. Constraint checks are shown below.';render();}
function load(next,name){if(solving)cancel();invalidate();board=[...next];initial=[...next];givens=next.map(Boolean);undo=[];selected=0;$('edit-givens').checked=false;$('puzzle-name').textContent=name;$('status').textContent='Grid loaded. Edit empty cells or run the solver.';render();}
for(let i=0;i<81;i++){
 const input=document.createElement('input');input.type='text';input.inputMode='numeric';input.maxLength=1;input.autocomplete='off';input.setAttribute('aria-label',`Row ${Math.floor(i/9)+1}, column ${i%9+1}`);input.dataset.index=i;
 input.onfocus=()=>select(i);input.oninput=()=>{const raw=input.value;if(!/^[0-9]?$/.test(raw)){$('status').textContent='Enter a digit from 1 to 9, or clear the cell.';render();return;}edit(i,Number(raw)||0);};
 input.onkeydown=event=>{const keys={ArrowLeft:-1,ArrowRight:1,ArrowUp:-9,ArrowDown:9};if(keys[event.key]){event.preventDefault();const next=i+keys[event.key];if(next>=0&&next<81&&!(event.key==='ArrowLeft'&&i%9===0)&&!(event.key==='ArrowRight'&&i%9===8))inputs[next].focus();}else if(['Backspace','Delete','0'].includes(event.key)){event.preventDefault();edit(i,0);}else if(/^[1-9]$/.test(event.key)){event.preventDefault();edit(i,Number(event.key));}};
 inputs.push(input);$('board').append(input);
}
for(let value=1;value<=9;value++){const button=document.createElement('button');button.textContent=value;button.setAttribute('aria-label','Enter '+value+' in selected cell');button.onclick=()=>edit(selected,value);$('number-pad').append(button);}const erase=document.createElement('button');erase.textContent='×';erase.setAttribute('aria-label','Clear selected cell');erase.onclick=()=>edit(selected,0);$('number-pad').append(erase);
function render(){
 const conflicts=SudokuEngine.conflicts(board),bad=new Set(conflicts.cells),r=Math.floor(selected/9),c=selected%9;
 inputs.forEach((input,i)=>{const row=Math.floor(i/9),col=i%9,related=row===r||col===c||(Math.floor(row/3)===Math.floor(r/3)&&Math.floor(col/3)===Math.floor(c/3));input.value=board[i]||'';input.readOnly=solving||(givens[i]&&!$('edit-givens').checked);input.className=[givens[i]?'given':'',bad.has(i)?'conflicting':'',i===selected?'selected':related?'related':'',col===2||col===5?'block-right':'',row===2||row===5?'block-bottom':''].filter(Boolean).join(' ');input.setAttribute('aria-invalid',bad.has(i));});
 $('filled').textContent=board.filter(Boolean).length+' / 81';$('conflicting').textContent=bad.size;
 for(const [id,key]of [['rows','rows'],['columns','columns'],['blocks','blocks']])$(id).textContent=conflicts[key].length?conflicts[key].length+' with duplicates':'No duplicates';
 const possible=SudokuEngine.candidates(board,selected);$('cell-info').textContent=`Row ${r+1}, column ${c+1} · `+(board[selected]?`Value ${board[selected]}${givens[selected]?' · given clue':''}`:possible.length?'Allowed by current constraints: '+possible.join(', '):'No allowed values. This partial grid is blocked.');
 $('block-grid').replaceChildren();for(let block=0;block<9;block++){const indices=Array.from({length:9},(_,k)=>(Math.floor(block/3)*3+Math.floor(k/3))*9+(block%3)*3+k%3),filled=indices.filter(i=>board[i]).length,tile=document.createElement('div');tile.className=conflicts.blocks.includes(block)?'invalid':filled===9?'complete':'';tile.textContent=filled+' / 9';tile.title=`Block ${block+1}: ${filled} filled cells; sum ${indices.reduce((s,i)=>s+board[i],0)}; ${conflicts.blocks.includes(block)?'duplicate values':'no duplicates'}`;$('block-grid').append(tile);}
 $('undo').disabled=!undo.length||solving;for(const id of ['solve','hint','reset','import','example'])$(id).disabled=solving;
 if(solving){$('step').disabled=true;for(const id of ['play','start','finish'])$(id).disabled=true;}
}
function cancel(){worker?.terminate();worker=null;request++;clearTimeout(timeout);solving=false;stop();render();}
function run(action='solve'){
 if(solving)return;stop();const starting=action==='solve'&&traceInitial?[...traceInitial]:[...board],invalid=SudokuEngine.conflicts(starting);
 if(invalid.cells.length){$('status').textContent='Conflicting clues: correct the highlighted duplicates before solving.';return;}
 worker?.terminate();try{worker=new Worker('worker.js');}catch{$('status').textContent='The local solver could not start. Use a current browser and retry.';return;}
 solving=true;const id=++request;render();$('status').textContent='Searching locally and checking for a second solution…';timeout=setTimeout(()=>{cancel();$('status').textContent='Search timed out. No claim about solvability or uniqueness was made; you can edit and retry.';},10000);
 worker.onerror=()=>{cancel();$('status').textContent='Solver failed to run. Please retry.';};
 worker.onmessage=({data})=>{if(data.id!==request)return;clearTimeout(timeout);worker.terminate();worker=null;solving=false;
  if(data.error){$('status').textContent=data.error;render();return;}
  const found=data.result;
  const descriptions={unique:'Exactly one solution found.',multiple:'At least two solutions found. Showing one valid completion.',unsolvable:'No solution exists for these entries.',limit:found.solution?'A completion was found, but the search limit prevented a uniqueness decision.':'Search limit reached. Solvability and uniqueness remain unknown.',invalid:'Conflicting clues prevent a solution.'};
  if(action==='hint'){
   if(!found.solution){$('status').textContent=descriptions[found.status];render();return;}
   let cell=board.findIndex(v=>!v);if(cell<0){$('status').textContent='The grid is already complete.';render();return;}
   undo.push([...board]);invalidate();board[cell]=found.solution[cell];selected=cell;$('status').textContent=`Filled row ${Math.floor(cell/9)+1}, column ${cell%9+1} from one valid completion. This is a search-based hint.`;render();return;
  }
  result=found;traceInitial=starting;board=found.solution?[...found.solution]:[...starting];$('status').textContent=descriptions[found.status];
  $('solver-info').textContent=`${descriptions[found.status]} ${found.nodes.toLocaleString()} search nodes; ${found.backtracks.toLocaleString()} removals before the first solution; ${data.ms.toFixed(2)} ms locally.${found.truncated?' Trace recording reached the 12,000-action cap; the full solution remains available.':''}`;
  $('step').max=found.trace.length;$('step').value=found.trace.length;$('step').disabled=!found.trace.length;for(const name of ['play','start'])$(name).disabled=!found.trace.length;$('finish').disabled=!found.solution;$('step-label').textContent=found.trace.length+' / '+found.trace.length;$('step-info').textContent=found.solution?'Displaying one full solution.':'Search finished without a solution to display.';render();
 };
 worker.postMessage({id,board:starting});
}
function stepTo(value){if(!result)return;const step=Math.max(0,Math.min(result.trace.length,value));$('step').value=step;board=SudokuEngine.replay(traceInitial,result.trace,step);const event=result.trace[step-1];if(event)selected=event.index;$('step-label').textContent=step+' / '+result.trace.length;$('step-info').textContent=event?`${event.action==='place'?'Place '+event.value:'Remove a trial value'} at row ${Math.floor(event.index/9)+1}, column ${event.index%9+1}.`:'Original entries before the search.';render();}
$('solve').onclick=()=>run('solve');$('hint').onclick=()=>run('hint');$('step').oninput=()=>{stop();stepTo(Number($('step').value));};$('start').onclick=()=>{stop();stepTo(0);};$('finish').onclick=()=>{if(!result?.solution)return;stop();board=[...result.solution];$('step').value=result.trace.length;$('step-label').textContent=result.trace.length+' / '+result.trace.length;$('step-info').textContent='Displaying one full solution.';render();};
$('play').onclick=()=>{if(playing){stop();return;}if(!result)return;if(Number($('step').value)>=result.trace.length)stepTo(0);$('play').textContent='Pause trace';playing=setInterval(()=>{const next=Number($('step').value)+1;stepTo(next);if(next>=result.trace.length)stop();},90);};
$('edit-givens').onchange=render;$('example').onchange=()=>load(SudokuEngine.parse(presets[$('example').value]),$('example').selectedOptions[0].textContent);$('reset').onclick=()=>load(initial,$('puzzle-name').textContent);$('undo').onclick=()=>{if(!undo.length)return;const previous=undo.pop();invalidate();board=previous;$('status').textContent='Last edit undone.';render();};
$('import').onclick=()=>{$('import-status').textContent='';$('import-dialog').showModal();};$('close-import').onclick=()=>$('import-dialog').close();$('load-text').onclick=()=>{try{const next=SudokuEngine.parse($('puzzle-text').value);load(next,'Imported puzzle');$('import-dialog').close();}catch(error){$('import-status').textContent=error.message;}};
$('file').onchange=async event=>{const file=event.target.files[0];if(!file)return;if(file.size>100000){$('import-status').textContent='Choose a text file under 100 KB.';return;}try{$('puzzle-text').value=await file.text();$('import-status').textContent='File read locally. Select Load grid to apply it.';}catch{$('import-status').textContent='Could not read this file.';}event.target.value='';};
$('about').onclick=()=>$('info').showModal();$('close-about').onclick=()=>$('info').close();render();
