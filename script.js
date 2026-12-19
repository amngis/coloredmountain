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
  const last=mountain[0].length-1;
  let lowestRed=-1, top=-1;
  for (let h=0;h<mountain.length;h++){
    const edge=mountain[h].at(-1);
    if (edge.position+h!==last || edge.parentIndex<0) break;
    if (edge.red && lowestRed<0) lowestRed=h;
    top=h;
  }
  const result=mountainPrefix(mountain,last);
  if (!n || top<0) return result;
  const row=mountain[top];
  let root=row[row.at(-1).parentIndex];
  if (lowestRed>=0){
    // A: the top tree determines the block, the lowest red edge the insertion level.
    while (root.red && root.parentIndex>=0) root=row[root.parentIndex];
    return expandRed(result,mountain,n,root.position+top,top,lowestRed);
  }
  return expandBlack(result,mountain,n,root.position+top,top);
}
function expandBlack(result,mountain,n,badRootSeam,badRootHeight){
  // Copy the seam block. Below the cut, its first column inherits the cut's parents.
  const last=mountain[0].length-1, width=last-badRootSeam;
  for (let h=0;h<result.length;h++){
    const row=result[h], end=row.length;
    const start=row.findIndex(node=>node.position+h>=badRootSeam);
    if (start<0) continue;
    const size=end-start;
    for (let i=1;i<=n;i++){
      for (let j=start;j<end;j++){
        const join=h<badRootHeight && j===start;
        const source=join?mountain[h].at(-1):row[j];
        let parentIndex=source.parentIndex;
        if (parentIndex>=start) parentIndex+=(join?i-1:i)*size;
        row.push({position:row[j].position+i*width,parentIndex,red:source.red});
      }
    }
  }
  return result;
}
// Repeat the top tree's parent pattern, not its numeric depths.
function expandRed(result,mountain,n,seam,h,lowestRed){
  const last=mountain[0].length-1, width=last-seam;
  const columns=mountain[0].map(()=>[]);
  mountain.forEach((row,k)=>row.forEach(node=>{
    const parent=row[node.parentIndex];
    const col=node.position+k, parentCol=parent?parent.position+k:-1;
    // Compute absolute support bottom-up on the original tree, before demotion.
    // Both endpoints of a higher edge must themselves be supported edges.
    const supported=node.red && (k===0 ||
      (columns[col][k-1].supported && columns[parentCol][k-1].supported));
    columns[col].push({parent:parentCol,red:node.red,supported});
  }));
  // Support decides priority, not whether other red labels are erased.
  let selected=lowestRed;
  for (let k=h;k>lowestRed;k--){
    if (columns[last][k].red && !columns[last][k].supported){
      selected=k;
      break;
    }
  }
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
        // Replace the selected edge with i black edges and lift its suffix.
        for (let k=0;k<h+i;k++){
          const {parent}=columns[last][Math.min(k,h)];
          const red=k<selected ? columns[last][k].red :
            k>=selected+i && columns[last][k-i+1].red;
          append(k,parent>=seam?parent+(i-1)*width:parent,red);
        }
        append(h+i,-1,false);
      }else{
        for (const [k,{parent,red}] of columns[j].entries()){
          const target=parent>=seam?parent+i*width:parent;
          if (k===h && ascending.has(j)){
            for (let level=h;level<h+i;level++) append(level,target,red);
          }
          const level=k>=h && ascending.has(j)?k+i:k;
          // An external parent may not reach the lifted level. End the column
          // there instead of creating nodes above a missing edge.
          if (parent>=0 && !indices[level]?.has(target)){
            append(level,-1,false);
            break;
          }
          append(level,target,red);
        }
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