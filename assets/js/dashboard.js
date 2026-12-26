const state={meta:null,payload:{},data:null,page:1,pageSize:15,search:"",draft:{},sortKey:"ref_year",sortDir:"desc"};
const labels={ref_institution:"Institution",ref_journal:"Journal",cell_architecture:"Architecture",cell_architecture_top:"Top architecture",cell_architecture_bot:"Bottom architecture",perovskite_composition:"Perovskite composition",htl_material:"HTL material",etl_material:"ETL material",ref_year:"Publication year",perovskite_bandgap:"Perovskite bandgap (eV)",jv_default_pce:"PCE (%)",jv_default_ff:"FF",jv_default_jsc:"Jsc (mA/cm²)",jv_default_voc:"Voc (V)"};
const catGroups={Publication:["ref_institution","ref_journal"],"Device Architecture":["cell_architecture","cell_architecture_top","cell_architecture_bot","perovskite_composition","htl_material","etl_material"],Bandgap:["perovskite_bandgap"],"Solar Cell Performance":["jv_default_pce","jv_default_ff","jv_default_jsc","jv_default_voc"],"Publication Year":["ref_year"]};
const plotLayout={paper_bgcolor:"transparent",plot_bgcolor:"transparent",font:{family:"Inter, sans-serif",size:11,color:"#526b72"},margin:{l:58,r:28,t:10,b:50},hoverlabel:{bgcolor:"#18323b",font:{color:"#fff"}},xaxis:{gridcolor:"#edf3f4",zerolinecolor:"#edf3f4"},yaxis:{gridcolor:"#edf3f4",zerolinecolor:"#edf3f4"}};
async function get(url,opts){const r=await apiFetch(url,opts);if(!r.ok)throw Error(await r.text());return r.json()}
function showLoading(on){document.getElementById("loading").classList.toggle("show",on)}
function toast(msg){const t=document.getElementById("toast");t.textContent=msg;t.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove("show"),3000)}
function fmt(v){return Number(v).toLocaleString(undefined,{useGrouping:false,maximumFractionDigits:4})}
function fmtFilter(v,col){return col==="ref_year"?String(Math.round(Number(v))):fmt(v)}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]))}
function defaultStep(col){if(col==="ref_year")return 1;if(col==="jv_default_ff")return 0.0001; if(col==="perovskite_bandgap")return 0.01;return 0.001}
function defaultRange(col,m){return {min:m.min,max:m.max}}
function buildFilters(){
 const box=document.getElementById("filters");box.innerHTML="";
 Object.entries(catGroups).forEach(([group,cols])=>{
  const sec=document.createElement("div");sec.className="filter-group";sec.innerHTML=`<div class="filter-group-title"><h4>${group}</h4></div>`;
  cols.forEach(col=>{
   const wrap=document.createElement("div");wrap.className="filter-field";wrap.innerHTML=`<label class="filter-label">${labels[col]}</label>`;
   if(state.meta.categorical[col]){
    const values=state.meta.categorical[col];
    wrap.innerHTML+=`<div class="multi-select" data-col="${col}"><button type="button" class="multi-trigger"><span class="selected-label">All values</span><span class="chevron">⌄</span></button><div class="multi-menu"><input class="multi-search" placeholder="Search ${labels[col].toLowerCase()}…"><div class="option-list"></div></div></div>`;
    const root=wrap.querySelector(".multi-select"), list=root.querySelector(".option-list"), search=root.querySelector(".multi-search");
    const renderOptions=(q="")=>{const checked=new Set((state.draft[col]||[]).map(String));list.innerHTML="";const filtered=values.filter(v=>v.toLowerCase().includes(q.toLowerCase()));if(!filtered.length){list.innerHTML='<div class="no-options">No matching values</div>';return}filtered.forEach(v=>{const lab=document.createElement("label");lab.className="option";lab.innerHTML=`<input type="checkbox" value="${escapeHtml(v)}" ${checked.has(String(v))?"checked":""}><span>${escapeHtml(v)}</span>`;lab.querySelector("input").onchange=()=>updateCat(root,col);list.appendChild(lab)})};
    renderOptions();search.oninput=()=>renderOptions(search.value);root.querySelector(".multi-trigger").onclick=()=>{document.querySelectorAll(".multi-select.open").forEach(x=>x!==root&&x.classList.remove("open"));root.classList.toggle("open")};
    updateCatLabel(root,col);
   }else{
    const m=state.meta.numeric[col];
    if(m&&m.min!==null){const step=defaultStep(col);const current=state.draft[col]||defaultRange(col,m);wrap.innerHTML+=`<div class="range-row"><input type="number" step="${step}" min="${m.min}" max="${m.max}" value="${fmtFilter(current.min,col)}" data-col="${col}" data-side="min" aria-label="Minimum ${labels[col]}"><input type="number" step="${step}" min="${m.min}" max="${m.max}" value="${fmtFilter(current.max,col)}" data-col="${col}" data-side="max" aria-label="Maximum ${labels[col]}"></div><div class="range-hint"><span>${fmtFilter(m.min,col)}</span><span>${fmtFilter(m.max,col)}</span></div>`;
     wrap.querySelectorAll("input").forEach(i=>i.oninput=()=>{state.draft[col]=state.draft[col]||defaultRange(col,m);state.draft[col][i.dataset.side]=i.value===""?null:i.value;updateActiveFilters()});
    }
   }
   sec.appendChild(wrap);
  });box.appendChild(sec);
 });
 const actions=document.createElement("div");actions.className="filter-actions";actions.innerHTML=`<button id="applyFilters" class="primary">Apply filters</button><button id="clearFilters" class="secondary">Reset all</button>`;box.appendChild(actions);document.getElementById("applyFilters").onclick=applyFilters;document.getElementById("clearFilters").onclick=reset;
 updateActiveFilters();
}
function updateCatLabel(root,col){const vals=state.draft[col]||[];root.querySelector(".selected-label").textContent=vals.length?`${vals.length} selected`:`All ${labels[col].toLowerCase()}`}
function updateCat(root,col){const vals=[...root.querySelectorAll("input[type=checkbox]:checked")].map(x=>x.value);if(vals.length)state.draft[col]=vals;else delete state.draft[col];updateCatLabel(root,col);updateActiveFilters()}
function updateActiveFilters(){const bar=document.getElementById("activeFilters");bar.innerHTML="";const chips=[];Object.entries(state.draft).forEach(([col,v])=>{if(Array.isArray(v)&&v.length)chips.push(`${labels[col]}: ${v.length}`);else if(v&&typeof v==="object"&&(v.min!==null||v.max!==null))chips.push(`${labels[col]}: ${v.min??"min"}–${v.max??"max"}`)});chips.forEach(x=>{const c=document.createElement("span");c.className="filter-chip";c.textContent=x;bar.appendChild(c)});bar.classList.toggle("show",chips.length>0)}
function validateDraft(){for(const [col,spec] of Object.entries(state.draft)){if(spec&&typeof spec==="object"&&!Array.isArray(spec)&&spec.min!==null&&spec.max!==null&&spec.min!==""&&spec.max!==""&&Number(spec.min)>Number(spec.max)){toast(`Invalid range for ${labels[col]}. Minimum must be ≤ maximum.`);return false}}return true}
function applyFilters(){if(!validateDraft())return;state.payload=JSON.parse(JSON.stringify(state.draft));state.page=1;document.getElementById("sidebar").classList.remove("open");refresh()}
function reset(){state.payload={};state.draft={};buildFilters();state.page=1;refresh()}
function plot(id,data,layout={}){Plotly.react(id,data,{...plotLayout,...layout},{responsive:true,displaylogo:false,modeBarButtonsToRemove:["lasso2d","select2d"]})}
function emptyChart(id,message="No data for the current filters."){const el=document.getElementById(id);Plotly.purge(el);el.innerHTML=`<div class="chart-empty">${message}</div>`}
function renderCharts(c){
 const y=c.year||[];
 if(y.length)plot("yearChart",[
   {x:y.map(d=>d.ref_year),y:y.map(d=>d.publications),name:"Publications",type:"bar",hovertemplate:"%{x}: %{y} publications<extra></extra>"},
   {x:y.map(d=>d.ref_year),y:y.map(d=>d.devices),name:"Records / devices",type:"scatter",mode:"lines+markers",yaxis:"y2",hovertemplate:"%{x}: %{y} records<extra></extra>"}
 ],{yaxis:{title:"Publications",rangemode:"tozero",range:[0,80],
    dtick:20},yaxis2:{title:"Records / devices",overlaying:"y",side:"right",rangemode:"tozero"},legend:{orientation:"h",y:1.08},margin:{l:58,r:65,t:12,b:48}});
 else emptyChart("yearChart");

 const bub=(items,x,y,id)=>{
   if(!items.length)return emptyChart(id);
   const totals=new Map();
   items.forEach(d=>totals.set(d[y],(totals.get(d[y])||0)+Number(d.count||0)));
   const ranked=[...totals.entries()].sort((a,b)=>b[1]-a[1]);
   const limit=y==="ref_institution"?20:18;
   const allowed=new Set(ranked.slice(0,limit).map(d=>d[0]));
   const shown=items.filter(d=>allowed.has(d[y]));
   const titleNote=`Top ${Math.min(limit,ranked.length)} by publication count`;
   plot(id,[{
     x:shown.map(d=>d[x]),
     y:shown.map(d=>d[y]),
     customdata:shown.map(d=>[d.count,d[x],d[y]]),
     mode:"markers",
     type:"scatter",
     marker:{size:shown.map(d=>Math.max(9,Math.min(42,8+Math.sqrt(d.count)*9))),opacity:.76,line:{width:1,color:"white"}},
     hovertemplate:"Year: %{customdata[1]}<br>"+labels[y]+": %{customdata[2]}<br>Publications: %{customdata[0]}<extra></extra>"
   }],{
     xaxis:{title:"Publication year",dtick:2,automargin:true,tickangle:0,tickfont:{size:10}},
     yaxis:{title:"",automargin:true,tickfont:{size:10},categoryorder:"array",categoryarray:ranked.slice(0,limit).map(d=>d[0]).reverse()},
     margin:y==="ref_institution"?{l:300,r:25,t:12,b:48}:{l:235,r:25,t:12,b:48},
     annotations:[{x:1,y:1.04,xref:"paper",yref:"paper",text:titleNote,showarrow:false,xanchor:"right",font:{size:9,color:"#7f969d"}}]
   });
 };
 bub(c.journal||[],"ref_year","ref_journal","journalChart");
 bub(c.institution||[],"ref_year","ref_institution","institutionChart");

 const pce=c.pce||[],years=[...new Set(pce.map(d=>d.ref_year))].sort((a,b)=>a-b);
 if(years.length)plot("pceChart",years.map(y=>{
   const a=pce.filter(d=>d.ref_year===y);
   return {
    x:a.map(()=>String(y)),
    y:a.map(d=>d.jv_default_pce),
    name:String(y),
    type:"box",
    boxpoints:"all",
    jitter:.28,
    pointpos:0,
    customdata:a.map(d=>[d.paper_id]),
    hovertemplate:"PCE: %{y:.2f}%<br>Record ID: %{customdata[0]}<extra></extra>"}
 }),{yaxis:{title:"PCE (%)",rangemode:"tozero"},showlegend:false,xaxis:{title:"Publication year",dtick:2,automargin:true,tickangle:0,tickfont:{size:10}}});
 else emptyChart("pceChart");

 [["ffChart","jv_default_ff","Fill Factor (FF)"],["vocChart","jv_default_voc","Open-Circuit Voltage (Voc)"],["jscChart","jv_default_jsc","Short-Circuit Current Density (Jsc)"]].forEach(([id,col,title])=>{
   const raw=c.performance?.[col]||[];
   if(!raw.length)return emptyChart(id);
   let a=raw;
   let annotation=null;
   if(col==="jv_default_voc"){
     const normal=raw.filter(d=>Number(d[col])<=5);
     const excluded=raw.length-normal.length;
     if(excluded){
       a=normal;
       annotation={x:1,y:1.04,xref:"paper",yref:"paper",text:`${excluded} raw value${excluded>1?"s":""} > 5 V omitted from scale`,showarrow:false,xanchor:"right",font:{size:9,color:"#9a6a36"}};
     }
   }
   if(!a.length)return emptyChart(id,"No values in a readable range for this metric.");
   const layout={xaxis:{title:"Publication year",dtick:2,automargin:true,tickangle:0,tickfont:{size:10}},yaxis:{title:col==="jv_default_ff"?"FF":col==="jv_default_voc"?"Voc (V)":"Jsc (mA/cm²)",automargin:true},margin:{l:65,r:25,t:12,b:48}};
   if(annotation)layout.annotations=[annotation];
   plot(id,[{x:a.map(d=>d.ref_year),y:a.map(d=>d[col]),text:a.map(d=>d.ref_name||"Publication"),customdata:a.map(d=>[d.paper_id,d.ref_name]),mode:"markers",type:"scatter",marker:{size:8,opacity:.72,line:{width:.5,color:"white"}},hovertemplate:`${title}: %{y}<br><br>Record ID: %{customdata[0]}<extra></extra>`}],layout);
 });

 const a=c.architecture||[];
 if(!a.length)return emptyChart("sunburstChart");
 const rootId="__root",map=new Map();
 a.forEach(d=>{
   const l1=d.cell_architecture||"Unknown",l2=d.cell_architecture_top||"Unknown",l3=d.cell_architecture_bot||"Unknown";
   const id1=`A|${l1}`,id2=`${id1}|${l2}`,id3=`${id2}|${l3}`;
   if(!map.has(id1))map.set(id1,{id:id1,label:l1,parent:rootId,value:0,pces:[]});
   if(!map.has(id2))map.set(id2,{id:id2,label:l2,parent:id1,value:0,pces:[]});
   if(!map.has(id3))map.set(id3,{id:id3,label:l3,parent:id2,value:0,pces:[]});
   [id1,id2,id3].forEach(id=>{map.get(id).value++;map.get(id).pces.push(Number(d.jv_default_pce))});
 });
 const nodes=[...map.values()];
 plot("sunburstChart",[{type:"sunburst",ids:[rootId,...nodes.map(n=>n.id)],labels:["All architectures",...nodes.map(n=>n.label)],parents:["",...nodes.map(n=>n.parent)],values:[a.length,...nodes.map(n=>n.value)],branchvalues:"total",marker:{colors:[null,...nodes.map(n=>n.pces.reduce((x,y)=>x+y,0)/n.pces.length)],colorscale:[
    [0.00, "#70BEF2"],
    [0.20, "#6EC6E8"],
    [0.45, "#DDF5F2"],
    [0.50, "#FFFFFF"],
    [0.70, "#76D7C4"],
    [0.85, "#17A589"],
    [1.00, "#006D6F"]
],showscale:true,colorbar:{title:"Mean PCE (%)"},line:{ color: "#FFFFFF",width:1}},customdata:[null,...nodes.map(n=>{const p=n.pces;return[n.value,Math.min(...p),p.reduce((x,y)=>x+y,0)/p.length,Math.max(...p)]})],hovertemplate:"%{label}<br>Records: %{customdata[0]}<br>PCE min: %{customdata[1]:.2f}%<br>PCE mean: %{customdata[2]:.2f}%<br>PCE max: %{customdata[3]:.2f}%<extra></extra>"}],{margin:{l:5,r:5,t:5,b:5}})
}
const cols=["paper_id","ref_name","ref_year","ref_institution","ref_journal","cell_architecture","cell_architecture_top","cell_architecture_bot","perovskite_composition","htl_material","etl_material","perovskite_bandgap","jv_default_pce","jv_default_ff","jv_default_jsc","jv_default_voc"];
function renderTable(rows){const q=state.search.toLowerCase();const filtered=rows.filter(r=>Object.values(r).some(v=>String(v??"").toLowerCase().includes(q)));const pages=Math.max(1,Math.ceil(filtered.length/state.pageSize));state.page=Math.min(state.page,pages);const start=(state.page-1)*state.pageSize;document.getElementById("thead").innerHTML=`<tr>${cols.map(c=>`<th>${labels[c]||c}</th>`).join("")}</tr>`;document.getElementById("tbody").innerHTML=filtered.slice(start,start+state.pageSize).map(r=>`<tr>${cols.map(c=>`<td>${escapeHtml(r[c]??"—")}</td>`).join("")}</tr>`).join("");document.getElementById("tableEmpty").classList.toggle("show",filtered.length===0);document.getElementById("showing").textContent=`Showing ${filtered.length?start+1:0}–${Math.min(start+state.pageSize,filtered.length)} of ${filtered.length} filtered records`;document.getElementById("pageInfo").textContent=`Page ${state.page} of ${pages}`;document.getElementById("prev").disabled=state.page<=1;document.getElementById("next").disabled=state.page>=pages}
async function refresh(){showLoading(true);try{const d=await get("/api/data",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(state.payload)});state.data=d;document.getElementById("pubCount").textContent=d.publications;document.getElementById("recordCount").textContent=d.total_records;const active=Object.keys(state.payload).length;document.getElementById("filterStatus").textContent=active?`${active} active filter${active>1?"s":""}`:"All database records";document.getElementById("lastUpdated").textContent=`• ${new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}`;renderCharts(d.charts);renderTable(d.records)}catch(e){console.error(e);toast("Could not load the database. Check the Flask terminal for the API error.")}finally{showLoading(false)}}
async function exportData(format){try{const r=await apiFetch("/api/export",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...state.payload,format})});if(!r.ok)throw Error(await r.text());const blob=await r.blob(),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=format==="xlsx"?"filtered_silicon_perovskite_database.xlsx":"filtered_silicon_perovskite_database.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)}catch(e){toast("Export failed. Check the Flask terminal for details.")}}
(async()=>{try{state.meta=await get("/api/meta");buildFilters();await refresh()}catch(e){console.error(e);toast("Could not initialize the dashboard.")}})();
document.addEventListener("click",e=>{if(!e.target.closest(".multi-select"))document.querySelectorAll(".multi-select.open").forEach(x=>x.classList.remove("open"))});
document.getElementById("tableSearch").addEventListener("input",e=>{state.search=e.target.value;state.page=1;renderTable(state.data.records)});document.getElementById("prev").onclick=()=>{state.page--;renderTable(state.data.records)};document.getElementById("next").onclick=()=>{state.page++;renderTable(state.data.records)};if(document.getElementById("csv"))document.getElementById("csv").onclick=()=>exportData("csv");if(document.getElementById("xlsx"))document.getElementById("xlsx").onclick=()=>exportData("xlsx");document.getElementById("logout").onclick=logoutAndGoHome;document.getElementById("aboutHome").onclick=e=>{e.preventDefault();location.href="./index.html"};document.getElementById("toolbarApply").onclick=applyFilters;document.getElementById("scrollTable").onclick=()=>document.getElementById("dataTable").scrollIntoView({behavior:"smooth"});document.getElementById("clear").onclick=reset;document.getElementById("mobileFilter").onclick=()=>document.getElementById("sidebar").classList.toggle("open");
