import {command,audit,transition} from '../lib/agencyCommand';
import {validateContractTerms,validateDealTerms} from '../lib/terms';
import {DomainError} from '../lib/errors';

/** Creation of the drafts that the term editors, signing and activation commands then carry forward. */
export const draftingMutations={
 async draftPlayingContract(_:unknown,a:any,c:any){
  return command(c,'canManageContracts',String(a.athleteId||''),'draftPlayingContract',a,async tx=>{
   const t=validateContractTerms(a);
   const team=await tx.team.findUnique({where:{id:String(a.teamId||'')}});if(!team)throw new DomainError('Team not found');
   const agency=await tx.agency.findFirst({orderBy:{createdAt:'asc'}});if(!agency)throw new DomainError('Agency settings required');
   const agreement=await tx.representationAgreement.findFirst({where:{athleteId:a.athleteId,status:{in:['signed','filed_with_union','active','sent','draft']},scope:{in:['playing','both']}},orderBy:{createdAt:'desc'}});
   const row=await tx.playingContract.create({data:{athleteId:a.athleteId,teamId:team.id,league:team.league||'',...t,status:'negotiating',currencyCode:'USD',commissionBps:agreement?.playingCommissionBps??agency.defaultPlayingCommissionBps,...(agreement?{representationAgreementId:agreement.id}:{})}});
   await audit(tx,c,'contract.drafted','PlayingContract',row.id,null,row,a.idempotencyKey);return row;});},
 async draftEndorsementDeal(_:unknown,a:any,c:any){
  return command(c,'canManageEndorsements',String(a.athleteId||''),'draftEndorsementDeal',a,async tx=>{
   const t=validateDealTerms(a);
   const brand=await tx.brand.findUnique({where:{id:String(a.brandId||'')}});if(!brand)throw new DomainError('Brand not found');
   const agency=await tx.agency.findFirst({orderBy:{createdAt:'asc'}});if(!agency)throw new DomainError('Agency settings required');
   const agreement=await tx.representationAgreement.findFirst({where:{athleteId:a.athleteId,status:{in:['signed','filed_with_union','active']},scope:{in:['marketing','both']}},orderBy:{createdAt:'desc'}});
   const row=await tx.endorsementDeal.create({data:{athleteId:a.athleteId,brandId:brand.id,ownerId:c.session.itemId,...t,status:'prospect',currencyCode:t.currencyCode??agency.currencyCode??'USD',commissionBps:agreement?.marketingCommissionBps??agency.defaultEndorsementCommissionBps}});
   await audit(tx,c,'deal.drafted','EndorsementDeal',row.id,null,row,a.idempotencyKey);return row;});},

 /** A draft that fell through before signing: the deal or contract is recorded as terminated with the reason. Nothing is owed on a draft, so there is nothing to waive. */
 async dropDraft(_:unknown,a:any,c:any){
  if(!c.session?.itemId)throw new DomainError('Not authorized');
  if(Boolean(a.contractId)===Boolean(a.dealId))throw new DomainError('Choose a contract or a deal');
  const model=a.contractId?'playingContract':'endorsementDeal',from=a.contractId?['negotiating']:['prospect','negotiating'];
  const row=await c.prisma[model].findUnique({where:{id:String(a.contractId||a.dealId)},select:{id:true,athleteId:true}});if(!row?.athleteId)throw new DomainError('Record not found');
  return command(c,a.contractId?'canManageContracts':'canManageEndorsements',row.athleteId,'dropDraft',a,async tx=>{
   const why=String(a.reason??'').trim();if(why.length<3||why.length>1000)throw new DomainError('A reason of 3 to 1000 characters is required');
   const cur=await tx[model].findUnique({where:{id:row.id},select:{status:true}});
   if(!from.includes(cur.status))throw new DomainError('Only a draft can be dropped. End a signed '+(a.contractId?'contract':'deal')+' instead');
   const done=await transition(tx,c,model,row.id,from,'terminated',a.idempotencyKey);
   await audit(tx,c,(a.contractId?'contract':'deal')+'.draft_dropped',a.contractId?'PlayingContract':'EndorsementDeal',row.id,{status:cur.status},{status:'terminated',reason:why},a.idempotencyKey);
   if(a.dealId)await tx.task.updateMany({where:{dealId:row.id,status:{in:['open','in_progress']}},data:{status:'cancelled'}});
   return done;});},
};
export const draftingTypeDefs=`
 extend type Mutation {
  draftPlayingContract(athleteId:ID!,teamId:ID!,contractType:String!,startSeason:String!,endSeason:String!,totalValueCents:Int!,guaranteedCents:Int!,signingBonusCents:Int!,paymentTermsDays:Int,idempotencyKey:String!):AgencyJSON!
  draftEndorsementDeal(athleteId:ID!,brandId:ID!,termStart:String!,termEnd:String!,totalValueCents:Int!,paymentTermsDays:Int,currencyCode:String,exclusivityCategory:String,territory:String,idempotencyKey:String!):AgencyJSON!
  dropDraft(contractId:ID,dealId:ID,reason:String!,idempotencyKey:String!):AgencyJSON!
 }`;
