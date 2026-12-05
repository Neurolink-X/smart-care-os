import {readdirSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import ts from 'typescript';
import {coverageGroups,endpointInventory} from '../lib/coverage-inventory.mjs';
const files=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]);
const parse=p=>ts.createSourceFile(p,readFileSync(p,'utf8'),ts.ScriptTarget.Latest,true,p.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
const exported=(node)=>node.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword);
const functions=source=>source.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name&&exported(n)).map(n=>n.name.text).sort();
const routeOf=p=>p.slice(3,-9)||'/';
const sorted=x=>[...x].sort();
const same=(a,b)=>JSON.stringify(sorted(a))===JSON.stringify(sorted(b));
export function auditCoverage(){
 const errors=[],sources=files('app').filter(p=>/\.(tsx?|jsx?)$/.test(p)),pages=sources.filter(p=>p.endsWith('/page.tsx')).map(routeOf),endpoints=sources.filter(p=>p.endsWith('/route.ts')),groups=Object.values(coverageGroups);
 const declaredPages=groups.flatMap(g=>g.routes),actionEntries=groups.flatMap(g=>Object.entries(g.actions));
 if(!same(pages,declaredPages))errors.push('Page inventory mismatch: '+JSON.stringify({missing:pages.filter(x=>!declaredPages.includes(x)),stale:declaredPages.filter(x=>!pages.includes(x)),duplicates:declaredPages.filter((x,i)=>declaredPages.indexOf(x)!==i)}));
 if(!same(endpoints,Object.keys(endpointInventory)))errors.push('HTTP endpoint inventory mismatch');
 const actionFiles=sources.filter(p=>{const first=parse(p).statements[0];return first&&ts.isExpressionStatement(first)&&ts.isStringLiteral(first.expression)&&first.expression.text==='use server';});
 if(!same(actionFiles,actionEntries.map(([p])=>p)))errors.push('Server action source inventory mismatch: '+JSON.stringify({missing:actionFiles.filter(x=>!actionEntries.some(([p])=>p===x)),stale:actionEntries.map(([p])=>p).filter(x=>!actionFiles.includes(x))}));
 const actions=[];
 for(const [path,names] of actionEntries){if(!existsSync(path)){errors.push('Missing action '+path);continue;}const actual=functions(parse(path));if(!same(actual,names))errors.push(path+' action inventory mismatch: '+actual.join(','));actions.push(...names.map(name=>({path,name})));}
 for(const [path,entry] of Object.entries(endpointInventory)){if(!existsSync(path)){errors.push('Missing endpoint '+path);continue;}const actual=functions(parse(path)).filter(n=>['GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS'].includes(n));if(!same(actual,entry.methods))errors.push(path+' HTTP method mismatch');if(!existsSync(entry.test)||!entry.positive||!entry.negative)errors.push(path+' missing test contract');}
 for(const group of groups)for(const p of group.tests)if(!existsSync(p))errors.push('Missing test '+p);
 const controls=[];
 for(const path of sources.filter(p=>p.endsWith('.tsx'))){const source=parse(path);function visit(n){if(ts.isJsxOpeningElement(n)||ts.isJsxSelfClosingElement(n)){const tag=n.tagName.getText(source);if(['form','Form','button','PendingSubmit','input','select','textarea'].includes(tag)){const attrs={};for(const attr of n.attributes.properties)if(ts.isJsxAttribute(attr)&&['action','formAction','onSubmit','onClick','name','type'].includes(attr.name.getText(source)))attrs[attr.name.getText(source)]=attr.initializer?.getText(source)??true;controls.push({path,line:source.getLineAndCharacterOfPosition(n.getStart(source)).line+1,tag,...attrs});}}ts.forEachChild(n,visit);}visit(source);}
 return {errors,pages:sorted(pages),endpoints:sorted(endpoints),actions,controls,groups:Object.entries(coverageGroups).map(([id,g])=>({id,purpose:g.purpose,staging:g.staging,tests:g.tests}))};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const report=auditCoverage();console.log(JSON.stringify(report,null,2));if(report.errors.length)process.exitCode=1;}
