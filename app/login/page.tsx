import {careAuthConfig} from '../../lib/auth/config';
import {login} from './actions';
export const dynamic='force-dynamic';
export default async function Login({searchParams}:{searchParams:Promise<{status?:string}>}){
  const {status}=await searchParams;
  return <main><section className="request"><div><a href="/">← Smart Care</a><h1>Welcome back</h1><p>Secure access for families and approved care teams.</p><a href="/register">Create account</a>{status==='pending_activation'&&<p role="status">Email confirmation received. Account activation is required before access.</p>}</div>{careAuthConfig()?<form className="form" action={login}><label>Email<input name="email" type="email" autoComplete="email" required maxLength={254}/></label><label>Password<input name="password" type="password" autoComplete="current-password" minLength={8} maxLength={128} required/></label>{status==='invalid'&&<p role="alert">Unable to sign in. Check your credentials and email confirmation.</p>}<button className="primary">Sign in</button></form>:<article><h2>Accounts not open yet</h2><p>Secure account access will open after verification of the dedicated care database.</p><a href="/">Explore care services</a></article>}</section></main>;
}
