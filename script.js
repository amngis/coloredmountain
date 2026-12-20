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
// 去掉末列（列号 = last），保留其余节点。末列是 最右一列，各行里它的节点都排在末尾，
// 所以剩余节点的 parentIndex 不需要改。
function mountainPrefix(mountain, last){
  const result = mountain.map((row, h) => row.filter(node => node.position + h < last));
  while (result.length && !result[result.length - 1].length) result.pop();
  return result;
}

function expand(mountain, n){
  const last = mountain[0].length - 1;
  let lowestMarked = -1, top = -1;
  for (let h = 0; h < mountain.length; h++){
    const edge = mountain[h].at(-1);
    if (edge.position + h !== last || edge.parentIndex < 0) break;
    if (edge.grade && lowestMarked < 0) lowestMarked = h;
    top = h;
  }
  const result = mountainPrefix(mountain, last);
  if (!n || top < 0) return result;
  if (lowestMarked >= 0) return expandColored(result, mountain, n);
  const row = mountain[top], peak = row.at(-1), parent = row[peak.parentIndex];
  return expandBlack(result, mountain, n, parent.position + top, top);
}

// expandBlack 只改一行：颜色取被复制的块
//   grade: row[j].grade          // 原来是 source.grade
// 黑色剪断：复制缝块。
// 剪断高度以下的行，块的首列沿用剪断处（原末列）的父节点；其余按块链式接到前一份副本。
// 颜色一律取自被复制的块，这样末列全黑时 (0)(1*)(2,1)[2] → (0)(1*)(2*)(3*) 而不是 (0)(1*)(2)(3)。
function expandBlack(result, mountain, n, badRootSeam, badRootHeight){
  const last = mountain[0].length - 1;
  const width = last - badRootSeam;                 // 每份副本整体右移的距离
  for (let h = 0; h < result.length; h++){
    const row = result[h];
    const end = row.length;                         // 复制前块的末尾（下标），副本追加在其后
    const start = row.findIndex(node => node.position + h >= badRootSeam);
    if (start < 0) continue;                        // 这一行没有缝块，跳过
    const size = end - start;                       // 缝块在该行的节点数
    for (let i = 1; i <= n; i++){
      for (let j = start; j < end; j++){
        const join = h < badRootHeight && j === start;          // 剪断以下、块的首节点：接回剪断处
        const source = join ? mountain[h].at(-1) : row[j];      // 父节点来源：剪断处 / 块本身
        let parentIndex = source.parentIndex;
        if (parentIndex >= start) parentIndex += (join ? i - 1 : i) * size;   // 父节点在块内 → 指向前一份副本
        row.push({
          position: row[j].position + i * width,
          parentIndex,
          grade: row[j].grade                       // ← 改动：颜色取被复制的块
        });
      }
    }
  }
  return result;
}

