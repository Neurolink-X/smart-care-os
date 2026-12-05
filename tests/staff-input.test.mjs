import test from 'node:test';import assert from 'node:assert/strict';
import {staffReviewInput,reservationInput} from '../lib/staff-input.mjs';
const id='beaa7ff2-9d21-4ec8-bc4b-0ad12d201f90',now=Date.parse('2026-12-05');
const review={caregiver:id,service:'baby-care',decision:'approved',checks:true,expiry:'2027-01-01'};
test('approval requires checks and valid expiry',()=>{assert.ok(staffReviewInput(review,now));assert.equal(staffReviewInput({...review,checks:false},now),null);assert.equal(staffReviewInput({...review,expiry:'2020-01-01'},now),null);});
test('clinical approval requires license',()=>{assert.equal(staffReviewInput({...review,service:'home-nursing'},now),null);assert.ok(staffReviewInput({...review,service:'home-nursing',license:true,licenseExpiry:'2027-01-01'},now));});
test('rejection cannot grant credentials',()=>{const v=staffReviewInput({...review,decision:'rejected'},now);assert.equal(v.checks,false);assert.equal(v.expiry,null);});
test('reservation requires bounded future shift',()=>{const v={request:id,start:'2026-12-06T00:00:00Z',end:'2026-12-06T08:00:00Z'};assert.ok(reservationInput(v,now));assert.equal(reservationInput({...v,end:'2026-12-07'},now),null);assert.equal(reservationInput({...v,request:'invalid'},now),null);});
