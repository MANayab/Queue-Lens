const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const QL=require('../engine.js');
const ROOT=path.join(__dirname,'..');
const HDR='Ticket ID,Created,First Response,Resolved,Status,Priority,Assignee';
const CSV=[HDR,
'QLX-1,2026-01-01 09:00,2026-01-01 09:30,,open,urgent,Zephyra',
'QLX-2,2026-01-01 09:00,2026-01-01 12:00,,pending,high,Bartholomew',
'QLX-3,2026-01-02 09:00,,,open,low,',
'QLX-4,2026-01-02 09:00,2026-01-02 10:00,2026-01-03 09:00,resolved,medium,Zephyra',
'QLX-5,2026-01-03 09:00,2026-01-03 09:20,2026-01-03 15:00,closed,urgent,Bartholomew',
'QLX-6,2026-01-03 09:00,,,open,high,Zephyra',
'QLX-7,2026-01-04 09:00,2026-01-04 11:00,2026-01-05 09:00,resolved,low,Quillon',
'QLX-8,2026-01-04 09:00,,,pending,medium,Quillon',
'QLX-1,2026-01-05 09:00,,,open,low,Bartholomew',
'QLX-10,not-a-date,,,open,high,Zephyra'].join('\n');
const HOSTILE=[HDR,
'=1+1,2026-01-01 09:00,,,open,low,"=HYPERLINK(""http://x"",""y"")"',
'<img src=x onerror=window.__pwned=1>,2026-01-01 09:00,,,open,low,',
'QLX-H3,2026-01-01 09:00,,,open,low,'].join('\n');
const IDS=['QLX-1','QLX-2','QLX-3','QLX-4','QLX-5','QLX-6','QLX-7','QLX-8','QLX-10'];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(fn,ms=4000){const t=Date.now();while(Date.now()-t<ms){if(fn())return;await sleep(10)}throw new Error('timeout waiting for condition')}
async function openPage(){
const requests=[],blobs=[],alerts=[];
const dom=await JSDOM.fromFile(path.join(ROOT,'index.html'),{runScripts:'outside-only',pretendToBeVisual:true});
const w=dom.window,d=w.document;
w.fetch=u=>{requests.push('fetch:'+u);return Promise.reject(new Error('blocked'))};
w.navigator.sendBeacon=u=>{requests.push('beacon:'+u);return false};
const xo=w.XMLHttpRequest.prototype.open;w.XMLHttpRequest.prototype.open=function(m,u){requests.push('xhr:'+u);return xo.apply(this,arguments)};
w.HTMLAnchorElement.prototype.click=function(){};
w.URL.createObjectURL=b=>{blobs.push(b);return'blob:test'};w.URL.revokeObjectURL=()=>{};
w.Element.prototype.scrollIntoView=()=>{};w.alert=m=>alerts.push(m);w.print=()=>{};
w.eval(fs.readFileSync(path.join(ROOT,'engine.js'),'utf8'));
w.eval(fs.readFileSync(path.join(ROOT,'app.js'),'utf8'));
const $=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)];
const P={w,d,$,$$,requests,blobs,alerts,
kpi:l=>{const k=$$('#kpis .k').find(x=>x.querySelector('span').textContent===l);return k&&k.querySelector('b').textContent},
ids:()=>$$('#tbl tr').slice(1).map(tr=>tr.cells[0].textContent).sort(),
async upload(csv){const f=new w.File([csv],'tickets.csv',{type:'text/csv'}),i=$('#file');Object.defineProperty(i,'files',{value:[f],configurable:true});i.dispatchEvent(new w.Event('change',{bubbles:true}));await waitFor(()=>!$('#map').hidden);$('#go').click();await waitFor(()=>!$('#dash').hidden)},
pick(sel,v){const e=$(sel);assert.ok([...e.options].some(o=>o.value===v),'option missing: '+v);e.value=v;e.dispatchEvent(new w.Event('change',{bubbles:true}))},
search(v){const e=$('#q');e.value=v;e.dispatchEvent(new w.Event('input',{bubbles:true}))},
reset(){for(const s of['#fs','#fp','#fa'])$(s).value='';$('#q').value='';$('#fs').dispatchEvent(new w.Event('change'))},
async exported(){$('#exp').click();assert.ok(blobs.length>0,'no export blob captured');const b=blobs[blobs.length-1];const t=await new Promise((res,rej)=>{const fr=new w.FileReader();fr.onload=()=>res(fr.result);fr.onerror=rej;fr.readAsText(b)});return QL.parse(t)},
noExternal(){assert.deepEqual(requests,[],'network API used by the app')},
close(){w.close()}};
return P}
async function withPage(fn){const p=await openPage();try{await fn(p)}finally{p.close()}}