function expandColored(result, mountain, n){
  const last = mountain[0].length - 1;
  const colNode = [];
  for (let r = 0; r < mountain.length; r++){
    const row = mountain[r];
    for (let i = 0; i < row.length; i++) if (row[i].position + r === last) colNode[r] = row[i];
  }
  const H = colNode.length - 1;                       // 条目在行 0..H-1，根在行 H
  const depthOf = mountain.map(row => { const d = []; for (let i = 0; i < row.length; i++){ const p = row[i].parentIndex; d.push(p < 0 ? 0 : d[p] + 1); } return d; });
  const depC = [], gradeC = [];
  for (let h = 0; h < H; h++){ depC[h] = depthOf[h].indexOf(depthOf[h].find((_, i) => mountain[h][i] === colNode[h])); }
  // 上面一行写得绕，等价于：depC[h] = 末列第 h 行节点的深度；写成下面这样更清楚：
  for (let h = 0; h < H; h++){ const i = mountain[h].indexOf(colNode[h]); depC[h] = depthOf[h][i]; gradeC[h] = colNode[h].grade; }

  // 1) 行号最大的带星项去星 → B
  let sel = -1;
  for (let h = 0; h < H; h++) if (gradeC[h] > 0) sel = h;
  const B = { depth: depC.slice(), grade: gradeC.map((g, h) => (h === sel ? g - 1 : g)) };

  // 同行左侧最近节点（左脚 / 左滑）
  const leftOf = r => { const row = mountain[r]; const i = row.indexOf(colNode[r]); return i > 0 ? row[i - 1] : null; };
  const leftOfNode = nd => { const row = mountain[nd.row]; const i = row.indexOf(nd.node); return i > 0 ? row[i - 1] : null; };

  // 2) a
  const topNode = { row: 0, node: colNode[0] };
  let a;
  if (sel === 0) a = { row: 0, node: leftOf(0) };
  else if (gradeC[0] > 0) a = topNode;                          // 「？」顶项自身带星
  else {
    let cur = topNode, guard = 0;
    while (cur && guard++ < 1e4){
      const nd = cur.node;
      if (nd.parentIndex >= 0) cur = { row: cur.row, node: mountain[cur.row][nd.parentIndex] };
      else { const l = leftOfNode(cur); if (!l) break; cur = { row: cur.row, node: l }; }
      const c = cur.node;
      if (cur.row === sel && (c.parentIndex < 0 || depthOf[cur.row][c.parentIndex] === 0)) break;
    }
    a = cur;
  }
  const aCol = a ? a.node.position + a.row : -1;

  // 3) 颜色链
  const chain = [];
  { let cur = a, guard = 0;
    while (cur && guard++ < 1e4){
      chain.push(cur.node.grade);
      const nd = cur.node;
      if (nd.parentIndex >= 0 && depthOf[cur.row][nd.parentIndex] > 0) cur = { row: cur.row, node: mountain[cur.row][nd.parentIndex] };
      else { const l = leftOfNode(cur); cur = l ? { row: cur.row, node: l } : null; }
    } }
  const chainColor = m => (m < chain.length ? chain[m] : 0);

  // ---- 以下结构与上一版相同：放列、爬升/回接 ----
  const rows = result.map(r => r.slice());
  const depths = rows.map(row => { const d = []; for (let i = 0; i < row.length; i++){ const p = row[i].parentIndex; d.push(p < 0 ? 0 : d[p] + 1); } return d; });
  const ensureRow = r => { while (rows.length <= r){ rows.push([]); depths.push([]); } };
  for (let h = 0; h < H; h++){
    ensureRow(h);
    rows[h].push({ position: colNode[h].position, parentIndex: colNode[h].parentIndex, grade: B.grade[h] });
    depths[h].push(depths[h][colNode[h].parentIndex] + 1);
  }
  ensureRow(H);
  rows[H].push({ position: last - H, parentIndex: -1, grade: 0 }); depths[H].push(0);

  const placeColumn = (c, spec) => {
    const nodes = [];
    for (let r = 0; r < spec.depth.length; r++){
      ensureRow(r);
      let pi = -1;
      for (let i = depths[r].length - 1; i >= 0; i--) if (depths[r][i] === spec.depth[r] - 1){ pi = i; break; }
      if (pi < 0) throw new Error('展开失败：行 ' + r + ' 缺父节点');
      rows[r].push({ position: c - r, parentIndex: pi, grade: spec.grade[r] });
      depths[r].push(spec.depth[r]); nodes[r] = rows[r].length - 1;
    }
    const hgt = spec.depth.length; ensureRow(hgt);
    rows[hgt].push({ position: c - hgt, parentIndex: -1, grade: 0 }); depths[hgt].push(0);
    return nodes;
  };
  const hitsA = (r, idx) => { let i = idx, g = 0; while (i >= 0 && g++ < 1e4){ const nd = rows[r][i]; if (nd.position + r === aCol) return true; i = nd.parentIndex; } return false; };
  const isExpRoot = (r, idx) => { const nd = rows[r][idx]; if (nd.parentIndex < 0) return false; const p = rows[r][nd.parentIndex]; return p.parentIndex < 0 && p.position + r >= last; };

  // 4) 副本：颜色 = 峰顶取链，其余取 B，填补 0
  const colors = (spec, m) => spec.depth.map((d, r) => r === 0 ? chainColor(m - 1) : (r < H ? B.grade[r] : 0));
  let spec = { depth: [...B.depth.map(d => d + 1), 1] };          // 第 1 个副本 = 链式复制 B
  let nodes = placeColumn(last + 1, { depth: spec.depth, grade: colors(spec, 1) });
  for (let m = 2; m <= n - 1; m++){
    const HS = spec.depth.length, climb = [];
    for (let r = 0; r < HS; r++){
      let c = hitsA(r, nodes[r]);
      if (!c && r > 0 && isExpRoot(r, nodes[r])) c = climb[r - 1];
      climb[r] = c;
    }
    const d = spec.depth.map((x, r) => x + (climb[r] ? 1 : 0));
    if (HS >= 2 && climb[HS - 1] && spec.depth[HS - 2] === spec.depth[HS - 1] + 1) d.push(1);
    spec = { depth: d };
    nodes = placeColumn(last + m, { depth: d, grade: colors(spec, m) });
  }
  while (rows.length && !rows[rows.length - 1].length) rows.pop();
  return rows;
}

