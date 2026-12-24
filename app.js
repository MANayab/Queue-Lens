(()=>{
const $=s=>document.querySelector(s),HR=36e5,DAY=864e5;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const LBL={id:'Ticket ID *',created:'Created *',resp:'First response',resolved:'Resolved',status:'Status',priority:'Priority',assignee:'Assignee'};
const SLA={urgent:[1,4],high:[2,8],medium:[8,24],low:[24,72]};
let T=[],H=null,M={},now=Date.now();
let liveTimer=null,searchTimer=null;
const {FIELDS,parse,auto,buildTickets,enrich}=QL;
const enr=t=>enrich(t,SLA,now);
function load(rows,fmt){T=buildTickets(rows,M,fmt);now=Date.now();show()}
const fh=h=>h==null?'–':h<1?Math.round(h*60)+' min':h<48?h.toFixed(1)+' h':(h/24).toFixed(1)+' d';
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null,med=a=>{if(!a.length)return null;a=[...a].sort((x,y)=>x-y);const m=a.length>>1;return a.length%2?a[m]:(a[m-1]+a[m])/2};
const cls=s=>({Met:'g','On track':'b',Breached:'r',Overdue:'r'}[s]||'');
function fill(id,label,vals){const e=$(id),c=e.value;e.innerHTML=`<option value="">${label}</option>`+[...new Set(vals)].sort().map(v=>`<option>${esc(v)}</option>`).join('');e.value=c}
function show(){$('#map').hidden=true;$('#upload').hidden=true;$('#dash').hidden=false;const A=T.filter(t=>t.st!='excluded');
fill('#fs','All statuses',A.map(t=>t.status));fill('#fp','All priorities',A.map(t=>t.priority||'(none)'));fill('#fa','All assignees',A.map(t=>t.assignee||'Unassigned'));
$('#slaCfg').innerHTML='<table><caption class="sr-only">SLA targets by priority (hours)</caption><tr><th scope="col">Priority</th><th scope="col">Response</th><th scope="col">Resolution</th></tr>'+Object.keys(SLA).map(p=>`<tr><td>${p}</td>${[0,1].map(i=>`<td><input type="number" min="0.1" step="0.5" value="${SLA[p][i]}" data-p="${p}" data-i="${i}" aria-label="${p} ${i?'resolution':'response'} target in hours" style="width:80px"></td>`).join('')}</tr>`).join('')+'</table>';
render()}
function render(){const A=T.filter(t=>t.st!='excluded');A.forEach(enr);
const s=$('#fs').value,p=$('#fp').value,a=$('#fa').value,q=$('#q').value.toLowerCase().trim();
const F=A.filter(t=>(!s||t.status==s)&&(!p||(t.priority||'(none)')==p)&&(!a||(t.assignee||'Unassigned')==a)&&(!q||t.id.toLowerCase().includes(q)));
const open=F.filter(t=>!t.done),res=F.filter(t=>t.done),all=[...F.map(t=>t.rs),...F.map(t=>t.zs)];
const meas=all.filter(x=>['Met','Breached','Overdue'].includes(x)),met=meas.filter(x=>x=='Met').length;
const rt=F.filter(t=>t.respAt&&t.createdAt&&!t.bad&&t.respAt>=t.createdAt).map(t=>(t.respAt-t.createdAt)/HR),zt=F.filter(t=>t.done&&t.resAt&&t.createdAt&&!t.bad&&t.resAt>=t.createdAt).map(t=>(t.resAt-t.createdAt)/HR);
$('#ref').textContent=new Date(now).toLocaleString();
const K=[[F.length,'Total tickets'],[open.length,'Open backlog'],[res.length,'Resolved'],[meas.length?(met/meas.length*100).toFixed(1)+'%':'–','SLA compliance (est.)'],[meas.length-met,'SLA misses (response + resolution)'],[fh(avg(rt)),'Avg first response'],[fh(med(rt)),'Median first response'],[fh(avg(zt)),'Avg resolution'],[fh(med(zt)),'Median resolution'],[open.filter(t=>!t.assignee).length,'Unassigned open']];
$('#kpis').innerHTML=K.map(([v,l])=>`<div class="k"><b>${esc(v)}</b><span>${l}</span></div>`).join('');
const B=['Fresh','Aging','At risk','Critical'],bc=B.map(b=>open.filter(t=>t.bucket==b).length),mx=Math.max(1,...bc);
$('#age').innerHTML=B.map((b,i)=>`<div class="row"><span>${b}</span><i style="width:${bc[i]/mx*60}%"></i><b>${bc[i]}</b></div>`).join('')+'<p class="muted">Fresh 0–24h · Aging 24–48h · At risk 48–72h · Critical 72h+ (age since creation, unresolved only).</p>';
const SS=['Met','Breached','On track','Overdue','Not measurable','Needs review'];
$('#sla').innerHTML='<table><caption class="sr-only">SLA results by outcome</caption><tr><th scope="col">Measure</th>'+SS.map(x=>`<th scope="col">${x}</th>`).join('')+'</tr>'+[['First response','rs'],['Resolution','zs']].map(([n,k])=>`<tr><th scope="row">${n}</th>${SS.map(x=>`<td>${F.filter(t=>t[k]==x).length}</td>`).join('')}</tr>`).join('')+'</table>';
const W={};F.forEach(t=>{const n=t.assignee||'Unassigned';(W[n]=W[n]||[]).push(t)});
$('#work').innerHTML='<table><caption class="sr-only">Ticket workload by assignee</caption><tr><th scope="col">Assignee</th><th scope="col">Open</th><th scope="col">Resolved</th><th scope="col">Total</th><th scope="col">Oldest open</th></tr>'+Object.entries(W).sort((x,y)=>y[1].filter(t=>!t.done).length-x[1].filter(t=>!t.done).length).map(([n,l])=>`<tr><th scope="row">${esc(n)}</th><td>${l.filter(t=>!t.done).length}</td><td>${l.filter(t=>t.done).length}</td><td>${l.length}</td><td>${fh(Math.max(-1,...l.filter(t=>t.age!=null).map(t=>t.age))<0?null:Math.max(...l.filter(t=>t.age!=null).map(t=>t.age)))}</td></tr>`).join('')+'</table>';
const bad=T.filter(t=>t.st!='valid');
$('#qual').innerHTML=`<p>${T.filter(t=>t.st=='valid').length} valid · ${T.filter(t=>t.st=='review').length} need review · ${T.filter(t=>t.st=='excluded').length} excluded (of ${T.length} rows).</p>`+(bad.length?'<div class="scroll"><table><caption class="sr-only">Data-quality issues</caption><tr><th scope="col">Row</th><th scope="col">Ticket</th><th scope="col">State</th><th scope="col">Reason</th></tr>'+bad.slice(0,50).map(t=>`<tr><td>${t.row}</td><td>${esc(t.id)}</td><td>${t.st}</td><td>${esc(t.reasons.join('; '))}</td></tr>`).join('')+'</table></div>'+(bad.length>50?'<p class="muted">Showing first 50.</p>':''):'<p class="muted">No data-quality issues found.</p>');
const sorted=[...F].sort((x,y)=>(y.age??-1)-(x.age??-1));$('#cnt').textContent=`(${F.length}${F.length>200?', showing 200':''})`;
$('#tbl').innerHTML='<table><caption class="sr-only">Filtered tickets</caption><tr><th scope="col">Ticket ID</th><th scope="col">Status</th><th scope="col">Priority</th><th scope="col">Assignee</th><th scope="col">Age</th><th scope="col">Response</th><th scope="col">Resolution</th></tr>'+sorted.slice(0,200).map(t=>`<tr><th scope="row">${esc(t.id)}</th><td>${esc(t.status)}</td><td>${esc(t.priority||'–')}</td><td>${esc(t.assignee||'Unassigned')}</td><td>${t.age==null?'–':fh(t.age)+' · '+t.bucket}</td><td><span class="c ${cls(t.rs)}">${t.rs}</span></td><td><span class="c ${cls(t.zs)}">${t.zs}</span></td></tr>`).join('')+'</table>'+(F.length?'':'<p class="empty">No tickets match the current filters</p>');
return F}
function exportCsv(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([QL.ticketsToCSV(render())],{type:'text/csv'}));a.download='queuelens-tickets.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e3)}
function sample(){let s=7;const r=()=>(s=(s*1103515245+12345)%2147483648)/2147483648,P=['urgent','high','medium','low'],A=['Asha','Ben','Chen','Dara',''],S=['open','pending','resolved','closed','open'],iso=t=>new Date(t).toISOString(),n=Date.now();
const rows=[['Ticket ID','Created','First Response','Resolved','Status','Priority','Assignee']];
for(let i=1;i<=40;i++){const c=n-(0.2+r()*5)*DAY,st=S[i%5],fr=r()<.85?c+r()*10*HR:null,dn=st=='resolved'||st=='closed',rs=dn?(fr||c)+r()*30*HR:null;
rows.push(['T-'+(1000+i),iso(c),fr&&fr<n?iso(fr):'',rs&&rs<n?iso(rs):'',st,P[i%4],A[Math.floor(r()*5)]])}
rows.push(['T-1001',iso(n-HR),'','','open','low','Ben'],['T-1099','not-a-date','','','open','high','Asha']);return rows}
function begin(rows,fmt){if(rows.length<2)return err('No data rows found in this file.');if(rows.length>50001)return err('File has more than 50,000 rows. Please filter or split it first.');H=rows;M=auto(rows[0]);
if(fmt){$('#dfmt').value=fmt;load(rows,fmt);return}
$('#mapGrid').innerHTML=Object.keys(FIELDS).map(k=>`<label>${LBL[k]}<select data-k="${k}"><option value="-1">— not mapped —</option>${rows[0].map((h,i)=>`<option value="${i}"${M[k]==i?' selected':''}>${esc(h)}</option>`).join('')}</select></label>`).join('');
$('#map').hidden=false;$('#map').scrollIntoView({behavior:'smooth'})}
const err=m=>{$('#msg').textContent=m;$('#msg').className='warn'};
const announce=n=>{const el=$('#live');clearTimeout(liveTimer);el.textContent='';liveTimer=setTimeout(()=>{el.textContent=n===0?'No tickets match the current filters':n+(n===1?' ticket shown':' tickets shown')},60)};
$('#file').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;
if(!/\.csv$/i.test(f.name)&&f.type!='text/csv')return err('Please choose a .csv file.');
if(f.size>10*1048576)return err('File is larger than 10 MB.');
const fr=new FileReader();fr.onload=()=>{try{begin(parse(fr.result))}catch(x){err('Could not read this CSV.')}};fr.onerror=()=>err('Could not read this file.');fr.readAsText(f)});
$('#sampleBtn').onclick=()=>begin(sample(),'iso');
$('#go').onclick=()=>{document.querySelectorAll('#mapGrid select').forEach(s=>M[s.dataset.k]=+s.value);
if(M.id<0||M.created<0)return alert('Please map Ticket ID and Created.');load(H,$('#dfmt').value)};
['#fs','#fp','#fa'].forEach(i=>$(i).onchange=()=>{clearTimeout(searchTimer);announce(render().length)});
$('#q').oninput=()=>{const n=render().length;clearTimeout(searchTimer);searchTimer=setTimeout(()=>announce(n),300)};
$('#slaCfg').addEventListener('input',e=>{const x=e.target,v=parseFloat(x.value);if(x.dataset.p&&v>0){SLA[x.dataset.p][+x.dataset.i]=v;render()}});
$('#exp').onclick=exportCsv;$('#prt').onclick=()=>window.print();
$('#clr').onclick=()=>{clearTimeout(liveTimer);clearTimeout(searchTimer);$('#live').textContent='';$('#cnt').textContent='';$('#ref').textContent='';T=[];H=null;M={};$('#file').value='';['#kpis','#age','#slaCfg','#sla','#work','#qual','#tbl','#fs','#fp','#fa','#mapGrid'].forEach(i=>$(i).innerHTML='');$('#map').hidden=true;$('#q').value='';$('#dash').hidden=true;$('#upload').hidden=false;$('#msg').textContent='Data cleared. Processed locally in your browser.';$('#msg').className='muted'};
$('#pick').onclick=()=>$('#file').click();
})();
