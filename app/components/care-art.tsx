import 'server-only';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
const subjects:Record<string,string>={family:'Caregivers and a family at home','baby-care':'A caregiver playing with a young child','elder-care':'A caregiver accompanying an older adult','home-nursing':'A nurse assisting an older patient','recovery-care':'A caregiver supporting home recovery',physiotherapy:'A therapist guiding an assisted movement'};
export default function CareArt({id,hero=false,wide=false}:{id:string;hero?:boolean;wide?:boolean}){
 const subject=subjects[id];if(!subject)return null;
 const [small,large]=id==='family'?[640,1200]:[480,960];
 const folder='/images/care/';
 const low=folder+id+'-'+small+'.webp',high=folder+id+'-'+large+'.webp';
 const ready=[low,high].every(path=>existsSync(join(process.cwd(),'public',path.slice(1))));
 const className=(hero?'care-art care-art-hero':'care-art care-art-card')+(ready?' care-photo':'');
 const sizes=hero?'(max-width: 760px) calc(100vw - 32px), (max-width: 1280px) 52vw, 660px':wide?'(max-width: 760px) calc(100vw - 48px), (max-width: 1280px) 48vw, 620px':'(max-width: 360px) calc(100vw - 32px), (max-width: 760px) 48vw, (max-width: 1050px) 32vw, 300px';
 return <img className={className} src={ready?(hero||wide?high:low):folder+id+'.svg'} srcSet={ready?low+' '+small+'w, '+high+' '+large+'w':undefined} sizes={ready?sizes:undefined} alt={ready?subject:'Illustration: '+subject} width={ready?large:720} height={ready?(id==='family'?675:720):450} loading={hero?'eager':'lazy'} decoding="async" fetchPriority={hero?'high':'auto'}/>;
}
