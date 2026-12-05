const subjects:Record<string,string>={'family':'Illustration of a family with a caregiver','baby-care':'Illustration of a caregiver holding a baby','elder-care':'Illustration of a caregiver accompanying an older adult','home-nursing':'Illustration of a nurse assisting an older patient','recovery-care':'Illustration of a caregiver supporting home recovery','physiotherapy':'Illustration of a therapist guiding an assisted movement'};
export default function CareArt({id,hero=false}:{id:string;hero?:boolean}){
 const subject=subjects[id];if(!subject)return null;
 return <img className={hero?'care-art care-art-hero':'care-art care-art-card'} src={'/images/care/'+id+'.svg'} alt={subject} width={720} height={450} loading={hero?'eager':'lazy'} decoding="async" fetchPriority={hero?'high':'auto'}/>;
}
