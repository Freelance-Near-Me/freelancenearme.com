const env=process.env;
if(env.VERCEL_PROJECT_ID!=='prj_zk6Vxr6WZlcdFPxvjRq2goA2O4dO' || env.VERCEL_ENV!=='preview'||env.VERCEL_GIT_COMMIT_REF!=='maintenance/initialise-empty-fnm')process.exit(0);
const {Client}=require('pg');
const {spawnSync}=require('node:child_process');
async function main(){
 if(env.NEON_PROJECT_ID!=='morning-flower-52028961') throw Error('identity');
 const direct=env.DATABASE_URL_UNPOOLED;
 const a=new URL(direct),b=new URL(env.DATABASE_URL);
 if(a.hostname!==b.hostname.replace('-pooler.','.')||a.pathname!==b.pathname||a.username!==b.username)throw Error('target');
 const client=new Client({connectionString:direct});
 await client.connect();
 try{
 await client.query('SELECT pg_advisory_lock(74189623)');
 const {rows}=await client.query("SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','S','f') AND n.nspname NOT IN ('information_schema') AND n.nspname NOT LIKE 'pg_%' AND NOT EXISTS(SELECT 1 FROM pg_depend d WHERE d.objid=c.oid AND d.deptype='e' AND d.classid='pg_class'::regclass)");
 const appObjects=await client.query("SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','S','f') AND n.nspname='public' AND NOT EXISTS(SELECT 1 FROM pg_depend d WHERE d.objid=c.oid AND d.deptype='e' AND d.classid='pg_class'::regclass)");
 if(appObjects.rows[0].n!==0){console.log('FNM: public schema nonempty, no writes');return;}
 console.log('FNM: confirmed empty public schema');
 const target=new URL(direct); target.searchParams.set('schema','public');
 for(const task of ['db:migrate:deploy','db:seed:categories']){
 const r=spawnSync('npm',['run',task],{cwd:__dirname,env:{...env,DATABASE_URL:target.toString(),PGOPTIONS:"-c search_path=public"},encoding:'utf8',timeout:90000});
 if(r.status!==0){console.log('FNM: failed',task,r.stderr?.match(/P[0-9]{4}/)?.[0]);throw Error('task')}
 console.log('FNM: completed',task);
 }
 const result=await client.query('SELECT (SELECT count(*) FROM "Category") AS categories,(SELECT count(*) FROM "Skill") AS skills,(SELECT count(*) FROM "User") AS users,(SELECT count(*) FROM "Job") AS jobs');
 console.log('FNM: verified',JSON.stringify(result.rows[0]));
 }finally{await client.end()}
}
main().catch(e=>{console.error('FNM: stopped', ['identity','target','task'].includes(e.message)?e.message:e.code||'connection');process.exitCode=1});
