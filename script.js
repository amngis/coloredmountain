var lineBreakRegex=/\r?\n/g;
window.onload=function (){
  console.clear();
  dg('input').onkeydown=handlekey;
  dg('input').onfocus=handlekey;
  dg('input').onmousedown=handlekey;
  load();
  expandall();
}
function dg(s){
  return document.getElementById(s);
}
function expand(mountain,n){
  const result=mountain.map(row=>row.slice());
  const last=mountain[0].length-1;
  if (mountain[0][last].parentIndex===-1){
    result[0].pop();
  }else{
    // The highest edge of the last column determines the cut and seam.
    let actualCutHeight=mountain.length-1;
    while (mountain[actualCutHeight][mountain[actualCutHeight].length-1].position+actualCutHeight!==last) actualCutHeight--;
    const badRootHeight=actualCutHeight-1;
    const row=mountain[badRootHeight], peak=row[row.length-1];
    // A red peak can reach beyond its parent only through further red edges.
    let root=row[peak.parentIndex];
    const copyCutAtJoin=peak.red && root.red;
    if (copyCutAtJoin){
      while (root.red && root.parentIndex>=0) root=row[root.parentIndex];
    }
    const badRootSeam=root.position+badRootHeight;
    const cutHeight=copyCutAtJoin?actualCutHeight:badRootHeight;
    for (var i=0;i<=actualCutHeight;i++) result[i].pop(); //cut child
    while (result.length && !result[result.length-1].length) result.pop();
    if (peak.red && !copyCutAtJoin) return expandRed(result,mountain,n,badRootSeam,badRootHeight);
    var afterCutHeight=result.length;
    var afterCutLength=result[0].length;
    var badRootSeamHeight=afterCutHeight-1;
    while (true){
      var l=0;
      while (mountain[badRootSeamHeight][l]&&mountain[badRootSeamHeight][l].position+badRootSeamHeight<badRootSeam) l++;
      if (mountain[badRootSeamHeight][l]&&mountain[badRootSeamHeight][l].position+badRootSeamHeight==badRootSeam) break;
      badRootSeamHeight--;
    }
    badRootSeamHeight++;
    //Create Mt.Fuji shell
    for (var i=1;i<=n;i++){ //iteration
      const end=peak.red && i===n ? badRootSeam+1 : afterCutLength;
      for (var j=badRootSeam;j<end;j++){ //seam
        var isAscending;
        var p=0; //simplified; may not work
        while (mountain[badRootHeight][p].position+badRootHeight<j) p++;
        if (mountain[badRootHeight][p].position+badRootHeight==j){
          while (true){
            if (!mountain[badRootHeight][p]||mountain[badRootHeight][p].position+badRootHeight<badRootSeam){
              isAscending=false;
              break;
            }
            if (mountain[badRootHeight][p].position+badRootHeight==badRootSeam){
              isAscending=true;
              break;
            }
            p=mountain[badRootHeight][p].parentIndex;
          }
        }else{
          isAscending=false;
        }
        var seamHeight=afterCutHeight-1;
        while (true){
          var l=0;
          while (mountain[seamHeight][l]&&mountain[seamHeight][l].position+seamHeight<j) l++;
          if (mountain[seamHeight][l]&&mountain[seamHeight][l].position+seamHeight==j) break;
          seamHeight--;
        }
        seamHeight++;
        var isReplacingCut=j==badRootSeam;
        //console.log([j,seamHeight]);
        if (isAscending){
          for (var k=0;k<seamHeight+(cutHeight-badRootHeight)*i;k++){
            if (!result[k]) result.push([]);
            if (k<badRootHeight){ //Bb
              var sy=k;
              var sx;
              if (isReplacingCut){
                sx=mountain[sy].length-1;
              }else{
                sx=0;
                while (mountain[sy][sx].position+sy<j) sx++;
              }
              var sourceParentIndex=mountain[sy][sx].parentIndex;
              var parentShifts=i-isReplacingCut;
              var parentPosition=mountain[sy][sourceParentIndex]?mountain[sy][sourceParentIndex].position+parentShifts*(afterCutLength-badRootSeam)*(mountain[sy][sourceParentIndex].position+sy>=badRootSeam)-(k-sy):-1;
              var parentIndex=0;
              while (result[k][parentIndex]&&result[k][parentIndex].position<parentPosition) parentIndex++;
              if (!result[k][parentIndex]||result[k][parentIndex].position!=parentPosition) parentIndex=-1;
              result[k].push({
                position:j+(afterCutLength-badRootSeam)*i-k,
                parentIndex:parentIndex,
                red:mountain[sy][sx].red,
              });
            }else if (k<=badRootHeight+(cutHeight-badRootHeight)*(i-isReplacingCut)){ //Br replace
              var sy=badRootHeight;
              var sx;
              if (copyCutAtJoin&&isReplacingCut){
                sx=mountain[sy].length-1;
              }else{
                sx=0;
                while (mountain[sy][sx].position+sy<j) sx++;
              }
              var sourceParentIndex=mountain[sy][sx].parentIndex;
              var parentShifts=i-isReplacingCut;
              var parentPosition=mountain[sy][sourceParentIndex]?mountain[sy][sourceParentIndex].position+parentShifts*(afterCutLength-badRootSeam)*(mountain[sy][sourceParentIndex].position+sy>=badRootSeam)-(k-sy):-1;
              var parentIndex=0;
              while (result[k][parentIndex]&&result[k][parentIndex].position<parentPosition) parentIndex++;
              if (!result[k][parentIndex]||result[k][parentIndex].position!=parentPosition) parentIndex=-1;
              result[k].push({
                position:j+(afterCutLength-badRootSeam)*i-k,
                parentIndex:parentIndex,
                // Only the cut column's red peak loses its color.
                red:mountain[sy][sx].red && !(copyCutAtJoin && isReplacingCut),
              });
            }else if (isReplacingCut&&k<=badRootHeight+(cutHeight-badRootHeight)*i){ //Br extend
              var sy=k-(cutHeight-badRootHeight)*(i-1);
              var sx;
              if (copyCutAtJoin&&isReplacingCut){
                sx=mountain[sy].length-1;
              }else{
                sx=0;
                while (mountain[sy][sx].position+sy<j) sx++;
              }
              var sourceParentIndex=mountain[sy][sx].parentIndex;
              var parentShifts=i-isReplacingCut;
              var parentPosition=mountain[sy][sourceParentIndex]?mountain[sy][sourceParentIndex].position+parentShifts*(afterCutLength-badRootSeam)*(mountain[sy][sourceParentIndex].position+sy>=badRootSeam)-(k-sy):-1;
              var parentIndex=0;
              while (result[k][parentIndex]&&result[k][parentIndex].position<parentPosition) parentIndex++;
              if (!result[k][parentIndex]||result[k][parentIndex].position!=parentPosition) parentIndex=-1;
              result[k].push({
                position:j+(afterCutLength-badRootSeam)*i-k,
                parentIndex:parentIndex,
                red:mountain[sy][sx].red,
              });
            }else{ //Be
              //if (isReplacingCut) console.warn("Climbing doesn't all the way. Makes sense.");
              var sy=k-(cutHeight-badRootHeight)*i;
              var sx;
              if (copyCutAtJoin&&isReplacingCut){
                sx=mountain[sy].length-1;
              }else{
                sx=0;
                while (mountain[sy][sx].position+sy<j) sx++;
              }
              var sourceParentIndex=mountain[sy][sx].parentIndex;
              var parentShifts=i-isReplacingCut;
              var parentPosition=mountain[sy][sourceParentIndex]?mountain[sy][sourceParentIndex].position+parentShifts*(afterCutLength-badRootSeam)*(mountain[sy][sourceParentIndex].position+sy>=badRootSeam)-(k-sy):-1;
              var parentIndex=0;
              while (result[k][parentIndex]&&result[k][parentIndex].position<parentPosition) parentIndex++;
              if (!result[k][parentIndex]||result[k][parentIndex].position!=parentPosition) parentIndex=-1;
              result[k].push({
                position:j+(afterCutLength-badRootSeam)*i-k,
                parentIndex:parentIndex,
                red:mountain[sy][sx].red,
              });
            }
          }
        }else{
          if (isReplacingCut) console.warn("Cut child and not connected to bad root. Makes sense.");
          for (var k=0;k<seamHeight;k++){
            if (!result[k]) result.push([]);
            //if statement is here to line up indents
            if (true){ //Bb
              var sy=k;
              var sx;
              if (isReplacingCut){
                sx=mountain[sy].length-1;
              }else{
                sx=0;
                while (mountain[sy][sx].position+sy<j) sx++;
              }
              var sourceParentIndex=mountain[sy][sx].parentIndex;
              var parentShifts=i-isReplacingCut;
              var parentPosition=mountain[sy][sourceParentIndex]?mountain[sy][sourceParentIndex].position+parentShifts*(afterCutLength-badRootSeam)*(mountain[sy][sourceParentIndex].position+sy>=badRootSeam)-(k-sy):-1;
              var parentIndex=0;
              while (result[k][parentIndex]&&result[k][parentIndex].position<parentPosition) parentIndex++;
              if (!result[k][parentIndex]||result[k][parentIndex].position!=parentPosition) parentIndex=-1;
              result[k].push({
                position:j+(afterCutLength-badRootSeam)*i-k,
                parentIndex:parentIndex,
                red:mountain[sy][sx].red,
              });
            }
          }
        }
      }
    }
  }
  while (result.length && !result[result.length-1].length) result.pop();
  return result;
}
// At a red join the cut supplies the lower edges, the direct parent
// supplies the upper ones. Each further join inserts one more black edge.
function expandRed(result,mountain,n,seam,h){
  const last=mountain[0].length-1, width=last-seam;
  const columns=mountain[0].map(()=>[]);
  mountain.forEach((row,k)=>row.forEach(node=>{
    const parent=row[node.parentIndex];
    columns[node.position+k].push({parent:parent?parent.position+k:-1,red:node.red});
  }));
  const indices=result.map((row,k)=>new Map(row.map((node,i)=>[node.position+k,i])));
  // Only descendants of the seam at the cut level climb with it.
  const ascending=new Set([seam]);
  for (let j=seam+1;j<last;j++){
    if (ascending.has(columns[j][h]?.parent)) ascending.add(j);
  }
  for (let i=1;i<=n;i++){
    // The final copy ends at the join itself.
    for (let j=seam;j<(i===n?seam+1:last);j++){
      const col=j+i*width;
      function append(k,parent,red){
        if (!result[k]) { result.push([]); indices.push(new Map()); }
        const parentIndex=parent<0?-1:indices[k].get(parent);
        if (parentIndex===undefined) throw Error('Missing red expansion parent');
        indices[k].set(col,result[k].length);
        result[k].push({position:col-k,parentIndex,red});
      }
      if (j===seam){
        for (let k=0;k<h;k++){
          const {parent,red}=columns[last][k];
          append(k,parent>=seam?parent+(i-1)*width:parent,red);
        }
        for (let k=h;k<h+i;k++) append(k,col-width,false);
        if (columns[j].length===h+1) append(h+i,-1,false);
        else for (let k=h+1;k<columns[j].length;k++){
          const {parent,red}=columns[j][k];
          if (parent>=0 && !indices[k+i-1]?.has(parent)){
            append(k+i-1,-1,false);
            break;
          }
          append(k+i-1,parent,red);
        }
      }else{
        columns[j].forEach(({parent,red},k)=>{
          const target=parent>=seam?parent+i*width:parent;
          if (k===h && ascending.has(j)){
            for (let level=h;level<h+i;level++) append(level,target,red);
          }
          append(k>=h && ascending.has(j)?k+i:k,target,red);
        });
      }
    }
  }
  return result;
}
var input="";
var inputn="3";
// Truncation is reachable by repeated [0]. Keep the actual nodes so that
// red edges and parent indices survive.
function mountainPrefix(rows,width){
  return rows.map((row,h)=>row.filter(node=>node.position+h<width))
             .filter(row=>row.length);
}
function countingSequence(rows){
  if (!rows.length) return '';
  const ranks=[];
  let budget=10000;
  for (let width=1;width<=rows[0].length;width++){
    // For a standard input, each prefix and all its descendants are standard.
    // Every positive expansion has the same first replacement column.
    // Later columns can be deleted, but cannot change that column until
    // it becomes the last one. Thus [1] followed by truncation suffices.
    let current=mountainPrefix(rows,width);
    const seen=new Set();
    try {
      while (current[0]?.length===width){
        const key=formatColumns(current);
        if (seen.has(key) || --budget<0) throw Error();
        seen.add(key);
        if (current[0][width-1].parentIndex<0) break;
        current=mountainPrefix(expand(current,1),width);
      }
      ranks.push(seen.size);
    } catch (error){
      // Do not report a partial traversal as an exact count.
      ranks.push('?');
    }
  }
  return ranks.join(',');
}
function drawMountain(container,label,rows){
  const figure=document.createElement('figure');
  const caption=document.createElement('figcaption');
  caption.textContent=label;
  figure.appendChild(caption);
  container.appendChild(figure);
  if (!rows.length || !rows[0].length){
    caption.textContent+=' · 空序列';
    return;
  }
  const counts=document.createElement('div');
  counts.textContent='计数序列：'+countingSequence(rows);
  figure.appendChild(counts);
  const dx=52, dy=56;
  const width=dx*rows[0].length, height=dy*rows.length;
  // Align nodes by column.
  const x=(node,h)=>dx*(node.position+h+0.5);
  const y=h=>height-dy*(h+0.5);
  let edges='', redEdges='';
  rows.forEach((row,h)=>{
    for (const node of row){
      const cx=x(node,h), cy=y(h), parent=row[node.parentIndex];
      if (parent){
        const edge=`M${x(parent,h)} ${cy}L${cx} ${cy-dy}L${cx} ${cy}`;
        if (node.red) redEdges+=edge; else edges+=edge;
      }
    }
  });
  figure.insertAdjacentHTML('beforeend',`<svg width="${width}" height="${height}" role="img" aria-label="${label}">
    <path d="${edges}" stroke="#75a9a5" stroke-width="1.6" fill="none"/>
    <path d="${redEdges}" stroke="#d32f36" stroke-width="2" fill="none"/></svg>`);
}
// Each column lists parent-chain depths from the base to the peak.
function formatColumns(rows){
  if (!rows.length) return '';
  const columns=rows[0].map(()=>[]);
  rows.forEach((row,h)=>{
    const depths=[];
    for (const node of row){
      const depth=node.parentIndex<0?0:depths[node.parentIndex]+1;
      depths.push(depth);
      // Omit the terminal zero except for a single-node column.
      if (h===0 || depth>0) columns[node.position+h].push(node.red?depth+'*':depth);
    }
  });
  return columns.map(col=>'('+col.join(',')+')').join('');
}
function parseColumns(line){
  if (!/^\s*(?:\(\s*\d+\*?(?:\s*,\s*\d+\*?)*\s*\)\s*)+$/.test(line)) throw Error();
  const marks=line.match(/\([^)]+\)/g).map(group=>group.slice(1,-1).split(',').map(token=>{
    const red=/^\s*[1-9]\d*\*\s*$/.test(token);
    if (token.includes('*') && !red) throw Error();
    return red;
  }));
  line=line.replace(/\*/g,'');
  const columns=line.match(/\([^)]+\)/g).map(group=>group.slice(1,-1).split(',').map(Number));
  const rows=[], parents=[], indices=[];
  columns.forEach((col,i)=>{
    const height=col[0]===0?0:col.length;
    if (!height && col.length!==1) throw Error();
    parents.push([]);
    indices.push([]);
    let p=i-1;
    // Include the implicit terminal root. Parent columns and row indices
    // differ on sparse upper rows.
    for (let h=0;h<=height;h++){
      if (!rows[h]) rows.push([]);
      let parentIndex=-1;
      if (h<height){
        if (!col[h]) throw Error();
        const depth=k=>columns[k][h]??0;
        while (p>=0 && depth(p)>=col[h]) p=h?parents[p][h-1]:p-1;
        if (p<0 || depth(p)!==col[h]-1 || indices[p][h]===undefined) throw Error();
        parents[i][h]=p;
        parentIndex=indices[p][h];
      }
      indices[i][h]=rows[h].length;
      rows[h].push({position:i-h,parentIndex,red:!!marks[i][h]});
    }
  });
  return rows;
}
function expandall(){
  if (input==dg("input").value&&inputn==dg("inputn").value) return;
  input=dg("input").value;
  inputn=dg("inputn").value;
  const charts=dg('mountains');
  charts.textContent='';
  const lines=input.split(lineBreakRegex);
  dg('output').value=lines.map((line,index)=>{
    if (!line.trim()) return '';
    const group=document.createElement('section');
    charts.appendChild(group);
    try {
      let rows=parseColumns(line);
      drawMountain(group,(lines.length>1?`第 ${index+1} 行 · `:'')+'原序列',rows);
      const steps=inputn.split(',').map(s=>s.trim());
      if (!steps.every(s=>/^\d+$/.test(s))) throw Error();
      for (let i=0;i<steps.length && rows.length;i++){
        const n=Math.min(steps[i],10);
        rows=expand(rows,n);
      }
      drawMountain(group,'展开后',rows);
      return formatColumns(rows);
    } catch (error){
      const message=document.createElement('div');
      message.className='error';
      message.textContent='无法展开，请检查序列和展开参数。';
      group.appendChild(message);
      return '';
    }
  }).join('\n');
}
window.onpopstate=function (e){
  load();
  expandall();
}
/*function saveSimple(clipboard){
  var encodedInput=input.split(lineBreakRegex).map(e=>e.split(itemSeparatorRegex).map(parseSequenceElement).map(e=>e.forcedParent?e.value+"v"+e.parentIndex:e.value)).join(";");
  history.pushState(encodedInput,"","?"+encodedInput);
  if (clipboard){
    var copyarea=dg("copyarea");
    copyarea.value=location.href;
    copyarea.style.display="";
    copyarea.select();
    copyarea.setSelectionRange(0,99999);
    document.execCommand("copy");
    copyarea.style.display="none";
  }
}
function saveDetailed(clipboard){
  var state={};
  for (var i of options){
    state[i]=window[i];
  }
  var encodedState=btoa(JSON.stringify(state)).replace(/\+/g,"-").replace(/\//g,"_").replace(/\=/g,"");
  history.pushState(state,"","?"+encodedState);
  if (clipboard){
    var copyarea=dg("copyarea");
    copyarea.value=location.href;
    copyarea.style.display="";
    copyarea.select();
    copyarea.setSelectionRange(0,99999);
    document.execCommand("copy");
    copyarea.style.display="none";
  }
}*/
function load(){/*
  var encodedState=location.search.substring(1);
  if (!encodedState) return;
  try{
    var state=encodedState.replace(/\-/g,"+").replace(/_/g,"/");
    if (state.length%4) state+="=".repeat(4-state.length%4);
    state=JSON.parse(atob(state));
  }catch (e){ //simple
    var input=encodedState.replace(/;/g,"\r\n");
    dg("input").value=input;
  }finally{ //detailed
    console.log(state);
    for (var i of options){
      if (state[i]) dg(i).value=state[i];
    }
  }
*/}
var handlekey=function(e){
  setTimeout(expandall,0,true);
}
//console.log=function (s){alert(s)};
window.onerror=function (e,s,l,c,o){alert(JSON.stringify(e+"\n"+s+":"+l+":"+c+"\n"+o.stack))}