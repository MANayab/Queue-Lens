(function(root){'use strict';
const HR=36e5;
const FIELDS={id:['ticket id','id','ticket','ticket number','key','issue id','number','request id'],created:['created','created at','created time','created date','opened','open date','requested'],resp:['first response','first response time','first reply','first responded at','first response at','first reply time'],resolved:['resolved','resolved at','resolved time','solved','solved at','closed at','closed'],status:['status','state','ticket status'],priority:['priority','severity','ticket priority'],assignee:['assignee','agent','assigned to','owner','assignee name','assigned agent']};
const RES=new Set(['resolved','closed','solved','done','completed']);
const norm=h=>h.toLowerCase().replace(/[_\-]+/g,' ').trim();
function detect(t){const l=t.split(/\r?\n/,1)[0],c={',':0,';':0,'\t':0};for(const ch of l)if(ch in c)c[ch]++;return Object.keys(c).sort((a,b)=>c[b]-c[a])[0]}
function parse(t,d){t=t.replace(/^\uFEFF/,'');d=d||detect(t);const r=[];let row=[],f='',q=false;
for(let i=0;i<t.length;i++){const c=t[i];
if(q){if(c=='"'){if(t[i+1]=='"'){f+='"';i++}else q=false}else f+=c}
else if(c=='"')q=true;else if(c==d){row.push(f);f=''}
else if(c=='\n'||c=='\r'){if(c=='\r'&&t[i+1]=='\n')i++;row.push(f);f='';if(row.some(x=>x.trim()))r.push(row);row=[]}else f+=c}
row.push(f);if(row.some(x=>x.trim()))r.push(row);return r}
function mk(y,mo,d,h,mi,s){const x=new Date(y,mo-1,d,h,mi,s);return x.getFullYear()==y&&x.getMonth()==mo-1&&x.getDate()==d?x.getTime():NaN}
function pd(s,f){s=(s||'').trim();if(!s)return null;let m;
if(f=='iso'){m=s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?\s*(Z|[+-]\d{2}:?\d{2})?$/);if(!m)return NaN;
if(m[7]){const z=m[7]=='Z'?'Z':m[7].length==5?m[7].slice(0,3)+':'+m[7].slice(3):m[7];return Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]||'00'}:${m[5]||'00'}:${m[6]||'00'}${z}`)}
return mk(+m[1],+m[2],+m[3],+m[4]||0,+m[5]||0,+m[6]||0)}
m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})(?:[ T](\d{1,2}):(\d{2}))?$/);if(!m)return NaN;
const a=+m[1],b=+m[2];return mk(+m[3],f=='dmy'?b:a,f=='dmy'?a:b,+m[4]||0,+m[5]||0,0)}
const auto=h=>{const o={};for(const k in FIELDS){let i=h.findIndex(x=>FIELDS[k].includes(norm(x)));if(i<0)i=h.findIndex(x=>FIELDS[k].some(a=>a.length>4&&norm(x).includes(a)));o[k]=i}return o};
function buildTickets(rows,M,fmt){const seen=new Set();
return rows.slice(1).map((r,n)=>{const g=k=>M[k]>=0?(r[M[k]]||'').trim():'';
const t={id:g('id'),row:n+2,reasons:[],st:'valid',status:(g('status')||'unknown').toLowerCase(),priority:g('priority').toLowerCase(),assignee:g('assignee')||null};
for(const [k,key] of [['created','createdAt'],['resp','respAt'],['resolved','resAt']]){const v=pd(g(k),fmt);if(Number.isNaN(v)){t.reasons.push('Invalid '+key.replace('At','')+' timestamp');t.bad=1;t[key]=null}else t[key]=v}
t.done=RES.has(t.status);
if(!t.id){t.st='excluded';t.reasons.push('Missing ticket ID')}
else if(seen.has(t.id)){t.st='excluded';t.reasons.push('Duplicate ticket ID (first occurrence kept)')}
else{seen.add(t.id);if(t.createdAt==null&&!t.bad)t.reasons.push('Missing created timestamp');if(t.reasons.length)t.st='review'}
return t})}
function sl(t,end,tg,now){if(t.bad)return'Needs review';if(!t.createdAt||!tg)return'Not measurable';
if(end!=null){if(end<t.createdAt)return'Needs review';return(end-t.createdAt)/HR<=tg?'Met':'Breached'}
return(now-t.createdAt)/HR>tg?'Overdue':'On track'}
function enrich(t,SLA,now){const tr=SLA[t.priority];t.age=!t.done&&t.createdAt?(now-t.createdAt)/HR:null;
t.bucket=t.age==null?'':t.age<24?'Fresh':t.age<48?'Aging':t.age<72?'At risk':'Critical';
t.rs=t.respAt==null&&t.done&&!t.bad?'Not measurable':sl(t,t.respAt,tr&&tr[0],now);
t.zs=t.done&&t.resAt==null&&!t.bad?'Not measurable':sl(t,t.done?t.resAt:null,tr&&tr[1],now);return t}
const sx=v=>{v=String(v??'');if(/^(?:\s*[=+\-@]|[\t\r])/.test(v))v="'"+v;return/[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
const toCSV=rows=>rows.map(r=>r.map(sx).join(',')).join('\r\n');
function ticketsToCSV(tickets){const iso=x=>x?new Date(x).toISOString():'';
return toCSV([['ticket_id','status','priority','assignee','created_at','first_response_at','resolved_at','age_hours','age_bucket','response_sla_estimate','resolution_sla_estimate','validation','notes'],
...tickets.map(t=>[t.id,t.status,t.priority,t.assignee||'Unassigned',iso(t.createdAt),iso(t.respAt),iso(t.resAt),t.age==null?'':t.age.toFixed(1),t.bucket,t.rs,t.zs,t.st,t.reasons.join('; ')])])}
const QL={FIELDS,parse,pd,auto,buildTickets,sl,enrich,sx,toCSV,ticketsToCSV};
if(typeof module!=='undefined')module.exports=QL;else root.QL=QL})(this);
