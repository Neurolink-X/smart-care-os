import test from 'node:test';import assert from 'node:assert/strict';
import {renewalEligible,reminderStage,enrollmentAllowed} from '../lib/renewals.mjs';
const now=Date.parse('2026-12-05');
test('renewal only available for approved expiring or expired credentials',()=>{assert.equal(renewalEligible('approved','2026-12-20',null,now),true);assert.equal(renewalEligible('approved','2027-03-01',null,now),false);assert.equal(renewalEligible('revoked','2026-12-20',null,now),false);assert.equal(renewalEligible('approved','2027-03-01','2026-12-10',now),true);});
test('reminder stages use nearest threshold and avoid overdue monthly prompts',()=>{for(const [d,s] of [[31,null],[30,'30'],[8,'30'],[7,'7'],[1,'1'],[0,'expired'],[-3,'expired']])assert.equal(reminderStage(d),s);assert.equal(reminderStage(-1,true),null);assert.equal(reminderStage(7,true),'7');assert.equal(reminderStage(0,true),'1');});
test('initial MFA cannot replace existing verified or incomplete factors',()=>{assert.equal(enrollmentAllowed([]),true);assert.equal(enrollmentAllowed([{status:'verified'}]),false);assert.equal(enrollmentAllowed([{status:'unverified'}]),false);assert.equal(enrollmentAllowed(null),false);});
