// Independent probe. Never logs URL, response body or secrets.
const url=process.env.CARE_PROBE_URL;
if(!url)throw Error('Probe target not configured');
const target=new URL(url);if(target.protocol!=='https:'||target.username||target.password)throw Error('Invalid probe target');
for(let attempt=0;attempt<3;attempt++){
 try{const res=await fetch(new URL('/api/health/live',target.origin),{signal:AbortSignal.timeout(5000),redirect:'error',cache:'no-store'});const body=await res.json();if(res.ok&&body.status==='ok'&&body.scope==='application'){if(process.env.CARE_READINESS_SECRET){const ready=await fetch(new URL('/api/health/ready',target.origin),{headers:{Authorization:'Bearer '+process.env.CARE_READINESS_SECRET},signal:AbortSignal.timeout(5000),redirect:'error',cache:'no-store'});const state=await ready.json();if(!ready.ok||state.status!=='ok'||state.scope!=='monitoring')throw Error('Monitoring not ready');}console.log('Configured application probes passed');process.exit(0);}}catch{}
 if(attempt<2)await new Promise(r=>setTimeout(r,1500));
}
throw Error('Application liveness probe failed after three attempts');
