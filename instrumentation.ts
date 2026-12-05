import type {Instrumentation} from 'next';
import {safeEvent} from './lib/resilience.mjs';
export const onRequestError:Instrumentation.onRequestError=(_error,_request,context)=>{
 // Intentionally omit raw errors, request URLs, headers, cookies, body and identifiers.
 const category=context.routeType==='action'?'action':context.routeType==='route'?'route':'server';
 console.error(JSON.stringify(safeEvent('request_error',category)));
};
