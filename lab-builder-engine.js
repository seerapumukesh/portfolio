/* Conceptual compatibility rules, not connector certification. */
const BuilderEngine=(()=>{
const {byId,order}=TechCatalog;
const presets={
snow:{name:'Snowflake + dbt ELT',cloud:'azure',mode:'batch',stack:['sqlserver','adf','none-transport','adls','none-format','sql','dbt','snowflake','powerbi','adf-orch','dbt-tests','snow-governance','none-ai','terraform']},
dbx:{name:'Databricks lakehouse',cloud:'azure',mode:'batch',stack:['sqlserver','adf','none-transport','adls','delta','databricks','pyspark','dbsql','powerbi','lakeflow-jobs','pytest','unity','mlflow','terraform']},
aws:{name:'AWS warehouse',cloud:'aws',mode:'batch',stack:['postgres','dms','none-transport','s3','parquet','glue','pyspark','redshift','quicksight','stepfunctions','deequ','lakeformation','none-ai','cdk']},
gcp:{name:'Google Cloud analytics',cloud:'gcp',mode:'batch',stack:['rest','python-ingest','none-transport','gcs','none-format','sql','dataform','bigquery','looker','workflows','pytest','dataplex','none-ai','terraform']},
fabric:{name:'Microsoft Fabric',cloud:'azure',mode:'batch',stack:['sqlserver','fabric-ingest','none-transport','onelake','delta','fabric-spark','pyspark','fabric-wh','powerbi','fabric-orch','pytest','purview','none-ai','bicep']},
stream:{name:'Kafka + Flink real-time',cloud:'any',mode:'stream',stack:['postgres','debezium','kafka','s3','iceberg','flink','flink-sql','clickhouse','superset','airflow','pytest','openmetadata','none-ai','kubernetes']},
open:{name:'Open Iceberg lakehouse',cloud:'aws',mode:'batch',stack:['postgres','airbyte','none-transport','s3','iceberg','spark','pyspark','trino-serve','superset','dagster','gx','polaris','none-ai','terraform']},
rag:{name:'Document retrieval / RAG',cloud:'any',mode:'batch',stack:['files','python-ingest','none-transport','s3','parquet','python','python-model','pgvector','ml-app','prefect','pytest','openmetadata','rag','docker']}
};
// Source order follows TechCatalog.order; presets are named stacks.
function preset(id){const p=presets[id];return {cloud:p.cloud,mode:p.mode,stack:Object.fromEntries(order.map((l,i)=>[l,p.stack[i]]))}}
function validate(config){const {cloud,mode,stack}=config;const optional={transport:'none-transport',format:'none-format',transform:'none-transform',orchestration:'none-orch',quality:'none-quality',governance:'none-gov',ai:'none-ai',infra:'managed-infra'};
const selected=Object.fromEntries(order.map(k=>[k,byId[stack[k]||optional[k]]]));const issues=[];const emit=(severity,layer,message)=>issues.push({severity,layer,message});
for(const l of order){if(!selected[l]||selected[l].layer!==l)emit('error',l,'This required layer is empty or invalid. Select a technology or an explicit supported no-component option.');else if(!stack[l]&&optional[l]&&['orchestration','governance','infra'].includes(l))emit('warning',l,'No component selected. Document how this responsibility will be handled by the platform or another service.');}
if(issues.some(x=>x.severity==='error')){emit('info','governance','Complete missing required layers to resume integration checks.');return issues;}
const {source:s,ingest:i,transport:t,storage:d,format:f,compute:c,transform:m,serving:w,consumer:b,orchestration:o,quality:q,governance:g,ai:a,infra:n}=selected;
const has=(x,v)=>x.tags.includes(v);
if(!s.tags.some(tag=>i.tags.includes(tag)))emit('error','ingest',i.name+' is not modeled for this source type. Select a supported connector or a custom extraction path.');
if(cloud!=='any')for(const l of order){const x=selected[l];if(!['any','multi',cloud].includes(x.cloud))emit('warning',l,x.name+' is associated with another cloud. Check network access, data residency, identity and egress.');}
if(cloud==='any'){const native=[...new Set(order.map(l=>selected[l].cloud).filter(k=>['aws','azure','gcp'].includes(k)))];if(native.length>1)emit('warning','storage','Multiple cloud-specific services selected; confirm the cross-cloud connection and costs.')}
if(mode==='stream'&&t.id==='none-transport')emit('warning','transport','A continuous workload needs a durable input stream or supported direct CDC path. Model the transport or verify the alternative.');
if(mode==='stream'&&!has(c,'stream'))emit('error','compute',c.name+' is not modeled as a continuous stream processor. Use a streaming engine or redesign as micro-batch.');
if(mode==='batch'&&t.id!=='none-transport')emit('info','transport','Durable streaming capture can feed batch analytics; bound each extraction and retain offsets.');
if(i.id==='debezium'&&!['kafka','confluent','eventhubs','redpanda'].includes(t.id))emit('warning','transport','For this Debezium reference path use Kafka or a verified Kafka-compatible target; other Debezium runtimes and sinks need separate validation.');
if(i.id==='kafka-connect'&&!['kafka','confluent','eventhubs','redpanda'].includes(t.id))emit('error','transport','Kafka Connect requires a compatible Kafka broker for the modeled path.');
if(i.id==='dms'&&!['none-transport','kafka','confluent','kinesis','eventhubs','redpanda'].includes(t.id))emit('warning','transport','Verify DMS target support; this stream combination is not modeled.');
if(i.id==='autoloader'&&(!has(d,'object')||!['databricks','spark'].includes(c.id)))emit('error','ingest','Auto Loader requires supported cloud object files and Databricks runtime. Use Databricks compute in this reference design.');
if(i.id==='autoloader'&&c.id==='spark')emit('error','compute','Open-source Spark alone does not provide Databricks Auto Loader.');
if(i.id==='lakeflow'&&!['databricks','dbsql'].includes(c.id)&&w.id!=='dbsql')emit('warning','ingest','Lakeflow Connect typically lands governed Databricks tables. Include the Databricks destination and an explicit downstream export if needed.');
if(i.id==='transfer'&&d.id!=='s3')emit('warning','storage','AWS Transfer Family supports S3 or EFS; this selected storage requires an additional transfer.');
if(i.id==='storage-transfer'&&d.id!=='gcs')emit('warning','storage','Storage Transfer Service lands in Cloud Storage; show a subsequent transfer for other storage.');
if(d.id==='direct'&&f.id!=='none-format')emit('warning','format','Direct warehouse landing normally uses native tables. If open lake tables are intentional, add their storage and catalog.');
if(d.id==='no-storage')emit('warning','storage','Demonstrate a durable source/replay mechanism, retention and recovery before omitting raw storage.');
if(['delta','iceberg','hudi'].includes(f.id)){
 if(!has(d,'object'))emit('error','storage',f.name+' requires a compatible durable table storage path.');
 if(!has(c,f.id))emit('warning','compute','No direct '+f.name+' capability is modeled for '+c.name+'. Add a supported writer/reader or load into native tables.');
 if(!has(w,f.id))emit('info','serving','Define the explicit load or supported external-table bridge from '+f.name+' into '+w.name+'; do not assume zero-copy interoperability.');
}
if(m.id==='pyspark'&&!['spark','databricks','glue','emr','fabric-spark','synapse'].includes(c.id))emit('error','transform','PySpark transformations need Spark-compatible compute.');
if(m.id==='flink-sql'&&!['flink','managed-flink'].includes(c.id))emit('error','transform','Flink SQL needs a Flink runtime.');
if(m.id==='beam-model'&&!['beam','dataflow'].includes(c.id))emit('error','transform','Beam pipelines need an appropriate Beam runner.');
if(m.id==='dataform'&&w.id!=='bigquery')emit('error','transform','Dataform is designed for BigQuery SQL workflows.');
if(c.id==='snowpark'&&w.id!=='snowflake')emit('warning','serving','Snowpark executes in Snowflake; if the serving target is elsewhere include Snowflake and an export path.');
if(['dbt','sqlmesh','sql-models'].includes(m.id)&&!has(w,'sql'))emit('warning','transform','SQL modeling needs a supported SQL execution target; add one before this non-SQL serving layer.');
if(m.id==='dbt'||m.id==='sqlmesh')emit('info','transform','Confirm the adapter, target engine and version; SQL models execute on compute, not in the orchestration tool itself.');
if(has(b,'bi')&&!has(w,'sql'))emit('warning','consumer','BI requires a supported query/semantic interface; verify the connector or add SQL serving.');
if(b.id==='ml-app'&&a.id==='none-ai')emit('warning','ai','An ML or retrieval consumer needs a defined model or retrieval workflow.');
if(['rag','langchain'].includes(a.id)&&!has(w,'vector'))emit('warning','ai','RAG requires an embedding index or retrieval store; this design does not explicitly show one.');
if(q.id==='dbt-tests'&&m.id!=='dbt')emit('warning','quality','dbt tests normally run inside a dbt project; add it or select an engine-appropriate quality framework.');
if(q.id==='deequ'&&!['spark','databricks','glue','emr','fabric-spark','synapse'].includes(c.id))emit('error','quality','Deequ needs a compatible Spark runtime.');
if(q.id==='none-quality')emit('warning','quality','Define quality gates, reconciliation, freshness, uniqueness and publication policy.');
if(g.id==='unity'&&!['databricks','dbsql'].includes(c.id)&&w.id!=='dbsql')emit('warning','governance','Unity Catalog coverage needs explicit integration with the selected non-Databricks runtime.');
if(g.id==='polaris'&&f.id!=='iceberg')emit('warning','governance','Polaris is an Iceberg REST catalog; verify why it is needed for this table format.');
if(o.id==='lakeflow-jobs'&&c.id!=='databricks')emit('warning','orchestration','Lakeflow Jobs executes Databricks workloads; define the workspace and external-task integration.');
if(o.id==='argo'&&n.id!=='kubernetes')emit('warning','infra','Argo Workflows requires Kubernetes infrastructure.');
if(mode==='stream'&&has(o,'batch')&&!has(o,'stream'))emit('info','orchestration',o.name+' can deploy, supervise or reconcile streaming jobs; do not schedule each individual event.');
emit('info','governance','Always confirm source/destination connectors, region, edition, security, schema and format versions, and validate with a proof of concept.');
return issues;
}
return {presets,preset,validate};})();