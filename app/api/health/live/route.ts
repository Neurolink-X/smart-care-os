export const dynamic='force-dynamic';
export function GET(){return Response.json({status:'ok',scope:'application'},{headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}
