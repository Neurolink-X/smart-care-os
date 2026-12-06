import test from 'node:test';import assert from 'node:assert/strict';import {refreshDelay,canRefresh} from '../lib/refresh-policy.mjs';import {retryToken,sameDailyRequest,sameMonthlyRequest} from '../lib/booking-retry.mjs';
test('staggered refresh, no hidden tab, edit or in-flight refresh',()=>{assert.equal(refreshDelay('/account/staff',()=>0),20000);assert.equal(refreshDelay('/account/staff',()=>1),35000);assert.equal(refreshDelay('/account/bookings',()=>0),45000);assert.equal(refreshDelay('/account/bookings',()=>1),75000);const x={visible:true,editing:false,pending:false,elapsed:10000};assert.ok(canRefresh(x));for(const v of [{visible:false},{editing:true},{pending:true},{elapsed:9999}])assert.equal(canRefresh({...x,...v}),false);});
test('daily retry only recognizes exact payload and valid UUID',()=>{const x={service_id:'elder-care',postal_code:'208001',address_id:'a',shift:'day',guardian_consent:false,requested_start:'2027-01-01T03:30:00Z',requested_end:'2027-01-01T05:30:00Z',care_need:'mobility'};assert.ok(sameDailyRequest(x,{...x}));assert.equal(sameDailyRequest({...x,address_id:'other'},x),false);assert.equal(sameDailyRequest(null,x),false);assert.equal(retryToken('a'),null);assert.ok(retryToken('83000000-0000-4000-8000-000000000007'));});
test('monthly retry checks exact schedule',()=>{const x={plan_id:'elder-month',postal_code:'208001',address_id:'a',guardian_consent:false,requested_month:'2027-01-01',requested_hour:9,requested_minutes:240,requested_days:24,care_need:'mobility'};assert.ok(sameMonthlyRequest(x,{...x}));assert.equal(sameMonthlyRequest({...x,requested_days:12},x),false);assert.equal(sameMonthlyRequest(null,x),false);});

import {careDestination} from '../lib/care-continuation.mjs';
import {readFileSync} from 'node:fs';
test('uncertain booking retries retain the resolved owned address and schedule',()=>{
 const address='83000000-0000-4000-8000-000000000007';
 const daily=new URL(careDestination({service:'elder-care',shift:'day',hours:'2',day:'2027-01-02',hour:'9',address}), 'https://local.invalid');
 const monthly=new URL(careDestination({plan:'elder-month',hours:'4',day:'2027-01-01',hour:'9',visits:'24',address}), 'https://local.invalid');
 for(const url of [daily,monthly]){assert.equal(url.searchParams.get('address'),address);assert.equal(url.searchParams.get('hour'),'9');}
 assert.equal(daily.searchParams.get('day'),'2027-01-02');assert.equal(monthly.searchParams.get('visits'),'24');
 for(const file of ['intake-actions.ts','operations-actions.ts']){
  const source=readFileSync(new URL('../app/account/'+file,import.meta.url),'utf8');
  assert.match(source,/const retryPath=careDestination\(\{[^\n]*address:address\.id/);
 }
});
