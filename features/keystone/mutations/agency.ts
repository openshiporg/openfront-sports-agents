import {permissions} from '../access';
import {receiptFx} from '../lib/fx';
import {invoiceTermsDays,dueFrom} from '../lib/paymentTerms';
import {command,audit,transition,humanCode,authorizeAthlete} from '../lib/agencyCommand';
import {applyInvoiceReceipt} from '../lib/invoiceReceipt';
import {consumeManagerApproval} from '../utils/managerApproval';
import {paymentDates} from '../lib/terms';
import {commission,allocateCommission,installmentAmounts,trustBalance,exactReversal} from '../lib/commission';
import {DomainError} from '../lib/errors';
import {assertTransition} from '../lib/stateMachines';
import {cancelPayment} from '../utils/paymentProviderAdapter';
// A card payment closed here because the invoice was voided or paid another way is also cancelled at the provider,
// so a payment form the client still has open cannot take the money. Best effort: the local record is already closed.
async function cancelOpenCardPayments(c:any,invoiceId:string,result:any){
 const rows=await c.prisma.payment.findMany({where:{orderId:invoiceId,status:'cancelled',providerPaymentId:{not:''},errorMessage:{in:['Invoice voided before this card payment finished','Invoice paid in full by another receipt']}},include:{paymentProvider:true}});
 for(const p of rows){
  try{const r:any=await cancelPayment({provider:p.paymentProvider,paymentId:p.providerPaymentId,idempotencyKey:'cancel:'+p.id});
   if(r?.status==='succeeded')await c.prisma.payment.updateMany({where:{id:p.id,status:'cancelled'},data:{status:'unknown',errorMessage:'Captured by the provider after the invoice was closed; refund it from the card processor'}});}
  catch(e:any){console.error('[agency] could not cancel card payment '+p.id+': '+(e?.message||e));}
 }
 return result;
}

