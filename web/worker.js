importScripts('engine.js');
self.onmessage=({data})=>{try{const started=performance.now(),result=SudokuEngine.solve(data.board);self.postMessage({id:data.id,result,ms:performance.now()-started});}catch(error){self.postMessage({id:data.id,error:error.message});}};