test('upload via real change handler: dashboard and data-quality counts',()=>withPage(async p=>{
await p.upload(CSV);
assert.equal(p.$('#cnt').textContent.trim(),'(9)');assert.equal(p.kpi('Total tickets'),'9');assert.equal(p.kpi('Open backlog'),'6');assert.equal(p.kpi('Resolved'),'3');assert.equal(p.kpi('Unassigned open'),'1');
assert.deepEqual(p.ids(),[...IDS].sort());
assert.match(p.$('#qual').textContent,/8 valid \u00b7 1 need review \u00b7 1 excluded \(of 10 rows\)/);
assert.match(p.$('#qual').textContent,/Duplicate ticket ID/);assert.match(p.$('#qual').textContent,/Invalid created timestamp/);
assert.equal(p.$('#upload').hidden,true);p.noExternal()}));

test('filters update KPIs and ticket table to hand-computed results',()=>withPage(async p=>{
await p.upload(CSV);
p.pick('#fs','open');assert.deepEqual(p.ids(),['QLX-1','QLX-10','QLX-3','QLX-6']);assert.equal(p.kpi('Total tickets'),'4');assert.equal(p.kpi('Open backlog'),'4');assert.equal(p.kpi('Resolved'),'0');
p.reset();p.pick('#fp','high');assert.deepEqual(p.ids(),['QLX-10','QLX-2','QLX-6']);assert.equal(p.kpi('Total tickets'),'3');
p.reset();p.pick('#fa','Zephyra');assert.deepEqual(p.ids(),['QLX-1','QLX-10','QLX-4','QLX-6']);assert.equal(p.kpi('Open backlog'),'3');assert.equal(p.kpi('Resolved'),'1');
p.reset();p.pick('#fa','Unassigned');assert.deepEqual(p.ids(),['QLX-3']);assert.equal(p.kpi('Unassigned open'),'1');
p.reset();p.pick('#fs','open');p.pick('#fa','Zephyra');assert.deepEqual(p.ids(),['QLX-1','QLX-10','QLX-6']);
p.reset();p.search('qlx-1');assert.deepEqual(p.ids(),['QLX-1','QLX-10']);assert.equal(p.$('#cnt').textContent.trim(),'(2)');
p.reset();assert.equal(p.kpi('Total tickets'),'9');p.noExternal()}));

test('export button (real exportCsv path) writes only the filtered tickets',()=>withPage(async p=>{
await p.upload(CSV);p.pick('#fa','Zephyra');
const rows=await p.exported();
assert.equal(rows[0].length,13);assert.deepEqual(rows[0].slice(0,4),['ticket_id','status','priority','assignee']);
assert.equal(rows.length,5);assert.deepEqual(rows.slice(1).map(r=>r[0]).sort(),['QLX-1','QLX-10','QLX-4','QLX-6']);
assert.ok(rows.slice(1).every(r=>r[3]==='Zephyra'));p.noExternal()}));

test('hostile values: neutralized in export and not rendered as HTML',()=>withPage(async p=>{
await p.upload(HOSTILE);
assert.equal(p.$$('#tbl img').length,0);assert.equal(p.w.__pwned,undefined);assert.ok(p.$('#tbl').textContent.includes('<img src=x'));
const rows=await p.exported(),cells=rows.slice(1).flat();
assert.ok(cells.includes("'=1+1"));assert.ok(cells.includes("'=HYPERLINK(\"http://x\",\"y\")"));assert.ok(cells.includes('Unassigned'));
for(const c of cells)assert.equal(/^\s*[=+\-@]/.test(c),false,JSON.stringify(c));p.noExternal()}));

test('clear data removes ticket text from the DOM and restores the upload screen',()=>withPage(async p=>{
await p.upload(CSV);
let html=p.d.body.innerHTML;for(const s of['QLX-4','Zephyra','Bartholomew','Quillon'])assert.ok(html.includes(s),'precondition: '+s);
p.$('#clr').click();
html=p.d.body.innerHTML;for(const s of[...IDS,'Zephyra','Bartholomew','Quillon'])assert.equal(html.includes(s),false,'leftover in DOM: '+s);
assert.equal(p.$('#dash').hidden,true);assert.equal(p.$('#map').hidden,true);assert.equal(p.$('#upload').hidden,false);
for(const s of['#kpis','#tbl','#work','#qual','#sla','#age','#fs','#fp','#fa','#mapGrid'])assert.equal(p.$(s).innerHTML,'',s+' not emptied');
assert.equal(p.$('#q').value,'');p.noExternal()}));

