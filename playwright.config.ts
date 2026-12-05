import {defineConfig,devices} from '@playwright/test';
const open=process.env.CARE_E2E_OPEN==='true';
export default defineConfig({
 testDir:'./e2e',fullyParallel:true,forbidOnly:!!process.env.CI,retries:0,workers:2,reporter:'list',
 use:{baseURL:'http://127.0.0.1:3100',trace:'retain-on-failure'},
 projects:[{name:'desktop',use:{...devices['Desktop Chrome']}},{name:'mobile',use:{...devices['Pixel 7']}}],
 webServer:{command:'npm run start -- --hostname 127.0.0.1 --port 3100',url:'http://127.0.0.1:3100/api/health/live',reuseExistingServer:false,timeout:60000,env:{CARE_APP_URL:'',CARE_READINESS_SECRET:'',CARE_EVIDENCE_ENABLED:'false',CARE_ACCOUNTS_ENABLED:open?'true':'false',CARE_INTAKE_ENABLED:open?'true':'false',NEXT_PUBLIC_SUPABASE_URL:open?'https://example.invalid':'',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:open?'sb_publishable_synthetic_test_only':'',CARE_REGISTRATION_ENABLED:'false',CARE_STAFF_OPERATIONS_ENABLED:'false',CARE_BOOKING_OFFERS_ENABLED:'false',CARE_LIFECYCLE_ENABLED:'false'}}
});
