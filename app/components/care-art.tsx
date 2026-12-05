import 'server-only';
const subjects:Record<string,string>={family:'Caregivers and a family at home','baby-care':'A caregiver playing with a young child','elder-care':'A caregiver accompanying an older adult','home-nursing':'A nurse assisting an older patient','recovery-care':'A caregiver supporting home recovery',physiotherapy:'A therapist guiding an assisted movement'};
export default function CareArt({id,hero=false,wide=false,side=false}:{id:string;hero?:boolean;wide?:boolean;side?:boolean}){
 const subject=subjects[id];if(!subject)return null;
 const [small,large]=id==='family'?[640,1200]:[480,960];
 const folder='/images/care/';
 const low=folder+id+'-'+small+'.webp',high=folder+id+'-'+large+'.webp';
 // All responsive variants are checked by the release asset test. No runtime filesystem probe.
 const className=(hero?'care-art care-art-hero':'care-art care-art-card')+' care-photo';
 const sizes=side?'(max-width: 760px) calc(100vw - 32px), (max-width: 1280px) 44vw, 620px':hero?'(max-width: 760px) calc(100vw - 32px), (max-width: 1280px) 52vw, 660px':wide?'(max-width: 760px) calc(100vw - 48px), (max-width: 1280px) 48vw, 620px':'(max-width: 360px) calc(100vw - 32px), (max-width: 760px) 48vw, (max-width: 1050px) 32vw, 300px';
 return <img className={className} src={low} srcSet={low+' '+small+'w, '+high+' '+large+'w'} sizes={sizes} alt={subject} width={large} height={id==='family'?675:720} loading={hero?'eager':'lazy'} decoding="async" fetchPriority={hero?'high':'auto'}/>;
}
