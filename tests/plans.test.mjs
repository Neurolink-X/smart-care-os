import test from 'node:test';
import assert from 'node:assert/strict';
import {availabilityPayload,planPayload,feedbackPayload,carePlans} from '../lib/plans.mjs';
const now=Date.parse('2026-12-05T00:00:00Z');
const shift={startsAt:'2026-12-06T00:00:00Z',endsAt:'2026-12-06T08:00:00Z',postalCode:'208001'};
test('valid shift and rejects excessively long or past shifts',()=>{assert.ok(availabilityPayload(shift,now));assert.equal(availabilityPayload({...shift,endsAt:'2026-12-07T00:00:00Z'},now),null);assert.equal(availabilityPayload(shift,now+3*86400000),null);});
test('monthly plans require valid PIN, guardian consent and non-emergency',()=>{assert.equal(carePlans.length,7);assert.ok(planPayload({planId:'recovery-month',postalCode:'208001',nonEmergency:true}));assert.ok(planPayload({planId:'elder-month',postalCode:'208001',nonEmergency:true}));assert.equal(planPayload({planId:'baby-month',postalCode:'208001',nonEmergency:true}),null);assert.equal(planPayload({planId:'elder-month',postalCode:'208001',nonEmergency:false}),null);});
test('feedback validates kind, category and rating',()=>{const requestId='beaa7ff2-9d21-4ec8-bc4b-0ad12d201f90';assert.ok(feedbackPayload({requestId,kind:'review',rating:5}));assert.equal(feedbackPayload({requestId,kind:'review',rating:6}),null);assert.ok(feedbackPayload({requestId,kind:'complaint',category:'safety'}));assert.equal(feedbackPayload({requestId,kind:'complaint',category:'unknown'}),null);});
