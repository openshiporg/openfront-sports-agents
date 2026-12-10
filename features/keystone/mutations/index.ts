import { mergeSchemas } from "@graphql-tools/schema";
import type { GraphQLSchema } from 'graphql';
import {userFacingAll} from '../lib/userFacing';
import redirectToInit from "./redirectToInit";
import {agencyTypeDefs,agencyMutations,agencyQueries} from './agency';
import {requestManagerApproval,decideManagerApproval} from '../utils/managerApproval';
import ensureOnboardingRecord from './ensureOnboardingRecord';
import updateActiveUser from './updateActiveUser';
import {refundTypeDefs,refundMutations} from './refunds';
import {crmTypeDefs,crmMutations} from './crm';
import {documentTypeDefs,documentMutations} from './documents';
import {termsTypeDefs,termsMutations} from './terms';
import {conversionTypeDefs,conversionQueries,conversionMutations} from './conversion';
import {lifecycleTypeDefs,lifecycleMutations} from './lifecycle';
import {closeOutTypeDefs,closeOutMutations,closeOutQueries} from './closeOut';
import {certificationTypeDefs,certificationMutations} from './certifications';
import {profileTypeDefs,profileMutations} from './profile';
import {directoryTypeDefs,directoryMutations} from './directory';
import {payoutTypeDefs,payoutQueries,payoutMutations,voidMutations,splitQueries,splitMutations} from './payouts';
import {dealScheduleTypeDefs,dealScheduleQueries,dealScheduleMutations} from './dealSchedule';
import {forecastTypeDefs,forecastQueries,forecastMutations} from './forecast';
import {agingTypeDefs,agingQueries,agingMutations} from './aging';
import {prospectTypeDefs,prospectMutations,lostMutations} from './prospects';
import {draftingTypeDefs,draftingMutations} from './drafting';
import {reconcileTypeDefs,reconcileQueries,reconcileMutations} from './reconcile';
import {portalTypeDefs,portalQueries,portalMutations} from './portal';
import {storeLogoTypeDefs,storeLogo} from './storeLogo';
import {trustReconTypeDefs,trustReconQueries,trustReconMutations} from './trustRecon';

const graphql = String.raw;

export function extendGraphqlSchema(baseSchema: GraphQLSchema) {
  return mergeSchemas({
    schemas: [baseSchema],
    typeDefs: graphql`
      type Query {
        redirectToInit: Boolean
      }
    ` + storeLogoTypeDefs + agencyTypeDefs + dealScheduleTypeDefs + forecastTypeDefs + refundTypeDefs + crmTypeDefs + documentTypeDefs + termsTypeDefs + reconcileTypeDefs + draftingTypeDefs + prospectTypeDefs + lifecycleTypeDefs + closeOutTypeDefs + agingTypeDefs + payoutTypeDefs + directoryTypeDefs + profileTypeDefs + certificationTypeDefs + conversionTypeDefs + portalTypeDefs + trustReconTypeDefs + `
      extend type Mutation { ensureOnboardingRecord(entity:String!,data:AgencyJSON!):AgencyJSON! updateActiveUser(data:AgencyJSON!):AgencyJSON! }
    `,
    resolvers: {
      Query: userFacingAll({ 
        redirectToInit, storeLogo, ...agencyQueries, ...portalQueries,...reconcileQueries,...conversionQueries,...agingQueries,...forecastQueries,...dealScheduleQueries,...payoutQueries,...splitQueries,...trustReconQueries,...closeOutQueries,
      }),
      Mutation: userFacingAll({...agencyMutations,...forecastMutations,...dealScheduleMutations,...refundMutations,...crmMutations,...documentMutations,...termsMutations,...reconcileMutations,...draftingMutations,...prospectMutations,...lifecycleMutations,...closeOutMutations,...agingMutations,...payoutMutations,...voidMutations,...splitMutations,...directoryMutations,...profileMutations,...certificationMutations,...conversionMutations,...lostMutations,...portalMutations,...trustReconMutations,ensureOnboardingRecord,updateActiveUser,requestManagerApproval,decideManagerApproval}),
    },
  });
}