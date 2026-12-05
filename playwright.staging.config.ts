import {defineConfig,devices} from '@playwright/test';
const raw=process.env.STAGING_BASE_URL,host=process.env.STAGING_ALLOWED_HOST;
if(!raw||!host||process.env.STAGING_SYNTHETIC_ONLY!=='true')throw Error('Dedicated synthetic staging environment required');
const url=new URL(raw);
if(url.protocol!=='https:'||url.host!==host||url.username||url.password||url.pathname!=='/'||url.search||url.hash||host==='smart-care-os.vercel.app'||!host.includes('staging'))throw Error('Refusing non-staging test target');
export default defineConfig({testDir:'./staging',fullyParallel:false,workers:1,retries:0,forbidOnly:true,reporter:'list',use:{baseURL:url.origin,...devices['Desktop Chrome'],trace:'off',screenshot:'off',video:'off'}});
