import type {Instrumentation} from 'next';
import {safeEvent} from './lib/resilience.mjs';
export const onRequestError:Instrumentation.onRequestError=async (_error,_request,context)=>{
 // Intentionally omit raw errors, request URLs, headers, cookies, body and identifiers.
 const category=context.routeType==='action'?'action':context.routeType==='route'?'route':'server';
 if(process.env.NEXT_RUNTIME==='nodejs'){const {recordIncident}=await import('./lib/monitoring/server');await recordIncident('request_error',category);}else console.error(JSON.stringify(safeEvent('request_error',category)));
};
