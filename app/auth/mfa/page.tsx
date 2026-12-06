import {redirect} from 'next/navigation';
// Legacy bookmark; account access still verifies identity and approved role.
export default function LegacyAuthenticator(){redirect('/auth/access');}
