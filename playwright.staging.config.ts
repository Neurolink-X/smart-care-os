import {defineConfig,devices} from '@playwright/test';
const raw=process.env.STAGING_BASE_URL,host=process.env.STAGING_ALLOWED_HOST;
if(!raw||!host||process.env.STAGING_SYNTHETIC_ONLY!=='true')throw Error('Dedicated synthetic staging environment required');
const url=new URL(raw);
const local=process.env.DAYKIN_DISPOSABLE_LOCAL==='true'&&url.origin==='http://127.0.0.1:3116'&&host==='127.0.0.1:3116'&&process.env.LOCAL_API_URL==='http://127.0.0.1:54321';
if((!local&&(url.protocol!=='https:'||host==='smart-care-os.vercel.app'||!host.includes('staging')))||url.host!==host||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw Error('Refusing non-staging test target');
export default defineConfig({testDir:'./staging',fullyParallel:false,workers:1,retries:0,forbidOnly:true,reporter:'list',use:{baseURL:url.origin,...devices['Desktop Chrome'],trace:'off',screenshot:'off',video:'off'}});
