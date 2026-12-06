import {googleLogin} from '../login/actions';
import PendingSubmit from './pending-submit';
export default function GoogleAccount({next,enabled}:{next:string|null;enabled:boolean}){if(!enabled)return null;return <form className="form" action={googleLogin}>{next&&<input type="hidden" name="next" value={next}/>}<PendingSubmit label="Continue with Google" pendingLabel="Opening Google…"/><p className="note">Or continue with your email and password.</p></form>;}
