import {DomainError} from './errors';
import {parseTermsDays} from './paymentTerms';
import {parseCurrency} from './fx';
/** Pure term rules shared by the draft editors, amendments and schedule generation. */
export const CONTRACT_TYPES=['rookie_scale','veteran','extension','two_way','minor_league','college_nil','other'];
export const DELIVERABLE_KINDS=['social_post','appearance','photo_shoot','commercial','autograph_session','other'];
export const PAY_SCHEDULES=['game_checks','semi_monthly','lump_sum'];
const int=(v:unknown,name:string,min=0,max=Number.MAX_SAFE_INTEGER)=>{const n=Number(v);if(!Number.isSafeInteger(n)||n<min||n>max)throw new DomainError(name+' must be a whole number between '+min+' and '+max);return n;};
export const parseDate=(v:unknown,name:string)=>{const d=new Date(String(v??''));if(!Number.isFinite(d.getTime()))throw new DomainError(name+' must be a valid date');return d;};

export function validateContractTerms(t:any){
  const contractType=String(t.contractType||'');if(!CONTRACT_TYPES.includes(contractType))throw new DomainError('Unknown contract type');
  const startSeason=String(t.startSeason||''),endSeason=String(t.endSeason||'');
  if(!/^\d{4}$/.test(startSeason)||!/^\d{4}$/.test(endSeason))throw new DomainError('Seasons must be four-digit years');
  if(Number(endSeason)<Number(startSeason)||Number(endSeason)-Number(startSeason)>14)throw new DomainError('End season must be within 15 seasons of the start');
  const totalValueCents=int(t.totalValueCents,'Total value'),guaranteedCents=int(t.guaranteedCents,'Guaranteed amount'),signingBonusCents=int(t.signingBonusCents,'Signing bonus');
  if(guaranteedCents>totalValueCents)throw new DomainError('Guaranteed amount cannot exceed total value');
  if(signingBonusCents>totalValueCents)throw new DomainError('Signing bonus cannot exceed total value');
  return {contractType,startSeason,endSeason,totalValueCents,guaranteedCents,signingBonusCents,paymentTermsDays:parseTermsDays(t.paymentTermsDays)};
}
export function validateContractYear(y:any,startSeason:string,endSeason:string){
  const season=String(y.season||'');if(!/^\d{4}$/.test(season)||Number(season)<Number(startSeason)||Number(season)>Number(endSeason))throw new DomainError('Season must fall within the contract seasons');
  const baseSalaryCents=int(y.baseSalaryCents,'Base salary'),rosterBonusCents=int(y.rosterBonusCents,'Roster bonus'),workoutBonusCents=int(y.workoutBonusCents,'Workout bonus'),guaranteedCents=int(y.guaranteedCents,'Guaranteed amount');
  if(guaranteedCents>baseSalaryCents+rosterBonusCents+workoutBonusCents)throw new DomainError('Guaranteed amount cannot exceed the year total');
  const paySchedule=String(y.paySchedule||'');if(!PAY_SCHEDULES.includes(paySchedule))throw new DomainError('Unknown pay schedule');
  const payPeriods=int(y.payPeriods,'Pay periods',1,366);if(paySchedule==='lump_sum'&&payPeriods!==1)throw new DomainError('A lump sum is one payment');
  const firstPaymentAt=y.firstPaymentAt?parseDate(y.firstPaymentAt,'First payment date'):null;
  if(firstPaymentAt&&Math.abs(firstPaymentAt.getUTCFullYear()-Number(season))>1)throw new DomainError('First payment must fall in the season year or the year after');
  return {season,baseSalaryCents,rosterBonusCents,workoutBonusCents,guaranteedCents,paySchedule,payPeriods,firstPaymentAt};
}
/** Due dates for one contract year. Weekly for game checks; semi-monthly snaps to the 1st and 15th. */
export function paymentDates(schedule:string,first:Date,periods:number):Date[]{
  if(!PAY_SCHEDULES.includes(schedule)||!Number.isInteger(periods)||periods<1||periods>366||!Number.isFinite(first.getTime()))throw new DomainError('Invalid payment schedule');
  if(schedule==='lump_sum')return [new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth(),first.getUTCDate()))];
  return Array.from({length:periods},(_,i)=>{
    if(schedule==='game_checks')return new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth(),first.getUTCDate()+7*i));
    const k=(first.getUTCDate()>=15?1:0)+i;return new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+Math.floor(k/2),k%2===0?1:15));
  });
}
/** Due dates for a contract year's instalments. With no first payment date set, the year starts on November 1 of its season and follows the chosen pay schedule. */
export function contractYearDueDates(year:{season:string;paySchedule:string;firstPaymentAt?:Date|null},count:number):Date[]{
  const first=year.firstPaymentAt||new Date(Date.UTC(Number(year.season),10,1));
  const dates=PAY_SCHEDULES.includes(year.paySchedule)&&Number.isFinite(first.getTime())?paymentDates(year.paySchedule,first,count):[];
  // A lump sum has one date; anything beyond what the schedule gives falls back to weekly from the first date.
  return Array.from({length:count},(_,i)=>dates[i]||new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth(),first.getUTCDate()+7*i)));
}
/** An incentive written into a contract draft: what triggers it, what it pays, and whether it is likely to be earned. */
export function validateIncentive(i:any){
  const description=String(i.description||'').trim();if(!description||description.length>300)throw new DomainError('Describe the incentive in 1 to 300 characters');
  return {description,amountCents:int(i.amountCents,'Incentive amount',1),likelyToBeEarned:Boolean(i.likelyToBeEarned)};
}
export function validateDealTerms(t:any){
  const termStart=parseDate(t.termStart,'Term start'),termEnd=parseDate(t.termEnd,'Term end');
  if(termEnd<=termStart)throw new DomainError('Term end must follow term start');
  const totalValueCents=int(t.totalValueCents,'Total value');
  return {termStart,termEnd,totalValueCents,paymentTermsDays:parseTermsDays(t.paymentTermsDays),currencyCode:t.currencyCode===undefined||t.currencyCode===null||String(t.currencyCode).trim()===''?undefined:parseCurrency(t.currencyCode,'USD'),exclusivityCategory:String(t.exclusivityCategory||'').trim().slice(0,100),territory:String(t.territory||'').trim().slice(0,100)};
}
export function validateDeliverable(d:any,termStart:Date|null,termEnd:Date|null){
  const kind=String(d.kind||'');if(!DELIVERABLE_KINDS.includes(kind))throw new DomainError('Unknown deliverable kind');
  const dueAt=parseDate(d.dueAt,'Due date');
  if(termStart&&dueAt<termStart||termEnd&&dueAt>termEnd)throw new DomainError('Deliverable must be due within the deal term');
  return {kind,dueAt,notes:String(d.notes||'').trim().slice(0,500)};
}
