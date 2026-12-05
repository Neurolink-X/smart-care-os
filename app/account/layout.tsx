import Link from 'next/link';
import type {Metadata} from 'next';
import {Suspense,type ReactNode} from 'react';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../lib/auth/server';
import {staffRoles} from '../../lib/auth/input.mjs';
import {roleName} from '../../lib/workspace-dashboard.mjs';
import {workspaceLinks} from '../../lib/workspace.mjs';
import WorkspaceNav from '../components/workspace-nav';
import BookingStatusRefresh from '../components/booking-status-refresh';
import Brand from '../components/brand';
import {logout} from '../login/actions';
export const metadata:Metadata={robots:{index:false,follow:false}};
export default async function AccountLayout({children}:{children:ReactNode}){
 const a=await currentAccount();if(!a)redirect('/auth/access');
 if(!workspaceLinks(a.profile.role).length)redirect('/login?status=disabled');
 if(staffRoles.includes(a.profile.role)){const {data,error}=await a.client.auth.mfa.getAuthenticatorAssuranceLevel();if(error)throw Error('Verification unavailable');if(data?.currentLevel!=='aal2')redirect('/auth/mfa');}
 return <div className="workspace"><header className="workspace-header"><Brand/><div className="workspace-header-actions"><span className="workspace-role">{roleName[a.profile.role as keyof typeof roleName]}</span><Link className="workspace-notice" href="/account/notifications">Notifications</Link><BookingStatusRefresh/><form action={logout}><button className="workspace-signout">Sign out</button></form></div></header><div className="workspace-body"><Suspense fallback={<aside className="workspace-sidebar" aria-label="Loading navigation"/>}><WorkspaceNav role={a.profile.role}/></Suspense><div className="workspace-content">{children}</div></div></div>;
}