test('index.html loads only local scripts/styles (engine.js before app.js); no network calls across the lifecycle',()=>withPage(async p=>{
const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
const scripts=[...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map(m=>m[1]),styles=[...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map(m=>m[1]);
assert.deepEqual(scripts,['engine.js','app.js']);assert.deepEqual(styles,['style.css']);
for(const u of[...scripts,...styles])assert.equal(/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(u),false,'remote resource: '+u);
await p.upload(CSV);p.pick('#fs','open');await p.exported();p.$('#clr').click();p.noExternal()}));

test('tables have captions, scoped column headers and row headers',()=>withPage(async p=>{
await p.upload(CSV);
for(const id of['#sla','#work','#qual','#tbl','#slaCfg']){const tb=p.$(id+' table');assert.ok(tb,id+' table');assert.ok(tb.querySelector('caption'),id+' caption');
for(const th of tb.querySelectorAll('thead th, tr:first-child th'))assert.equal(th.getAttribute('scope'),'col',id+' column header scope')}
for(const id of['#sla','#work','#tbl'])for(const tr of[...p.$(id+' table').rows].slice(1)){const c=tr.cells[0];assert.equal(c.tagName,'TH',id+' row header');assert.equal(c.getAttribute('scope'),'row')}
assert.deepEqual(p.ids(),[...IDS].sort());p.noExternal()}));

test('live region: static, polite, counts only; announces filter and search results',()=>withPage(async p=>{
const live=p.$('#live');assert.equal(live.getAttribute('role'),'status');assert.equal(live.getAttribute('aria-live'),'polite');assert.equal(live.getAttribute('aria-atomic'),'true');assert.ok(live.classList.contains('sr-only'));
await p.upload(CSV);
const said=async s=>waitFor(()=>live.textContent===s,1500);
p.pick('#fs','open');await said('4 tickets shown');
p.reset();await said('9 tickets shown');
p.pick('#fa','Unassigned');await said('1 ticket shown');
p.reset();await said('9 tickets shown');
const seen=[];const mo=new p.w.MutationObserver(()=>{if(live.textContent)seen.push(live.textContent)});mo.observe(live,{childList:true,characterData:true,subtree:true});
for(const v of['Q','QL','QLX','QLX-','QLX-1'])p.search(v);
await sleep(700);mo.disconnect();
assert.deepEqual(seen,['2 tickets shown']);
for(const s of[...seen,live.textContent])assert.match(s,/^(\d+ tickets? shown|No tickets match the current filters)$/);
p.search('zzz');assert.ok(p.$('#tbl .empty'),'visible empty state');assert.equal(p.$$('#tbl tr').length,1);
await said('No tickets match the current filters');
p.noExternal()}));

test('clear data empties the live region, count, reference time and cancels pending announcements',()=>withPage(async p=>{
await p.upload(CSV);p.search('zzz');p.$('#clr').click();await sleep(500);
assert.equal(p.$('#live').textContent,'');assert.equal(p.$('#cnt').textContent,'');assert.equal(p.$('#ref').textContent,'');p.noExternal()}));

test('contrast: colours declared in style.css meet the measured WCAG thresholds',()=>{
const css=fs.readFileSync(path.join(ROOT,'style.css'),'utf8');
const lin=c=>{c/=255;return c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4};
const lum=h=>{const n=parseInt(h.slice(1),16);return 0.2126*lin((n>>16)&255)+0.7152*lin((n>>8)&255)+0.0722*lin(n&255)};
const cr=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};
const v={};for(const m of css.matchAll(/--([\w-]+):(#[0-9a-fA-F]{6})/g))v[m[1]]=m[2];
const ctl=css.match(/select,input\[type=search\],input\[type=number\]\{background:(#[0-9a-fA-F]{6})/);assert.ok(ctl,'control rule not found');
const ring=css.match(/:focus-visible\{outline:3px solid (#[0-9a-fA-F]{6})/);assert.ok(ring,'focus rule not found');
const need=(label,f,b,min)=>{assert.ok(f&&b,label+': colour missing');const r=cr(f,b);assert.ok(r>=min,`${label}: ${f} on ${b} = ${r.toFixed(2)} (need ${min})`)};
need('body text',v.ink,v.bg,4.5);need('muted on page',v.mut,v.bg,4.5);need('muted on card',v.mut,v.card,4.5);
need('button text',"#ffffff",v.btn,4.5);need('control border on input',v.ctl,ctl[1],3);need('control border on card',v.ctl,v.card,3);need('placeholder on input',v.ph,ctl[1],4.5);need('focus ring on card',ring[1],v.card,3);
let chips=0;for(const m of css.matchAll(/\.c(?:\.[gbr])?\{(?:[^}]*;)?background:(#[0-9a-fA-F]{6});color:(#[0-9a-fA-F]{6})\}/g)){need('status chip',m[2],m[1],4.5);chips++}
assert.equal(chips,4,'expected four status chip rules')});
