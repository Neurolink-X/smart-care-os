// Indicative launch budgets, not provider rates or confirmed quotations.
// 24 daytime visits per month; only non-clinical childcare and senior assistance.
export const monthlyTiers=Object.freeze([
 Object.freeze({id:'essential',name:'Essential',hours:2,days:24,description:'Short daily routine support'}),
 Object.freeze({id:'comfort',name:'Comfort',hours:4,days:24,description:'Half-day support for regular routines'}),
 Object.freeze({id:'extended',name:'Extended',hours:8,days:24,description:'Longer daytime assistance with agreed breaks'})
]);
const budgets=Object.freeze({'baby-month':Object.freeze([6999,11999,18999]),'elder-month':Object.freeze([5999,10999,17999])});
export function monthlyBudgets(planId){
 if(!Object.hasOwn(budgets,planId))return [];
 return monthlyTiers.map((tier,i)=>({...tier,rupees:budgets[planId][i]}));
}
export function formatMonthlyBudget(amount){return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(amount);}
export const monthlyBudgetNote='Indicative daytime budget for 24 visits per month. Final quote depends on location, verified caregiver pay, hours, travel, taxes and care needs. Not a confirmed price or availability.';
