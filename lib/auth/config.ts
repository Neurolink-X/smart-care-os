export function careAuthConfig() {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if(process.env.CARE_ACCOUNTS_ENABLED!=='true'||!url||!key)return null;
  try { const local=process.env.NODE_ENV==='development'&&process.env.DAYKIN_DISPOSABLE_LOCAL==='true'&&!process.env.VERCEL&&url==='http://127.0.0.1:54321'; if(new URL(url).protocol!=='https:'&&!local)return null; } catch{return null;}
  return {url,key};
}
