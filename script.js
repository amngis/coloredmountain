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
function parseColumns(line){
  const token=String.raw`\d+(?:\*|(?:\*+\d+)*)`;
  if (!new RegExp(`^\\s*(?:\\(\\s*${token}(?:\\s*,\\s*${token})*\\s*\\)\\s*)+$`).test(line)) throw Error();
  const columns=[];
  for (const group of line.match(/\([^)]+\)/g)){
    const col=group.slice(1,-1).split(',').map(token=>{
      const v=parseInt(token,10), marks=[];
      if (!Number.isSafeInteger(v)) throw Error();
      for (const [,stars,num] of token.matchAll(/(\*+)(\d*)/g)){
        const color=stars.length, m=num?Number(num):v;
        if (color<marks.length || !m || m>v) throw Error();
        marks[color]=m;
      }
      return {v,marks};
    });
    appendColumn(columns,col);
  }
  return columns;
}
function value(columns,i,h){ return columns[i]?.[h]?.v??0; }
function appendColumn(columns,col){
  // Parsed and copied columns both omit trailing zeros.
  while (col.length && col[col.length-1].v===0) col.pop();
  // Each higher black parent lies on the preceding row's ancestor chain.
  let p=columns.length-1;
  col.forEach((cell,h)=>{
    if (!cell.v) throw Error();
    while (p>=0 && value(columns,p,h)>=cell.v) p=h?columns[p][h-1].black:p-1;
    if (p<0) throw Error();
    if (h===0 && cell.v!==value(columns,p,h)+1) throw Error();
    cell.black=p;
    cell.feet=cell.marks.map(m=>{
      if (m>cell.v) throw Error();
      let r=h?col[h-1].black:columns.length-1;
      while (r>=0 && value(columns,r,h)!==m-1) r=h?columns[r][h-1]?.black??-1:r-1;
      if (r<0) throw Error();
      return r;
    });
    // Legacy aliases for red-only consumers.
    cell.m=cell.marks[1]??0;
    cell.red=cell.feet[1];
    cell.blue=cell.feet[2];
  });
  columns.push(col);
}
function formatColumns(columns){
  const format=cell=>cell.v+cell.marks.map((m,c)=>'*'.repeat(c)+m).join('');
  return columns.map(col=>'('+(col.map(format).join(',')||'0')+')').join('');
}
function onFoot(cell,test){
  return test(cell.black) || cell.feet.some(p=>test(p));
}
// All colors participate in contour reachability, using the original feet.
function colorPlan(columns,root,pivot,color){
  const last=columns.length-1;
  let level=pivot;
  for (let i=root+1;i<=last;i++){
    for (let r=columns[i].length-1;r>level;r--){
      if (onFoot(columns[i][r],p=>p===root)){
        level=r;
        break;
      }
    }
  }
  const plan=[];
  plan[root]=[];
  plan[root][level]=true;
  for (let i=root+1;i<=last;i++){
    const source=columns[i];
    const edges=plan[i]=[];
    for (let r=level;r<source.length;r++){
      const cell=source[r], below=source[r-1];
      edges[r]=onFoot(cell,p=>plan[p]?.[r]) ||
        r>level && onFoot(below,p=>plan[p]?.[r-1]);
    }
  }
  return function copy(out,i,iteration){
    const source=columns[i], offset=iteration*(last-root);
    const lift=iteration*Math.max(0,columns[last].length-level);
    const col=[];
    function place(r,target){
      const cell=source[r];
      const parent=cell.black;
      const moved=p=>p>=root ? p+offset : p;
      const v=cell.v-value(columns,parent,r)+value(out,moved(parent),target);
      // The BMS cut is lexicographic: color first, then height.
      const marks=[];
      function transfer(p,c){
        if (p>=root || target===r) marks[c]=value(out,moved(p),target)+1;
      }
      if (i===last){
        const firstInherited=r>=pivot ? color : color+1;
        cell.feet.forEach((p,c)=>{ if (c<firstInherited) transfer(p,c); });
        columns[root][r]?.feet.forEach((p,c)=>{ if (c>=firstInherited) transfer(p,c); });
      }else cell.feet.forEach(transfer);
      col[target]={v,marks};
    }
    for (let r=0;r<source.length;r++){
      const target=plan[i][r]?r+lift:r;
      place(r,target);
    }
    // Only holes below a lifted edge inherit the reference edge's feet.
    for (let r=level;r<col.length;r++){
      if (!col[r] && plan[i][level]) place(level,r);
    }
    return col;
  };
}
function expand(columns,n,limit=10000){
  const last=columns.length-1, cut=columns[last], out=columns.slice(0,last);
  if (!cut?.length || !n) return out;
  let color=0, h=cut.length-1;
  cut.forEach((cell,r)=>{
    const highest=cell.marks.length-1;
    if (highest>=color){ color=highest; h=r; }
  });
  const root=color?cut[h].feet[color]:cut[h].black;
  const copy=color?colorPlan(columns,root,h,color):null;
  if (color && n>1000) throw Error(); // lift can generate quadratically many cells
  const delta=r=>cut[r].v-value(columns,root,r);
  for (let k=1;k<=n;k++){
    for (let i=root;i<last;i++){
      if (out.length>=limit){
        if (limit===columns.length) return out;
        throw Error();
      }
      const source=columns[i];
      let col;
      if (!color){
        // BMS shifts only descendants below the pivot. Keep the bad
        // root's colored feet anchored instead of translating it.
        col=Array.from({length:Math.max(source.length,h)},(_,r)=>{
          const cell=source[r];
          let p=i;
          while (p>root) p=columns[p][r]?.black??-1;
          const shift=r<h && p===root?k*delta(r):0;
          return {v:(cell?.v??0)+shift,marks:cell?.marks.map((m,c)=>m+(cell.feet[c]>=root?shift:0))??[]};
        });
      }else{
        // The first join is the reduced cut. Later joins are copies of it.
        col=i===root ? copy(out,last,k-1) : copy(out,i,k);
      }
      appendColumn(out,col);
    }
  }
  return out;
}
var input='';
var inputn='3';
function countingSequence(columns){
  let budget=10000;
  return columns.map((_,i)=>{
    const width=i+1, seen=new Set();
    let current=columns.slice(0,width);
    try {
      while (current.length===width){
        const key=formatColumns([current[i]]);
        if (--budget<0 || seen.has(key)) return '?';
        seen.add(key);
        current=expand(current,1,width);
      }
      return seen.size;
    } catch { return '?'; }
  }).join(',');
}
function drawMountain(container,label,rows){
  const figure=document.createElement('figure');
  const caption=document.createElement('figcaption');
  caption.textContent=label;
  figure.appendChild(caption);
  container.appendChild(figure);
  if (!rows.length){
    caption.textContent+=' · 空序列';
    return;
  }
  const counts=document.createElement('div');
  counts.textContent='计数序列：'+countingSequence(rows);
  figure.appendChild(counts);
  const dx=52, dy=56;
  const width=dx*rows.length, height=dy*(1+rows.reduce((a,c)=>Math.max(a,c.length),0));
  const x=i=>dx*(i+0.5), y=h=>height-dy*(h+0.5);
  const paths=[];
  rows.forEach((col,i)=>col.forEach(({black,feet},h)=>{
    const peak=`L${x(i)} ${y(h+1)}`;
    // Colors arrive in ascending order. Only coincident legs share a key.
    const legs=new Map([[black,0],[i,0]]);
    feet.forEach((p,c)=>{
      legs.set(p,c);
      legs.set(i,c); // shared right leg
    });
    legs.forEach((c,p)=>paths[c]=(paths[c]||'')+`M${x(p)} ${y(h)}${peak}`);
  }));
  const palette=['#191919','#d32f36','#1769cf','#00875a','#863ac4','#d66b00'];
  const strokes=paths.map((d,c)=>{
    const stroke=palette[c]||`hsl(${c*137%360},70%,40%)`;
    return `<path d="${d}" stroke="${stroke}" stroke-width="2" stroke-linecap="round" fill="none"/>`;
  });
  figure.insertAdjacentHTML('beforeend',`<svg width="${width}" height="${height}" role="img" aria-label="${label}">${strokes.join('')}</svg>`);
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