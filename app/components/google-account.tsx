import {googleLogin} from '../login/actions';
import GoogleSubmit from './google-submit';
export default function GoogleAccount({next,enabled}:{next:string|null;enabled:boolean}){if(!enabled)return null;return <div className="google-account"><form className="google-account-form" action={googleLogin}>{next&&<input type="hidden" name="next" value={next}/>}<GoogleSubmit/></form><p className="google-account-divider"><span>or continue with email</span></p></div>;}
