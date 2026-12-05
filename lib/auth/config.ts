export function careAuthConfig() {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if(process.env.CARE_ACCOUNTS_ENABLED!=='true'||!url||!key)return null;
  try { if(new URL(url).protocol!=='https:')return null; } catch{return null;}
  return {url,key};
}
