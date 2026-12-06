export const selfRoles=['family','caregiver'];
export const staffRoles=['dispatcher','reviewer','admin','super_admin'];
export function emailInput(value){if(typeof value!=='string')return null;const email=value.trim();return email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)?email:null;}
export function newPassword(value,confirmation){return typeof value==='string'&&value.length>=8&&new TextEncoder().encode(value).length<=72&&value===confirmation?value:null;}
export function otpInput(value){return typeof value==='string'&&/^\d{6}$/.test(value)?value:null;}
export function requestedRole(value){return typeof value==='string'&&selfRoles.includes(value)?value:null;}
export function accountDestination(profile,aal){if(!profile||!profile.active)return '/auth/access';return '/account';}
export function brandedUrl(base,path){try{const u=new URL(base);const local=process.env.NODE_ENV==='development'&&process.env.DAYKIN_DISPOSABLE_LOCAL==='true'&&!process.env.VERCEL&&u.origin==='http://127.0.0.1:3116';if((u.protocol!=='https:'&&!local)||u.username||u.password||u.pathname!=='/'||u.search||u.hash||!['/auth/verify','/auth/reset'].includes(path))return null;return new URL(path,u.origin).toString();}catch{return null;}}

export function displayNameInput(value){if(typeof value!=='string')return null;const name=value.trim().replace(/\s+/gu,' ');return name.length>=2&&name.length<=120&&!/[\p{Cc}\p{Cf}]/u.test(name)?name:null;}
