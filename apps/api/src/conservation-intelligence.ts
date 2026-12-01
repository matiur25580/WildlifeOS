export function compareObservationWindows(current:number,previous:number){
 const safeCurrent=Math.max(0,Math.trunc(current)),safePrevious=Math.max(0,Math.trunc(previous));
 if(safePrevious===0)return {current:safeCurrent,previous:safePrevious,deltaPercent:null,trend:safeCurrent===0?"no_activity" as const:"no_baseline" as const};
 const deltaPercent=Math.round((safeCurrent-safePrevious)/safePrevious*100);
 return {current:safeCurrent,previous:safePrevious,deltaPercent,trend:deltaPercent>=20?"rising" as const:deltaPercent<=-20?"falling" as const:"stable" as const};
}
export const incidentTransitions:Record<string,string[]>={reported:["under_review"],under_review:["actioned","resolved"],actioned:["resolved"],resolved:["closed"],closed:[]};
export function canTransitionIncident(from:string,to:string){return incidentTransitions[from]?.includes(to)??false;}
