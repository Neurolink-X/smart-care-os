import test from 'node:test';import assert from 'node:assert/strict';
import {moneyPaise,offerInput,responseInput} from '../lib/booking-input.mjs';
const id='beaa7ff2-9d21-4ec8-bc4b-0ad12d201f90';
test('money exact paise and no floating rounding',()=>{assert.equal(moneyPaise('100.01'),10001);assert.equal(moneyPaise('1.999'),null);assert.equal(moneyPaise('-1'),null);assert.equal(moneyPaise('0'),null);});
test('offer requires reviewed terms and pay not exceeding price',()=>{const v={request:id,price:'1500',pay:'1000',name:'Caregiver A',scope:'Agreed daily living support',reviewed:true};assert.ok(offerInput(v));assert.equal(offerInput({...v,pay:'2000'}),null);assert.equal(offerInput({...v,reviewed:false}),null);});
test('only allowed responses and valid ids',()=>{assert.ok(responseInput({offer:id,decision:'accept'}));assert.equal(responseInput({offer:id,decision:'confirm'}),null);assert.equal(responseInput({offer:'bad',decision:'cancel'}),null);});
