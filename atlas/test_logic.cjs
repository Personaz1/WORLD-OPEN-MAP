// Compatibility entry point; the dedicated module suite replaces the old VM extraction.
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const result=spawnSync(process.execPath,['--test',path.join(__dirname,'test_bundle.mjs'),path.join(__dirname,'test_temporal.mjs')],{stdio:'inherit'});
if(result.error)throw result.error;
process.exitCode=result.status===null?1:result.status;
