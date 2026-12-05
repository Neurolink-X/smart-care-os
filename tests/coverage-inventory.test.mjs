import test from 'node:test';import assert from 'node:assert/strict';
import {auditCoverage} from '../scripts/quality-audit.mjs';
import {protectedRoutes} from '../lib/coverage-inventory.mjs';
test('every page, HTTP endpoint and exported server action is registered in feature inventory',()=>{const r=auditCoverage();assert.deepEqual(r.errors,[]);assert.ok(r.pages.length>=35);assert.ok(r.endpoints.length>=5);assert.ok(r.actions.length>=40);assert.ok(r.controls.some(x=>x.tag==='form'));assert.ok(r.controls.some(x=>x.tag==='button'));});
test('protected route coverage is derived from inventory rather than a hand-picked subset',()=>{const r=auditCoverage();assert.deepEqual(protectedRoutes,r.pages.filter(p=>p==='/account'||p.startsWith('/account/')).sort());});
