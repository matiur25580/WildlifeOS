export const projectStatuses=["draft","active","on_hold","completed","cancelled"] as const;
export const restorationStatuses=["planned","in_progress","completed","cancelled"] as const;
export function canTransitionProject(from:string,to:string){const allowed:Record<string,string[]>={draft:["active","cancelled"],active:["on_hold","completed","cancelled"],on_hold:["active","cancelled"],completed:[],cancelled:[]};return allowed[from]?.includes(to)??false;}
export function canTransitionRestoration(from:string,to:string){const allowed:Record<string,string[]>={planned:["in_progress","cancelled"],in_progress:["completed","cancelled"],completed:[],cancelled:[]};return allowed[from]?.includes(to)??false;}
export function validateProjectBudget(approved:number,spent:number){return Number.isFinite(approved)&&Number.isFinite(spent)&&approved>=0&&spent>=0&&spent<=approved;}
