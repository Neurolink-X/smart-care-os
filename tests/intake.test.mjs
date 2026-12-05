import test from 'node:test';
import assert from 'node:assert/strict';
import {requestPayload,applicationPayload,multiApplicationPayload,shortlist} from '../lib/intake.mjs';
const base={serviceId:'baby-care',postalCode:'208001',shift:'day',emergency:false,guardianConsent:true,idempotencyKey:'beaa7ff2-9d21-4ec8-bc4b-0ad12d201f90'};
test('request requires valid idempotency key and guardian approval',()=>{assert.equal(requestPayload(base).ok,true);assert.equal(requestPayload({...base,idempotencyKey:'bad'}).ok,false);assert.equal(requestPayload({...base,guardianConsent:false}).ok,false);});
test('client cannot inject confirmed status or identity',()=>{const r=requestPayload({...base,status:'confirmed',familyId:'another-user'});assert.equal(r.ok,true);assert.equal(Object.hasOwn(r.value,'status'),false);assert.equal(Object.hasOwn(r.value,'familyId'),false);});
test('application requires explicit acknowledgment and valid role',()=>{assert.equal(applicationPayload({serviceId:'baby-care',accuracyConfirmed:true}).ok,true);assert.equal(applicationPayload({serviceId:'admin',accuracyConfirmed:true}).ok,false);assert.equal(applicationPayload({serviceId:'elder-care'}).ok,false);});
test('application never returns caller approval flags',()=>{assert.deepEqual(applicationPayload({serviceId:'elder-care',accuracyConfirmed:true,status:'approved',identityVerified:true}).value,{serviceId:'elder-care'});});
const now=Date.parse('2026-12-05T00:00:00Z');
const provider={id:'a',active:true,identityVerified:true,backgroundVerified:true,available:true,safeguardingApproved:true,childSafeguardingVerified:true,credentials:['childcare'],verificationExpiresAt:'2027-01-01T00:00:00Z',servicePostalCodes:['208001']};
test('shortlist rejects unverified, out-of-area and duplicate providers',()=>assert.deepEqual(shortlist('baby-care','208001',[provider,provider,{...provider,id:'b',backgroundVerified:false},{...provider,id:'c',servicePostalCodes:['110001']}],now),['a']));
test('shortlist never substitutes clinical providers or expired verification',()=>{assert.deepEqual(shortlist('home-nursing','208001',[provider],now),[]);assert.deepEqual(shortlist('baby-care','208001',[{...provider,verificationExpiresAt:'2020-01-01'}],now),[]);});

test('multiple categories allowed; invalid categories rejected',()=>{assert.deepEqual(multiApplicationPayload({serviceIds:['baby-care','home-nursing','baby-care'],accuracyConfirmed:true,status:'approved'}).value,{serviceIds:['baby-care','home-nursing']});for(const serviceIds of [[],['admin'],['baby-care','unknown'],['baby-care',null]])assert.equal(multiApplicationPayload({serviceIds,accuracyConfirmed:true}).ok,false);assert.equal(multiApplicationPayload({serviceIds:['elder-care'],accuracyConfirmed:false}).ok,false);});
