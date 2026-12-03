export function summarizePostReleaseMonitoring(input:{releasedCases:number;observations:number;pendingReview:number;verified:number;followUpRequired:number;healthy:number;needsFollowUp:number;unobserved:number;deceased:number}){
 const n=(value:number)=>Math.max(0,Math.trunc(value));
 const observations=n(input.observations),pendingReview=Math.min(observations,n(input.pendingReview)),verified=Math.min(observations,n(input.verified)),followUpRequired=Math.min(observations,n(input.followUpRequired));
 return {releasedCases:n(input.releasedCases),observations,pendingReview,verified,followUpRequired,healthy:n(input.healthy),needsFollowUp:n(input.needsFollowUp),unobserved:n(input.unobserved),deceased:n(input.deceased),reviewed:Math.min(observations,verified+followUpRequired),coveragePercent:observations===0?null:Math.round(Math.min(observations,verified+followUpRequired)/observations*100)};
}