var input="";
var inputn="3";
// Truncation is reachable by repeated [0]. Keep the actual nodes so that
// edge grades and parent indices survive.
// 取列 0..c 的前缀山，并重排 parentIndex
function prefixRows(rows,c){
  const out=[],remap=[];
  rows.forEach((row,h)=>{
    const nr=[],mp=[];
    row.forEach((nd,i)=>{
      if (nd.position+h<=c){ mp[i]=nr.length; nr.push({position:nd.position,parentIndex:nd.parentIndex,grade:nd.grade}); }
    });
    out[h]=nr; remap[h]=mp;
  });
  out.forEach((row,h)=>row.forEach(nd=>{ nd.parentIndex=nd.parentIndex<0?-1:remap[h][nd.parentIndex]; }));
  while (out.length && !out[out.length-1].length) out.pop();
  return out;
}
const lastIsZero=rows=>rows.length && rows[0].length && rows[0].at(-1).parentIndex<0;

// 计数序列：每列取前缀（L 列），反复 [1] 展开；结果不足 L 列则停止，超过 L 列则截取前 L 列。步数即该项，循环记为 ∞。
function countingSequence(rows){
  if (!rows.length || !rows[0].length) return '';
  const out=[];
  for (let c=0;c<rows[0].length;c++){
    const L=c+1;
    let m=prefixRows(rows,c), steps=0;
    const seen=new Set();
    while (steps<1000){
      m=expand(m,1); steps++;
      if (!m.length || !m[0].length || m[0].length<L) break;
      if (m[0].length>L) m=prefixRows(m,L-1);   // 截取前 L 列
      const key=formatColumns(m);
      if (seen.has(key)){ steps=Infinity; break; }
      seen.add(key);
    }
    out.push(steps===Infinity?'∞':String(steps));
  }
  return out.join(',');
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
  const edges=new Map();
  let labels='';
  rows.forEach((row,h)=>{
    for (const node of row){
      const cx=x(node,h), cy=y(h), parent=row[node.parentIndex];
      if (parent){
        const edge=`M${x(parent,h)} ${cy}L${cx} ${cy-dy}L${cx} ${cy}`;
        const grade=node.grade;
        edges.set(grade,(edges.get(grade) || '')+edge);
        if (grade>=3) labels+=`<text x="${cx-5}" y="${cy-dy+12}" text-anchor="end" font-size="11" fill="#555">★${grade}</text>`;
      }
    }
  });
  // Cap lightness for contrast; numeric labels distinguish higher grades.
  const paths=Array.from(edges.keys()).sort((a,b)=>a-b).map(grade=>{
    const shade=Math.min(224,256-256/2**grade);
    const color='#'+shade.toString(16).padStart(2,'0').repeat(3);
    const strokeWidth=1.6+Math.min(grade,4)*0.4;
    return `<path d="${edges.get(grade)}" stroke="${color}" stroke-width="${strokeWidth}" fill="none"/>`;
  }).join('');
  figure.insertAdjacentHTML('beforeend',`<svg width="${width}" height="${height}" role="img" aria-label="${label}">${paths}${labels}</svg>`);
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
      if (h===0 || depth>0) columns[node.position+h].push(depth+'*'.repeat(node.grade));
    }
  });
  return columns.map(col=>'('+col.join(',')+')').join('');
}
function parseColumns(line){
  // 每个数字后最多一个 *；只有正整数可以带星（0* / 1** 均拒绝）
  if (!/^\s*(?:\(\s*\d+\*?(?:\s*,\s*\d+\*?)*\s*\)\s*)+$/.test(line)) throw Error();
  const groups=line.match(/\([^)]+\)/g);
  const marks=groups.map(group=>group.slice(1,-1).split(',').map(token=>{
    if (token.includes('*')){
      if (!/^\s*[1-9]\d*\s*\*\s*$/.test(token)) throw Error();
      return 1;
    }
    return 0;
  }));
  const columns=groups.map(group=>group.slice(1,-1).split(',').map(token=>Number(token.replace('*',''))));
  const rows=[], parents=[], indices=[];
  columns.forEach((col,i)=>{
    const height=col[0]===0?0:col.length;
    if (!height && col.length!==1) throw Error();
    parents.push([]); indices.push([]);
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
      rows[h].push({position:i-h,parentIndex,grade:marks[i][h] ?? 0});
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