async function locate(context:any,model:string,id:string,include:any={}){if(!context.session)throw new DomainError('Not authorized');const row=await context.prisma[model].findUnique({where:{id},include});if(!row)throw new DomainError('Record not found');return row;}
export const agencyMutations = {
 async draftRepresentationAgreement(_:unknown,a:any,c:any){return command(c,'canManageContracts',a.athleteId,'draftRepresentationAgreement',a,async tx=>{
 const agency=await tx.agency.findFirst({orderBy:{createdAt:'asc'}});if(!agency)throw new DomainError('Agency settings required');
 {const ath=await tx.athlete.findUnique({where:{id:a.athleteId},select:{status:true}});if(ath?.status==='lost')throw new DomainError('This prospect is marked lost. Reopen the prospect before drafting an agreement');}
 if(!Number.isSafeInteger(a.capBps)||a.capBps<0||a.capBps>10000)throw new DomainError('Union cap must be between 0 and 10000 basis points');
 for(const rate of [agency.defaultPlayingCommissionBps,agency.defaultEndorsementCommissionBps])if(!Number.isSafeInteger(rate)||rate<0||rate>10000)throw new DomainError('Invalid agency default rate');
 if(agency.defaultPlayingCommissionBps>a.capBps)throw new DomainError('Agency playing rate exceeds union cap; update settings or cap');
 if(await tx.representationAgreement.findFirst({where:{athleteId:a.athleteId,status:{in:['draft','sent','signed','filed_with_union','active']}}}))throw new DomainError('Open representation agreement already exists');
 const result=await tx.representationAgreement.create({data:{athleteId:a.athleteId,agentId:c.session.itemId,scope:'both',status:'draft',playingCommissionBps:agency.defaultPlayingCommissionBps,marketingCommissionBps:agency.defaultEndorsementCommissionBps,capBps:a.capBps,effectiveAt:new Date()}});
 await audit(tx,c,'agreement.drafted','RepresentationAgreement',result.id,null,result,a.idempotencyKey);return result;
 });},
 async signRepresentationAgreement(_:unknown,a:any,c:any){const row=await locate(c,'representationAgreement',a.agreementId);return command(c,'canManageContracts',row.athleteId,'signRepresentationAgreement',a,async tx=>{
 const agreement=await tx.representationAgreement.findUnique({where:{id:row.id}});
 if(agreement.playingCommissionBps>agreement.capBps)throw new DomainError('Playing commission exceeds union cap');
 const scopes=agreement.scope==='both'?['playing','marketing','both']:[agreement.scope,'both'];
 if(await tx.representationAgreement.findFirst({where:{athleteId:row.athleteId,id:{not:row.id},scope:{in:scopes},status:{in:['signed','filed_with_union','active']}}}))throw new DomainError('Active representation agreement already exists');
 const signedNow=await transition(tx,c,'representationAgreement',row.id,['draft','sent'],'signed',a.idempotencyKey);
 const ath=await tx.athlete.findUnique({where:{id:row.athleteId},select:{status:true}});
 if(ath?.status==='former'){assertTransition('athlete','former','client');await tx.athlete.update({where:{id:row.athleteId},data:{status:'client'}});await audit(tx,c,'athlete.reengaged','Athlete',row.athleteId,{status:'former'},{status:'client',agreementId:row.id},a.idempotencyKey);}
 return signedNow;
 });},
 async recordContractSigned(_:unknown,a:any,c:any){const row=await locate(c,'playingContract',a.contractId);return command(c,'canManageContracts',row.athleteId,'recordContractSigned',a,async tx=>{
 const contract=await tx.playingContract.findUnique({where:{id:row.id},include:{representationAgreement:true}});const agreement=contract.representationAgreement;
 if(!agreement||agreement.athleteId!==row.athleteId||!['playing','both'].includes(agreement.scope)||!['signed','filed_with_union','active'].includes(agreement.status)||agreement.expiresAt&&agreement.expiresAt<new Date()||agreement.effectiveAt&&agreement.effectiveAt>new Date())throw new DomainError('Active playing representation required');
 if(agreement.playingCommissionBps>agreement.capBps)throw new DomainError('Union commission cap exceeded');
 return transition(tx,c,'playingContract',row.id,['negotiating'],'signed',a.idempotencyKey,{signedAt:new Date(),commissionBps:agreement.playingCommissionBps});
 });},
 async recordIncentiveEarned(_:unknown,a:any,c:any){const row=await locate(c,'incentive',a.incentiveId,{contract:true});return command(c,'canManageContracts',row.contract.athleteId,'recordIncentiveEarned',a,async tx=>{
 const incentive=await tx.incentive.findUnique({where:{id:row.id},include:{contract:true}});const contract=incentive.contract;
 if(!['signed','active'].includes(contract.status))throw new DomainError('Signed or active contract required');
 if(!a.evidence?.trim()||a.evidence.length>2000)throw new DomainError('Evidence between 1 and 2000 characters required');
 const dueAt=new Date(a.dueAt);if(!Number.isFinite(dueAt.getTime()))throw new DomainError('Valid payment due date required');
 if(!Number.isSafeInteger(incentive.amountCents)||incentive.amountCents<1||incentive.currencyCode!==contract.currencyCode)throw new DomainError('Positive incentive in contract currency required');
 const earned=await transition(tx,c,'incentive',row.id,['pending'],'earned',a.idempotencyKey,{earnedAt:new Date(),evidence:a.evidence.trim()});
 const payment=await tx.scheduledPayment.create({data:{sourceKey:'incentive:'+row.id,incentiveId:row.id,athleteId:contract.athleteId,dueAt,grossCents:incentive.amountCents,commissionBps:contract.commissionBps,currencyCode:contract.currencyCode,status:'scheduled'}});
 await audit(tx,c,'incentive.payment_scheduled','ScheduledPayment',payment.id,null,payment,a.idempotencyKey);return {incentive:earned,payment};
 });},
 async generatePaymentSchedule(_:unknown,a:any,c:any){if(Boolean(a.contractId)===Boolean(a.dealId))throw new DomainError('Choose contract or endorsement');const row=await locate(c,a.contractId?'playingContract':'endorsementDeal',a.contractId||a.dealId);return command(c,[a.contractId?'canManageContracts':'canManageEndorsements','canManageCommissions'],row.athleteId,'generatePaymentSchedule',a,async tx=>{
 const current=await tx[a.contractId?'playingContract':'endorsementDeal'].findUnique({where:{id:row.id}});if(!['signed','active'].includes(current.status))throw new DomainError('Signed source required');
 const periods=a.contractId?await tx.contractYear.findMany({where:{contractId:row.id}}):[{id:row.id,baseSalaryCents:current.totalValueCents,payPeriods:1,season:new Date(current.termStart||Date.now()).getUTCFullYear().toString()}];
 const rows:any[]=[];for(const year of periods){const amounts=installmentAmounts(a.contractId?year.baseSalaryCents+year.rosterBonusCents+year.workoutBonusCents:year.baseSalaryCents,year.payPeriods);for(let i=0;i<amounts.length;i++){
 const sourceKey=(a.contractId?'contract:':'deal:')+year.id+':'+i;const dueAt=a.contractId?((year.firstPaymentAt&&paymentDates(year.paySchedule,year.firstPaymentAt,amounts.length)[i])||new Date(Date.UTC(Number(year.season),10,1+i*7))):current.termStart||new Date();
 rows.push({sourceKey,athleteId:row.athleteId,...(a.contractId?{contractYearId:year.id}:{endorsementDealId:row.id}),dueAt,grossCents:amounts[i],commissionBps:current.commissionBps,currencyCode:current.currencyCode,status:'scheduled'});}}
 // Idempotent by source key: existing periods are skipped, never duplicated.
 const created=await tx.scheduledPayment.createMany({data:rows,skipDuplicates:true});const records={length:created.count};
 await audit(tx,c,'schedule.generated','Athlete',row.athleteId,null,{count:records.length},a.idempotencyKey);return {count:rows.length,created:records.length};
 });},
 async markPaymentReceived(_:unknown,a:any,c:any){const row=await locate(c,'scheduledPayment',a.scheduledPaymentId);return command(c,'canManageCommissions',row.athleteId,'markPaymentReceived',a,async tx=>{
 const payment=await tx.scheduledPayment.findUnique({where:{id:row.id}});const math=commission(payment.grossCents,payment.commissionBps);
 const agencyRow=await tx.agency.findFirst({orderBy:{createdAt:'asc'},select:{currencyCode:true}});const fx=receiptFx(payment.currencyCode,agencyRow?.currencyCode||'USD',math.commissionCents,a.fxRate);
 const updated=await transition(tx,c,'scheduledPayment',row.id,['scheduled','late'],'received',a.idempotencyKey,{receivedAt:new Date(),...math,fxRateMicros:BigInt(fx.fxRateMicros),baseCurrencyCode:fx.baseCurrencyCode,baseCommissionCents:BigInt(fx.baseCommissionCents)});
 const priorAccruals=await tx.commissionLedgerEntry.count({where:{scheduledPaymentId:row.id,entryType:'accrual'}});
 await tx.commissionLedgerEntry.create({data:{entryKey:priorAccruals?'accrual:'+row.id+':'+priorAccruals:'accrual:'+row.id,athleteId:row.athleteId,scheduledPaymentId:row.id,entryType:'accrual',amountCents:BigInt(math.commissionCents),reason:'Athlete payment received',preparedById:c.session.itemId,occurredAt:new Date(),currencyCode:payment.currencyCode}});
 return updated;
 });},
 async draftCommissionInvoice(_:unknown,a:any,c:any){return command(c,'canManageCommissions',a.athleteId,'draftCommissionInvoice',a,async tx=>{
 if(!a.scheduledPaymentIds?.length||new Set(a.scheduledPaymentIds).size!==a.scheduledPaymentIds.length)throw new DomainError('Unique scheduled payments required');
 const rows=await tx.scheduledPayment.findMany({where:{id:{in:a.scheduledPaymentIds},athleteId:a.athleteId,status:'received',invoiceId:null},include:{endorsementDeal:{select:{paymentTermsDays:true}},contractYear:{select:{contract:{select:{paymentTermsDays:true}}}},incentive:{select:{contract:{select:{paymentTermsDays:true}}}}}});if(rows.length!==a.scheduledPaymentIds.length||new Set(rows.map((r:any)=>r.currencyCode)).size!==1)throw new DomainError('Received uninvoiced payments in one currency required');
 const invoice=await tx.commissionInvoice.create({data:{athleteId:a.athleteId,number:humanCode('INV'),totalCents:rows.reduce((n:number,r:any)=>n+r.commissionCents,0),currencyCode:rows[0].currencyCode,status:'draft',issuedAt:new Date(),dueAt:dueFrom(new Date(),invoiceTermsDays(rows.map((r:any)=>r.endorsementDeal?r.endorsementDeal.paymentTermsDays:(r.contractYear?.contract??r.incentive?.contract)?.paymentTermsDays)))}});
 for(const row of rows){await tx.commissionInvoiceLine.create({data:{invoiceId:invoice.id,scheduledPaymentId:row.id,description:'Commission on payment due '+new Date(row.dueAt).toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}),grossCents:row.grossCents,commissionBps:row.commissionBps,commissionCents:row.commissionCents,unitPriceCents:row.commissionCents,quantity:1,currencyCode:row.currencyCode}});await tx.scheduledPayment.update({where:{id:row.id},data:{invoiceId:invoice.id}});}
 await audit(tx,c,'invoice.created','CommissionInvoice',invoice.id,null,invoice,a.idempotencyKey);return invoice;
 });},
 async voidCommissionInvoice(_:unknown,a:any,c:any){const row=await locate(c,'commissionInvoice',a.invoiceId);return cancelOpenCardPayments(c,row.id,await command(c,'canManageCommissions',row.athleteId,'voidCommissionInvoice',a,async tx=>{
 const inv=await tx.commissionInvoice.findUnique({where:{id:row.id}});if(inv.paidCents>0)throw new DomainError('Reverse payments before voiding a paid invoice');if(!a.reason?.trim())throw new DomainError('Void reason required');
 for(const t of await tx.clientTrustEntry.findMany({where:{invoiceId:row.id,entryType:'commission_transfer'},select:{id:true}}))if(!await tx.clientTrustEntry.findUnique({where:{reversalKey:t.id}}))throw new DomainError('Client trust money was already moved against this invoice. Reverse the trust transfer first');
 const result=await transition(tx,c,'commissionInvoice',row.id,['draft','sent'],'void',a.idempotencyKey);
 await tx.scheduledPayment.updateMany({where:{invoiceId:row.id},data:{invoiceId:null}});
 await tx.payment.updateMany({where:{orderId:row.id,status:{in:['pending','processing','authorized']}},data:{status:'cancelled',errorMessage:'Invoice voided before this card payment finished'}});
 return result;
 }));},
 async sendCommissionInvoice(_:unknown,a:any,c:any){const row=await locate(c,'commissionInvoice',a.invoiceId);return command(c,'canManageCommissions',row.athleteId,'sendCommissionInvoice',a,async tx=>transition(tx,c,'commissionInvoice',row.id,['draft'],'sent',a.idempotencyKey));},
 async recordInvoicePayment(_:unknown,a:any,c:any){const row=await locate(c,'commissionInvoice',a.invoiceId);return cancelOpenCardPayments(c,row.id,await command(c,'canManageCommissions',row.athleteId,'recordInvoicePayment',a,async tx=>{
 const done=await applyInvoiceReceipt(tx,c,row.id,a.amountCents,a.reference,'receipt:'+a.idempotencyKey,a.idempotencyKey);
 if(done.status==='paid')await tx.payment.updateMany({where:{orderId:row.id,status:{in:['pending','processing','authorized']}},data:{status:'cancelled',errorMessage:'Invoice paid in full by another receipt'}});
 return done;
 }));},
 async reverseLedgerEntry(_:unknown,a:any,c:any){const row=await locate(c,'commissionLedgerEntry',a.entryId);return command(c,'canManageCommissions',row.athleteId,'reverseLedgerEntry',a,async tx=>{
 const original=await tx.commissionLedgerEntry.findUnique({where:{id:row.id}});const reversed=await tx.commissionLedgerEntry.findUnique({where:{reversalKey:row.id}});if(!a.reason?.trim())throw new DomainError('Reversal reason required');if(await tx.commissionLedgerEntry.findFirst({where:{reversesId:row.id,entryType:'reversal'}}))throw new DomainError('Entry already has refund or reversal postings');
 const amount=exactReversal(original.amountCents,original.entryType==='reversal',Boolean(reversed));if(original.entryType==='accrual'&&original.scheduledPaymentId&&(await tx.scheduledPayment.findUnique({where:{id:original.scheduledPaymentId}})).invoiceId)throw new DomainError('Void the invoice before reversing its accrual');
 const reverseOne=(e:any,amt:bigint)=>tx.commissionLedgerEntry.create({data:{entryKey:'reversal:'+e.id,reversalKey:e.id,reversesId:e.id,athleteId:e.athleteId,invoiceId:e.invoiceId,scheduledPaymentId:e.scheduledPaymentId,payeeUserId:e.payeeUserId,entryType:'reversal',amountCents:amt,reason:a.reason,preparedById:c.session.itemId,occurredAt:new Date(),currencyCode:e.currencyCode}});
 if(original.entryType==='receipt'&&original.invoiceId){const cur=await tx.commissionInvoice.findUnique({where:{id:original.invoiceId}});if(!['paid','partially_paid'].includes(cur.status))throw new DomainError('This receipt belongs to an invoice that is '+cur.status.replaceAll('_',' ')+'; it can no longer be reversed');}
 if(!['accrual','receipt'].includes(original.entryType))throw new DomainError('Only an accrual or a receipt can be reversed here');
 if(original.entryKey.startsWith('receipt:payment:'))throw new DomainError('This receipt is a card payment. Refund the card payment instead so the money goes back to the card');
 const result=await reverseOne(original,amount);
 if(original.entryType==='accrual'&&original.scheduledPaymentId){const sp=await tx.scheduledPayment.findUnique({where:{id:original.scheduledPaymentId}});if(sp?.status==='received'){assertTransition('scheduledPayment','received','scheduled');await tx.scheduledPayment.update({where:{id:sp.id},data:{status:'scheduled',receivedAt:null}});}}
 if(original.entryType==='receipt'&&original.invoiceId){const inv=await tx.commissionInvoice.findUnique({where:{id:original.invoiceId}});const paid=Math.max(0,inv.paidCents+Number(original.amountCents));const next=paid===0?'sent':'partially_paid';assertTransition('commissionInvoice',inv.status,next);await tx.commissionInvoice.update({where:{id:inv.id},data:{paidCents:paid,status:next}});
 for(const split of await tx.commissionLedgerEntry.findMany({where:{entryType:'split_to_agent',entryKey:{startsWith:'split:'+original.id+':'}}}))await reverseOne(split,exactReversal(split.amountCents,false,false));}
 await audit(tx,c,'ledger.reversed','CommissionLedgerEntry',result.id,original,result,a.idempotencyKey);return result;
 });},
 async postTrustEntry(_:unknown,a:any,c:any){const row=await locate(c,'clientTrustAccount',a.accountId);return command(c,'canManageTrust',row.athleteId,'postTrustEntry',a,async tx=>{
 if(!Number.isSafeInteger(a.amountCents)||a.amountCents<1||!a.reference?.trim()||!['deposit','commission_transfer','disbursement_to_client','reversal'].includes(a.entryType))throw new DomainError('Invalid trust entry');
 let amount=BigInt(a.amountCents)*(a.entryType==='deposit'?BigInt(1):-BigInt(1));let reversalKey=null;
 if(a.entryType==='reversal'){const original=await tx.clientTrustEntry.findUnique({where:{id:a.reversesId}});if(!original||original.accountId!==row.id)throw new DomainError('Trust entry not found');amount=exactReversal(original.amountCents,original.entryType==='reversal',Boolean(await tx.clientTrustEntry.findUnique({where:{reversalKey:original.id}})));reversalKey=original.id;}
 if(a.entryType==='commission_transfer'){const invoice=await tx.commissionInvoice.findUnique({where:{id:a.invoiceId}});if(!invoice||invoice.athleteId!==row.athleteId||invoice.currencyCode!==row.currencyCode||!['sent','partially_paid'].includes(invoice.status))throw new DomainError('Sent athlete invoice required');const transfers=await tx.clientTrustEntry.aggregate({where:{invoiceId:invoice.id,entryType:'commission_transfer'},_sum:{amountCents:true}});if(-BigInt(transfers._sum.amountCents||0)+BigInt(a.amountCents)>BigInt(invoice.totalCents))throw new DomainError('Transfer exceeds invoice');}
 const sum=await tx.clientTrustEntry.aggregate({where:{accountId:row.id},_sum:{amountCents:true}});trustBalance(BigInt(sum._sum.amountCents||0),amount);
 const result=await tx.clientTrustEntry.create({data:{accountId:row.id,athleteId:row.athleteId,invoiceId:a.invoiceId||null,entryType:a.entryType,amountCents:amount,reference:a.reference,occurredAt:new Date(),currencyCode:row.currencyCode,reversalKey,reversesId:reversalKey}});await audit(tx,c,'trust.posted','ClientTrustEntry',result.id,null,result,a.idempotencyKey);return result;
 });},
 async moveRecruitingStage(_:unknown,a:any,c:any){return command(c,'canManageAthletes',a.athleteId,'moveRecruitingStage',a,async tx=>{
 const row=await tx.athlete.findUnique({where:{id:a.athleteId}});const stages=['identified','contacted','meeting','pitched','verbal','signed','lost'];if(!stages.includes(a.stage)||a.stage===row.recruitingStage)throw new DomainError('Invalid recruiting stage');if(a.stage==='lost')throw new DomainError('Use mark lost so a reason is recorded');if(a.stage==='signed')throw new DomainError('Use convert to client so the checklist runs');if(!['prospect','recruiting'].includes(row.status))throw new DomainError('Only prospects move through recruiting stages');if(row.contactAllowedFrom&&row.contactAllowedFrom>new Date()&&a.stage!=='lost')throw new DomainError('Contact window has not opened');const nextStatus=a.stage==='identified'?'prospect':'recruiting';if(nextStatus!==row.status)assertTransition('athlete',row.status,nextStatus);const swapped=await tx.athlete.updateMany({where:{id:row.id,status:row.status,recruitingStage:row.recruitingStage},data:{recruitingStage:a.stage,status:nextStatus}});if(swapped.count!==1)throw new DomainError('Record changed concurrently');const result=await tx.athlete.findUnique({where:{id:row.id}});await audit(tx,c,'recruiting.moved','Athlete',row.id,row,result,a.idempotencyKey);return result;
 });},

 async activateEndorsementDeal(_:unknown,a:any,c:any){const row=await locate(c,'endorsementDeal',a.dealId);
 const clash=async(db:any)=>row.termStart&&row.termEnd&&row.exclusivityCategory?db.endorsementDeal.findMany({where:{athleteId:row.athleteId,id:{not:row.id},exclusivityCategory:row.exclusivityCategory,status:{in:['signed','active']},termStart:{lte:row.termEnd},termEnd:{gte:row.termStart}},select:{id:true},take:20}):[];
 if(!a.approvalId){const hit=await clash(c.prisma);if(hit.length){await c.prisma.auditEvent.create({data:{actorId:c.session?.itemId,action:'deal.conflict_blocked',targetList:'EndorsementDeal',targetId:row.id,after:{category:row.exclusivityCategory,conflictingDealIds:hit.map((x:any)=>x.id)},reason:'Exclusivity conflict with an active deal',requestId:a.idempotencyKey}}).catch(()=>null);throw new DomainError('Exclusivity conflict with an active deal');}}
 return command(c,'canManageEndorsements',row.athleteId,'activateEndorsementDeal',a,async tx=>{const hit=await clash(tx);
 if(hit.length){if(!a.approvalId)throw new DomainError('Exclusivity conflict with an active deal');
  const ap=await tx.managerApproval.findUnique({where:{id:a.approvalId}});if(!ap||ap.actionType!=='exclusivity_override'||ap.targetId!==row.id)throw new DomainError('Approval does not match this request');
  await consumeManagerApproval(tx,{approvalId:a.approvalId,actorId:c.session.itemId,actionType:'exclusivity_override',targetId:row.id,reason:ap.reason,amountCents:null,entityType:'EndorsementDeal',entityId:row.id});
  await audit(tx,c,'deal.exclusivity_overridden','EndorsementDeal',row.id,null,{approvalId:a.approvalId,conflictingDealIds:hit.map((x:any)=>x.id)},a.idempotencyKey);}
 return transition(tx,c,'endorsementDeal',row.id,['prospect','negotiating','signed'],'active',a.idempotencyKey);});},
 async writeOffCommissionInvoice(_:unknown,a:any,c:any){const row=await locate(c,'commissionInvoice',a.invoiceId);return command(c,'canManageCommissions',row.athleteId,'writeOffCommissionInvoice',a,async tx=>{
 if(!a.reason?.trim())throw new DomainError('Write-off reason required');
 const inv=await tx.commissionInvoice.findUnique({where:{id:row.id}});const balance=inv.totalCents-inv.paidCents;
 if(!['sent','partially_paid'].includes(inv.status)||balance<1)throw new DomainError('Only an unpaid sent invoice can be written off');
 await consumeManagerApproval(tx,{approvalId:a.approvalId,actorId:c.session.itemId,actionType:'commission_writeoff',targetId:inv.id,reason:a.reason,amountCents:balance,entityType:'CommissionInvoice',entityId:inv.id});
 const result=await transition(tx,c,'commissionInvoice',inv.id,['sent','partially_paid'],'written_off',a.idempotencyKey);
 await tx.commissionLedgerEntry.create({data:{entryKey:'writeoff:'+inv.id,athleteId:inv.athleteId,invoiceId:inv.id,entryType:'write_off',amountCents:-BigInt(balance),reason:a.reason.trim(),preparedById:c.session.itemId,approvedById:(await tx.managerApproval.findUnique({where:{id:a.approvalId}})).approvedById,occurredAt:new Date(),currencyCode:inv.currencyCode}});
 return result;
 });},
 async generateAutoTasks(_:unknown,a:any,c:any){if(!c.session?.itemId||!permissions.canManageAthletes({session:c.session}))throw new DomainError('Not authorized');const db=c.prisma,now=Date.now(),day=86400000,out:any[]=[];
 const make=async(autoKey:string,title:string,dueAt:Date,extra:any,assigneeId?:string|null)=>{const was=await db.task.findUnique({where:{autoKey}});if(was){if(['completed','cancelled'].includes(was.status)&&was.dueAt&&dueAt&&new Date(was.dueAt).getTime()!==new Date(dueAt).getTime()){assertTransition('task',was.status,'open');out.push(await db.task.update({where:{id:was.id},data:{status:'open',dueAt}}));}return;}out.push(await db.task.create({data:{autoKey,title,dueAt,priority:'high',status:'open',...(assigneeId?{assigneeId}:{}),...extra}}));};
 // Status follows the calendar: lapsed certifications become expired, payments 30+ days past due become late (both were only ever set by the seed).
 assertTransition('agentCertification','active','expired');assertTransition('scheduledPayment','scheduled','late');
 await db.agentCertification.updateMany({where:{status:'active',expiresAt:{lt:new Date(now)}},data:{status:'expired'}});
 await db.scheduledPayment.updateMany({where:{status:'scheduled',invoiceId:null,dueAt:{lt:new Date(now-30*day)}},data:{status:'late'}});
 for(const x of await db.agentCertification.findMany({where:{status:{in:['active','expired']},expiresAt:{lte:new Date(now+60*day)}},take:200}))await make('cert:'+x.id,'Renew agent certification',x.expiresAt,{},x.userId);
 for(const x of await db.representationAgreement.findMany({where:{status:{in:['signed','filed_with_union','active']},expiresAt:{lte:new Date(now+90*day)}},include:{athlete:true},take:200}))await make('agreement:'+x.id,'Agreement expiring',x.expiresAt,{athleteId:x.athleteId},x.athlete?.leadAgentId);
 for(const x of await db.deliverable.findMany({where:{status:'scheduled',dueAt:{lte:new Date(now+7*day)}},include:{deal:true},take:200}))await make('deliverable:'+x.id,'Deliverable due',x.dueAt,{athleteId:x.deal?.athleteId,dealId:x.dealId},x.deal?.ownerId);
 for(const x of await db.scheduledPayment.findMany({where:{status:{in:['scheduled','late']},dueAt:{lt:new Date(now)}},include:{athlete:true},take:200}))await make('payment:'+x.id,'Overdue payment follow-up',x.dueAt,{athleteId:x.athleteId},x.athlete?.leadAgentId);
 return {created:out.length};},
 async completeDeliverable(_:unknown,a:any,c:any){const row=await locate(c,'deliverable',a.deliverableId,{deal:true});return command(c,'canManageEndorsements',row.deal.athleteId,'completeDeliverable',a,async tx=>{if(!a.proofLink?.startsWith('https://'))throw new DomainError('HTTPS proof required');const dl=await tx.endorsementDeal.findUnique({where:{id:row.dealId},select:{status:true}});if(!['signed','active'].includes(dl?.status))throw new DomainError('Only a signed or active deal has deliverables to complete');return transition(tx,c,'deliverable',row.id,['scheduled','missed'],'completed',a.idempotencyKey,{completedAt:new Date(),proofLink:a.proofLink});});},
};
export const agencyQueries={
 async checkEndorsementConflicts(_:unknown,a:any,c:any){return c.prisma.$transaction(async(tx:any)=>{await authorizeAthlete(tx,c,a.athleteId,'canManageEndorsements');const start=new Date(a.start),end=new Date(a.end);if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||end<start)throw new DomainError('Invalid term');return tx.endorsementDeal.findMany({where:{athleteId:a.athleteId,exclusivityCategory:a.category,status:{in:['signed','active']},termStart:{lte:end},termEnd:{gte:start}},select:{id:true,status:true,termStart:true,termEnd:true},take:100});});},
};
export const agencyTypeDefs = `
 scalar AgencyJSON
 extend type Query { checkEndorsementConflicts(athleteId:ID!,category:String!,start:String!,end:String!):AgencyJSON! }
 extend type Mutation {
 draftRepresentationAgreement(athleteId:ID!,capBps:Int!,idempotencyKey:String!):AgencyJSON!
 signRepresentationAgreement(agreementId:ID!,idempotencyKey:String!):AgencyJSON!
 recordContractSigned(contractId:ID!,idempotencyKey:String!):AgencyJSON!
 recordIncentiveEarned(incentiveId:ID!,evidence:String!,dueAt:String!,idempotencyKey:String!):AgencyJSON!
 generatePaymentSchedule(contractId:ID,dealId:ID,idempotencyKey:String!):AgencyJSON!
 markPaymentReceived(scheduledPaymentId:ID!,fxRate:String,idempotencyKey:String!):AgencyJSON!
 draftCommissionInvoice(athleteId:ID!,scheduledPaymentIds:[ID!]!,idempotencyKey:String!):AgencyJSON!
 sendCommissionInvoice(invoiceId:ID!,idempotencyKey:String!):AgencyJSON!
 voidCommissionInvoice(invoiceId:ID!,reason:String!,idempotencyKey:String!):AgencyJSON!
 recordInvoicePayment(invoiceId:ID!,amountCents:Int!,reference:String!,idempotencyKey:String!):AgencyJSON!
 reverseLedgerEntry(entryId:ID!,reason:String!,idempotencyKey:String!):AgencyJSON!
 postTrustEntry(accountId:ID!,entryType:String!,amountCents:Int!,reference:String!,invoiceId:ID,reversesId:ID,idempotencyKey:String!):AgencyJSON!
 moveRecruitingStage(athleteId:ID!,stage:String!,idempotencyKey:String!):AgencyJSON!
 completeDeliverable(deliverableId:ID!,proofLink:String!,idempotencyKey:String!):AgencyJSON!
 activateEndorsementDeal(dealId:ID!,approvalId:ID,idempotencyKey:String!):AgencyJSON!
 writeOffCommissionInvoice(invoiceId:ID!,reason:String!,approvalId:ID!,idempotencyKey:String!):AgencyJSON!
 requestManagerApproval(actionType:String!,targetId:String!,amountCents:Int,reason:String!):AgencyJSON!
 decideManagerApproval(approvalId:ID!,decision:String!):AgencyJSON!
 generateAutoTasks:AgencyJSON!
 }
`;
