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
  if (!/^\s*(?:\(\s*\d+(?:\*\d*)?(?:\s*,\s*\d+(?:\*\d*)?)*\s*\)\s*)+$/.test(line)) throw Error();
  const columns=[];
  for (const group of line.match(/\([^)]+\)/g)){
    const col=group.slice(1,-1).split(',').map(token=>{
      const [number,mark]=token.trim().split('*');
      const v=Number(number), m=mark===undefined?0:mark===''?v:Number(mark);
      if (!Number.isSafeInteger(v) || mark!==undefined && (!m || m>v)) throw Error();
      return {v,m};
    });
    while (col.length && !col[col.length-1].v) col.pop();
    appendColumn(columns,col);
  }
  return columns;
}
function value(columns,i,h){ return columns[i]?.[h]?.v??0; }
function appendColumn(columns,col){
  // Each higher black parent lies on the preceding row's ancestor chain.
  let p=columns.length-1;
  col.forEach((cell,h)=>{
    if (!cell.v) throw Error();
    while (p>=0 && value(columns,p,h)>=cell.v) p=h?columns[p][h-1].black:p-1;
    if (p<0) throw Error();
    cell.black=p;
    if (cell.m){
      let r=columns.length-1;
      while (r>=0 && value(columns,r,h)!==cell.m-1) r=h?columns[r][h-1]?.black??-1:r-1;
      // Lifted shorthand can lack a matching value in this row.
      if (r<0 && h>0 && cell.m===cell.v) r=p;
      if (r<0) throw Error();
      cell.red=r;
    }
  });
  columns.push(col);
}
function formatColumns(columns){
  return columns.map(col=>'('+(col.map(({v,m})=>m?v+'*'+m:v).join(',')||'0')+')').join('');
}
function expand(columns,n,limit=10000){
  const last=columns.length-1, cut=columns[last], out=columns.slice(0,last);
  if (!cut?.length || !n) return out;
  let h=cut.length-1;
  while (h>=0 && !cut[h].m) h--;
  const red=h>=0;
  if (!red) h=cut.length-1;
  const root=red?cut[h].red:cut[h].black, base=columns[root];
  const rise=cut.length-base.length;
  const delta=r=>cut[r].v-value(columns,root,r);
  for (let k=1;k<=n;k++){
    for (let i=root;i<last;i++){
      if (out.length>=limit){
        if (limit===columns.length) return out;
        throw Error();
      }
      const source=columns[i];
      let col;
      if (!red){
        // BMS shifts only descendants below the pivot. Keep the bad
        // root's red foot anchored instead of translating it.
        col=Array.from({length:Math.max(source.length,h)},(_,r)=>{
          const cell=source[r];
          let p=i;
          while (p>root) p=columns[p][r]?.black??-1;
          const shift=r<h && p===root?k*delta(r):0;
          return {v:(cell?.v??0)+shift,m:cell?.m?cell.m+(cell.red>=root?shift:0):0};
        });
      }else if (i===root){
        // At each join use the reduced cut, then extend its upper slope.
        col=cut.map(({v,m},r)=>{
          if (r===h) m=columns[root][h]?.m??0;
          const shift=(k-1)*delta(r);
          return {v:v+shift,m:m && r<h?m+shift:m};
        });
        // A multi-row gap continues the descending slope across copies.
        if (rise>1 && k>1){
          col=out[out.length-1].map(({v},r)=>({v:v+1,m:col[r]?.m??0}));
          col.push({v:1,m:0});
        }else if (rise===1){
          for (let t=k-1;t>0;t--) col.push({v:t*cut[cut.length-1].v,m:0});
        }
      }else{
        // Lift the intervening mountains and fill the gap underneath.
        const lift=Math.max(0,rise)+(k-1)*(rise>1?2:Math.max(0,rise));
        col=Array.from({length:lift},(_,r)=>{
          const v=value(out,out.length-1,0)+1-r*(rise===1?cut[cut.length-1].v:1);
          return {v,m:source[0]?.m && (!base.length || !r)?v:0};
        });
        for (const {v,m} of source) col.push({v,m:base.length && lift?0:m});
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
  let edges='', redEdges='';
  rows.forEach((col,i)=>col.forEach(({black,red},h)=>{
    const peak=`L${x(i)} ${y(h+1)}`;
    edges+=`M${x(black)} ${y(h)}${peak}L${x(i)} ${y(h)}`;
    if (red!==undefined) redEdges+=`M${x(red)} ${y(h)}${peak}`;
  }));
  figure.insertAdjacentHTML('beforeend',`<svg width="${width}" height="${height}" role="img" aria-label="${label}">
    <path d="${edges}" stroke="#191919" stroke-width="1.6" fill="none"/>
    <path d="${redEdges}" stroke="#d32f36" stroke-width="2" fill="none"/></svg>`);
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