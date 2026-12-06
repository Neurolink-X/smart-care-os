import {NextResponse} from 'next/server';
import {currentAccount} from '../../../../lib/auth/server';
export const dynamic='force-dynamic';
export async function GET(){
 const headers={'Cache-Control':'private, no-store, max-age=0','Vary':'Cookie'};
 try{
  const account=await currentAccount();
  return NextResponse.json({signedIn:!!account,customer:account?.profile.role==='family'},{headers});
 }catch{return NextResponse.json({signedIn:false,customer:false},{status:503,headers});}
}
