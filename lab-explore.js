(() => {
'use strict';
const $ = id => document.getElementById(id);
const S = {
  bank:{title:'Banking transactions',source:'Core banking / SQL Server',id:'transaction_id',entity:'account_id',measure:'amount_usd',prefix:'TX',entities:['ACC-7719','ACC-8851'],values:[1250,85],unit:'USD',purpose:'Reconcile transaction amounts and publish account-level totals.',ingest:'Extract committed transactions using an incremental watermark or CDC feed.',dest:'Power BI finance dashboard',metric:'total_amount_usd'},
  retail:{title:'E-commerce orders',source:'Order API / event stream',id:'order_id',entity:'customer_id',measure:'order_total',prefix:'ORD',entities:['CUST-201','CUST-302'],values:[119.95,42.5],unit:'USD',purpose:'Calculate order revenue and expose a customer-level sales view.',ingest:'Receive order events or API pages, retaining event IDs for safe retries.',dest:'Sales analytics dashboard',metric:'total_order_value'},
  iot:{title:'Manufacturing telemetry',source:'Machine telemetry gateway',id:'reading_id',entity:'machine_id',measure:'temperature_c',prefix:'READ',entities:['MACHINE-04','MACHINE-09'],values:[72.4,81.2],unit:'°C',purpose:'Aggregate validated machine readings for reliability monitoring.',ingest:'Collect timestamped sensor events from the edge gateway using micro-batches.',dest:'Operations dashboard',metric:'mean_temperature_c',avg:true},
  health:{title:'Healthcare appointments',source:'Synthetic scheduling system',id:'appointment_id',entity:'clinic_id',measure:'duration_minutes',prefix:'APT',entities:['CLINIC-01','CLINIC-02'],values:[30,45],unit:'min',purpose:'Report scheduled appointment duration by clinic without patient identifiers.',ingest:'Extract scheduling records through a controlled incremental feed; minimize sensitive fields.',dest:'Clinic operations dashboard',metric:'total_scheduled_minutes'},
  legacy:{title:'Legacy ERP migration',source:'ERP / SQL Server',id:'invoice_id',entity:'vendor_id',measure:'invoice_amount',prefix:'INV',entities:['VENDOR-11','VENDOR-22'],values:[670,240],unit:'USD',purpose:'Reconcile invoice totals before switching downstream reports to a new warehouse.',ingest:'Capture changed invoices in batches while preserving original source keys.',dest:'Finance reconciliation report',metric:'total_invoice_amount'},
  ai:{title:'AI-ready documents',source:'Document metadata / files',id:'document_id',entity:'collection_id',measure:'character_count',prefix:'DOC',entities:['POLICY','HANDBOOK'],values:[2400,1800],unit:'chars',purpose:'Validate document metadata and prepare collection-level ingestion statistics before chunking and embedding.',ingest:'Collect document metadata and immutable content references. This sample does not process document contents.',dest:'Retrieval indexing handoff',metric:'total_characters'}
};
const P = {
 dbx:{name:'Azure Databricks',ingest:'Azure Data Factory',bronze:'ADLS • Delta Bronze',silver:'Databricks • Delta Silver',gold:'Databricks • Delta Gold',serve:'Databricks SQL',kind:'spark'},
 snow:{name:'Snowflake + dbt',ingest:'Azure Data Factory',bronze:'ADLS + Snowflake RAW',silver:'dbt • Snowflake STG',gold:'dbt • Snowflake MART',serve:'Snowflake SQL',kind:'sql'},
 fabric:{name:'Microsoft Fabric',ingest:'Fabric Data Factory',bronze:'OneLake • Bronze',silver:'Fabric Spark • Silver',gold:'Fabric Spark • Gold',serve:'Fabric SQL endpoint',kind:'spark'},
 aws:{name:'AWS / Redshift',ingest:'AWS Glue',bronze:'Amazon S3 raw',silver:'AWS Glue • clean',gold:'Redshift • marts',serve:'Amazon Redshift',kind:'sql'},
 gcp:{name:'Google Cloud / BigQuery',ingest:'Dataflow / transfer jobs',bronze:'Cloud Storage + raw tables',silver:'BigQuery • clean',gold:'BigQuery • marts',serve:'BigQuery SQL',kind:'sql'},
 dbxaws:{name:'Databricks on AWS',ingest:'Databricks Lakeflow',bronze:'Amazon S3 • Delta Bronze',silver:'Databricks • Delta Silver',gold:'Databricks • Delta Gold',serve:'Databricks SQL',kind:'spark'},
 dbxgcp:{name:'Databricks on Google Cloud',ingest:'Databricks Lakeflow',bronze:'Cloud Storage • Delta Bronze',silver:'Databricks • Delta Silver',gold:'Databricks • Delta Gold',serve:'Databricks SQL',kind:'spark'}
};
const names=['Source','Ingestion','Bronze','Silver','Gold','Serve'];
const faultDef={
 schema:{stage:3,title:'Schema validation blocked the run',why:'The incoming batch is missing its required measure column. The contract check prevents publishing bad data.',fix:'Restore the expected schema or deploy a reviewed mapping, then replay the retained Bronze batch. Do not advance the committed watermark until validation succeeds.'},
 compute:{stage:4,title:'Gold transformation failed',why:'A compute job stopped before the aggregated output could be committed. Valid Silver records remain available.',fix:'Restart compute, retry from the last committed Silver checkpoint, and replace or merge Gold output idempotently.'},
 publish:{stage:5,title:'Serving publication failed',why:'The validated Gold dataset is intact; the downstream endpoint or report refresh did not complete.',fix:'Restore serving connectivity or permission, then retry publication from the existing committed Gold output without reingesting source records.'}
};
let idx=0,playing=false,zoomed=false,tab='data',fault=null,recovered=null,timer=null,packetAnim=null,resizeFrame=null,runData=null;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function current(){return {s:S[$('scenario').value],p:P[$('stack').value]}}
function makeData(s){
 const ts='2026-12-22T08:00:00Z';
 const mk=(n,e,v)=>({[s.id]:s.prefix+'-'+n,[s.entity]:e,[s.measure]:String(v),event_time:ts});
 const source=[mk(1042,s.entities[0],s.values[0]),mk(1043,s.entities[1],s.values[1]),mk(1042,s.entities[0],s.values[0]),mk(1044,null,s.values[0])];
 const raw=source.map((r,n)=>({...r,_batch:'demo-01',_offset:n}));
 const seen=new Set(),valid=[],bad=[],duplicates=[];
 for(const r of raw){const v=Number(r[s.measure]);if(!r[s.entity]||r[s.measure]==null||r[s.measure]===''||!Number.isFinite(v)){bad.push({...r,_reason:'Required entity or numeric measure is invalid'});continue}if(seen.has(r[s.id])){duplicates.push(r);continue}seen.add(r[s.id]); valid.push({[s.id]:r[s.id],[s.entity]:r[s.entity],[s.measure]:v,event_time:r.event_time})}
 const groups=new Map();
 for(const r of valid){const k=r[s.entity], g=groups.get(k)||{[s.entity]:k,count:0,sum:0};g.count++;g.sum+=r[s.measure];groups.set(k,g)}
 const gold=[...groups.values()].map(g=>({[s.entity]:g[s.entity],record_count:g.count,[s.metric]:Math.round((s.avg?g.sum/g.count:g.sum)*100)/100}));
 return {source,raw,valid,bad,duplicates,gold};
}
function stageInfo(s,p){
 const src=s.source, ingest=p.ingest;
 return [
 {title:'Where data begins',desc:s.purpose+' Start with a small source batch containing a repeated event and a missing entity key.',tech:src,caption:'Source record · raw field types'},
 {title:'Ingestion',desc:s.ingest+' '+ingest+' represents this ingestion role in the selected stack.',tech:ingest,caption:'Ingested record · batch and offset'},
 {title:'Retain the original',desc:'Write a replayable raw batch. Preserve source IDs, timestamps and ingestion metadata before applying business rules.',tech:p.bronze,caption:'Raw layer · immutable example batch'},
 {title:'Validate and deduplicate',desc:'Apply the required-field contract, cast the measure, and keep one event per business key. Invalid records are quarantined rather than silently discarded.',tech:p.silver,caption:'Validated Silver record'},
 {title:'Build business-ready data',desc:s.purpose+' Aggregate accepted records by the entity key and preserve the input count.',tech:p.gold,caption:'Gold output · logical aggregate'},
 {title:'Serve the result',desc:(s===S.ai?'Hand off validated metadata to a downstream content chunking, embedding and indexing job. No embeddings are generated in this demo.':'Expose committed Gold output to '+s.dest+'. Publish only after quality and reconciliation checks pass.'),tech:p.serve,caption:'Published sample · ready for downstream use'}
 ];
}
function makeCode(s,p,i){
 const id=s.id,e=s.entity,m=s.measure,metric=s.metric;
 if(i===0)return 'SELECT '+id+', '+e+', '+m+', event_time\nFROM source_table\nWHERE event_time > :watermark;\n-- Use a stable tie-breaker for equal timestamps.';
 if(i===1)return '# Ingestion contract (pseudocode)\nread_increment(batch_watermark)\nwrite_raw(batch_id, records)\nverify_count_and_checksum()\n# Commit watermark after durable raw write.';
 if(i===2)return p.kind==='spark'?'# Example Delta write\n(raw_df.write.format("delta")\n  .mode("append")\n  .saveAsTable("bronze.events"))\n# Track batch IDs to prevent duplicate writes.':'-- Conceptual raw-table load\nINSERT INTO raw_events ('+id+', '+e+', '+m+', event_time, batch_id)\nSELECT '+id+', '+e+', '+m+', event_time, batch_id\nFROM incoming_batch;\n-- Enforce batch-level idempotency.';
 if(i===3&&p.kind==='spark')return 'from pyspark.sql import functions as F\n\nclean = raw.withColumn("'+m+'", F.col("'+m+'").cast("double"))\nvalid = clean.filter(\n  F.col("'+e+'").isNotNull() &\n  F.col("'+m+'").isNotNull()\n).dropDuplicates(["'+id+'"])\n# Quarantine rejects separately.';
 if(i===3)return 'WITH valid AS (\n  SELECT *, ROW_NUMBER() OVER (\n    PARTITION BY '+id+' ORDER BY event_time DESC\n  ) AS rn\n  FROM raw_events\n  WHERE '+e+' IS NOT NULL\n    AND '+m+' IS NOT NULL\n)\nSELECT * FROM valid WHERE rn = 1;\n-- Validate numeric types; quarantine rejects.';
 if(i===4)return 'SELECT '+e+', COUNT(*) AS record_count,\n  '+(s.avg?'AVG':'SUM')+'('+m+') AS '+metric+'\nFROM silver_events\nGROUP BY '+e+';\n-- Reconcile counts before commit.';
 return s===S.ai?'# Handoff pattern (pseudocode)\nfor doc in validated_documents:\n  chunks = chunk(doc.content)\n  vectors = embed(chunks)\n  upsert_index(doc.id, chunks, vectors)\n# Check access policies and index versions.':'SELECT '+e+', record_count, '+metric+'\nFROM gold_metrics;\n-- Consumer reads the last committed version.';
}
function put(id,v){$(id).textContent=v}
function dataPanel(){
 const {s,p}=current(),info=stageInfo(s,p)[idx],div=$('detail-view');
 div.replaceChildren();
 const title=document.createElement('h3'),note=document.createElement('p'),pre=document.createElement('pre');
 if(tab==='data'){
  const payloads=[runData.source[0],runData.raw[0],runData.raw[0],runData.valid[0],runData.gold[0],runData.gold];
  title.textContent=info.caption;
  if(fault&&faultDef[fault].stage===idx){
   title.textContent='Blocked output · previous committed data retained';
   note.textContent=faultDef[fault].why;
   if(fault==='schema'){const bad={...runData.raw[0]};delete bad[s.measure];pre.textContent=JSON.stringify(bad,null,2)}
   else pre.textContent=JSON.stringify(idx===4?runData.valid:runData.gold,null,2);
  }else{
   pre.textContent=JSON.stringify(payloads[idx],null,2);
   note.textContent=idx===3?'2 accepted · 1 duplicate removed · 1 quarantined.':idx===4?'2 entity-level aggregates from 2 accepted records.':idx===5?'Synthetic result from the browser-side transformation.':'Example record from a four-record synthetic batch.';
  }
 }else if(tab==='code'){title.textContent=p.name+' · implementation pattern';pre.textContent=makeCode(s,p,idx);note.textContent='Illustrative code; adapt connection, contracts, dialect and checkpoints before execution.'}
 else{
  title.textContent='Data lineage';
  note.textContent=idx===0?'This is the upstream source. Select another stage to trace its dependencies.':'Highlighted upstream stages contribute to the selected output.';
  const list=document.createElement('ul');stageInfo(s,p).forEach((x,j)=>{if(j<=idx){const li=document.createElement('li');li.textContent=names[j]+' — '+x.tech;list.appendChild(li)}});
  div.append(title,list,note);return;
 }
 div.append(title,pre,note);
}
function stopPlay(){playing=false;clearTimeout(timer);timer=null;$('play').setAttribute('aria-pressed','false');put('play',idx===5&&!fault?'▶ Run again':'▶ Play');if(runData&&!fault)put('run-state',idx===5?'✓ Published successfully':recovered?'✓ Recovered · replayed':'● Ready · '+names[idx]);}
function schedule(){clearTimeout(timer);if(playing)timer=setTimeout(()=>{if(idx<5&&!fault){go(idx+1,true);if(idx===5)stopPlay();else schedule()}else stopPlay()},3300)}
function setPlaying(){if(playing){stopPlay();if(packetAnim)packetAnim.pause();return}if(fault)return;if(idx===5)go(0,false);playing=true;put('play','Ⅱ Pause');$('play').setAttribute('aria-pressed','true');put('run-state','● Running · '+names[idx]);if(packetAnim&&packetAnim.playState==='paused')packetAnim.play();else animatePacket(Math.max(0,idx-1),idx);schedule()}
function go(n,fromPlayback=false){if(fault&&n>faultDef[fault].stage)return;const old=idx;idx=Math.max(0,Math.min(5,n));if(!fromPlayback)stopPlay();render(old)}
function position(i){
 const a=$('pipeline-map').querySelector('[data-stage="'+i+'"] .station-anchor'), scene=$('scene');
 let x=a.offsetWidth/2,y=a.offsetHeight/2,node=a;
 while(node&&node!==scene){x+=node.offsetLeft;y+=node.offsetTop;node=node.offsetParent}
 return {x,y};
}
function routeLayout(){
 const map=$('pipeline-map'), scene=$('scene'); 
 for(let j=0;j<5;j++){const a=position(j),b=position(j+1),dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),trim=Math.min(76,len*.30),ux=dx/len,uy=dy/len,route=map.querySelector('[data-route="'+j+'"]');if(!route)continue;route.style.left=(a.x+ux*trim)+'px';route.style.top=(a.y+uy*trim)+'px';route.style.width=Math.max(8,len-2*trim)+'px';route.style.transform='rotate('+Math.atan2(dy,dx)+'rad)';}
 if(fault){const p=position(faultDef[fault].stage);$('fault-marker').style.left=(p.x+35)+'px';$('fault-marker').style.top=(p.y-55)+'px';}
 if(zoomed){const p=position(idx);scene.style.transformOrigin='0 0';scene.style.transform='translate('+(scene.offsetWidth/2-p.x*1.45)+'px,'+(scene.offsetHeight/2-p.y*1.45)+'px) scale(1.45)';}
}
function animatePacket(from,to){
 if(packetAnim)packetAnim.cancel();
 const packet=$('packet'),a=position(from),b=position(to),offset=48;
 const pos=pt=>'translate('+pt.x+'px,'+(pt.y-offset)+'px) translate(-50%,-50%)';
 packet.style.transform=pos(b);if(reduced.matches||fault)return;
 if(from===to){packetAnim=packet.animate([{transform:pos({...b,y:b.y-20}),opacity:.25},{transform:pos(b),opacity:1}],{duration:750,easing:'ease-out'});return;}
 packetAnim=packet.animate([{transform:pos(a),opacity:.7},{transform:pos(b),opacity:1}],{duration:1100,easing:'cubic-bezier(.2,.7,.2,1)',fill:'none'});
}
function makeMap(){
 const {s,p}=current(),map=$('pipeline-map'),steps=$('steps');map.replaceChildren();steps.replaceChildren();const infos=stageInfo(s,p);
 names.forEach((name,i)=>{
  const b=document.createElement('button');b.type='button';b.className='station';b.dataset.stage=i;b.setAttribute('aria-label',name+' — '+infos[i].tech);
  const art=document.createElement('span');art.className='station-art';art.setAttribute('aria-hidden','true');
  const anchor=document.createElement('span');anchor.className='station-anchor';anchor.setAttribute('aria-hidden','true');
  const t=document.createElement('span');t.className='station-title';t.textContent=name;
  const tech=document.createElement('span');tech.className='station-tech';tech.textContent=infos[i].tech;
  b.append(art,anchor,t,tech);b.addEventListener('click',()=>go(i));map.appendChild(b);
  const step=document.createElement('button');step.type='button';step.className='step';step.dataset.step=i;step.append(document.createElement('i'),document.createTextNode(name));step.addEventListener('click',()=>go(i));steps.appendChild(step);
 });
 for(let j=0;j<5;j++){const route=document.createElement('div');route.className='route';route.dataset.route=j;route.setAttribute('aria-hidden','true');map.append(route)}
}
function render(old=idx){
 const {s,p}=current(),info=stageInfo(s,p)[idx],blockedAt=fault?faultDef[fault].stage:6,isFault=!!fault&&idx===blockedAt;
 put('scene-title',s.title);put('scene-context',p.name+' · Logical data flow');put('stage-name',isFault?faultDef[fault].title:info.title);put('stage-desc',isFault?faultDef[fault].why:info.desc);put('stage-state',isFault?'Incident · blocked':idx===5?'Published':names[idx]+' · '+info.tech);$('stage-state').dataset.fault=isFault;
 $('pipeline-map').querySelectorAll('.station').forEach((n,j)=>{n.setAttribute('aria-current',String(j===idx));n.dataset.state=j===blockedAt?'fault':j>blockedAt?'blocked':j===idx?'active':j<idx?'done':'pending';n.disabled=j>blockedAt;});
 $('steps').querySelectorAll('.step').forEach((n,j)=>{n.setAttribute('aria-current',String(j===idx));n.dataset.done=String(j<idx);n.dataset.fault=String(j===blockedAt);n.disabled=j>blockedAt;});
 $('pipeline-map').querySelectorAll('.route').forEach((n,j)=>{n.dataset.state=j>=blockedAt?'blocked':j<idx?'done':j===idx?'active':'pending';if(tab==='lineage'&&j<idx)n.dataset.state='done'});
 $('back').disabled=idx===0;$('next').disabled=idx===5||idx===blockedAt;$('play').disabled=!!fault;
 put('next',idx===5?'Complete ✓':'Next →');if(!playing)put('play',idx===5&&!fault?'▶ Run again':'▶ Play');
 put('packet-id',runData.source[0][s.id]);$('packet').hidden=isFault;
 $('fault-marker').hidden=!fault;
 const validated=idx>=3 && !(fault==='schema');
 put('seen',runData.source.length);put('valid',validated?runData.valid.length:'—');put('quarantine',validated?runData.bad.length:'—');
 put('run-state',fault?'● Blocked at '+names[blockedAt]:idx===5?'✓ Published successfully':recovered?'✓ Recovered · replayed':'● '+(playing?'Running':'Ready')+' · '+names[idx]);$('run-state').dataset.fault=!!fault;
 put('run-note',validated?'Sample: '+runData.duplicates.length+' duplicate removed. No external systems are connected.':'Validation runs at Silver. Sample data only.');
 $('recover').disabled=!fault;$('inject').disabled=!!fault;$('fault').disabled=!!fault;
 $('incident-message').dataset.fault=!!fault;
 if(fault)put('incident-message',faultDef[fault].why+' Recovery plan: '+faultDef[fault].fix);
 else if(recovered)put('incident-message','Recovery simulated successfully. '+faultDef[recovered].fix+' The sample can now progress to publication.');
 else put('incident-message','Select a failure to see its impact on the data and downstream systems.');
 dataPanel();routeLayout();animatePacket(old,idx);
}
function reset(){stopPlay();fault=null;recovered=null;idx=0;zoomed=false;$('zoom').setAttribute('aria-pressed','false');put('zoom','Focus stage');$('scene').style.transform='none';runData=makeData(current().s);makeMap();render()}
$('scenario').addEventListener('change',reset);$('stack').addEventListener('change',reset);
$('back').addEventListener('click',()=>go(idx-1));$('next').addEventListener('click',()=>go(idx+1));
$('play').addEventListener('click',setPlaying);
$('replay').addEventListener('click',()=>{animatePacket(Math.max(0,idx-1),idx);if(playing)schedule()});
$('zoom').addEventListener('click',()=>{zoomed=!zoomed;$('zoom').setAttribute('aria-pressed',String(zoomed));put('zoom',zoomed?'Show all':'Focus stage');if(!zoomed)$('scene').style.transform='none';routeLayout()});
for(const key of ['data','code','lineage'])$(key+'-tab').addEventListener('click',()=>{tab=key;for(const k of ['data','code','lineage'])$(k+'-tab').setAttribute('aria-pressed',String(k===key));dataPanel();$('scene').classList.toggle('lineage-mode',key==='lineage');});
$('inject').addEventListener('click',()=>{stopPlay();fault=$('fault').value;recovered=null;const old=idx;idx=faultDef[fault].stage;render(old);});
$('recover').addEventListener('click',()=>{if(!fault)return;recovered=fault;fault=null;render(Math.max(0,idx-1))});
document.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||/INPUT|SELECT|TEXTAREA|BUTTON|A/.test(document.activeElement?.tagName))return;if(e.key==='ArrowRight'){e.preventDefault();go(idx+1)}if(e.key==='ArrowLeft'){e.preventDefault();go(idx-1)}});
window.addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{routeLayout();animatePacket(idx,idx)})});
if(location.hash==='#cost'||location.hash==='#simulator'){location.replace('/lab-guided.html'+location.hash);return}
reset();
})();
