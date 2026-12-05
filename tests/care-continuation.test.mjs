import test from 'node:test';import assert from 'node:assert/strict';
import {careDestination,safeCareDestination,continuePath} from '../lib/care-continuation.mjs';
test('daily plans enter the real care request queue; monthly plans enter recurring quotes',()=>{assert.equal(careDestination({plan:'elder-night'}),'/account/new-request?service=elder-care&shift=night');assert.equal(careDestination({plan:'baby-month'}),'/account/plans?plan=baby-month');assert.equal(careDestination({service:'invalid'}),null);});
test('care continuation only accepts known internal care selections',()=>{for(const value of ['https://evil.test','//evil.test','/account/governance','/account/new-request?service=fake','/account/new-request?service=baby-care#other'])assert.equal(safeCareDestination(value),null);assert.equal(safeCareDestination('/account/new-request?service=baby-care&shift=night&secret=ignored'),'/account/new-request?service=baby-care&shift=night');assert.equal(continuePath('/login','//evil.test','invalid'),'/login?status=invalid');});

test('professional onboarding continuation is limited to the application route',()=>{assert.equal(safeCareDestination('/account/apply?role=super_admin'),'/account/apply');assert.equal(continuePath('/register','/account/apply'),'/register?next=%2Faccount%2Fapply');assert.equal(safeCareDestination('/account/apply/other'),null);});

test('monthly recovery continues to its own request',()=>{assert.equal(careDestination({plan:'recovery-month',hours:8}),'/account/plans?plan=recovery-month&hours=8');});
