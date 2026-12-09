export type NoticeKind = "tender" | "auction" | "quotation" | "expression-of-interest" | "other";
export type Verification = "unverified" | "review-required" | "official";
export type Notice = { id:string; title:string; issuer:string; kind:NoticeKind; province?:string; district?:string; municipality?:string; category?:string[]; publishedAt?:string; deadline?:string; estimatedCostNpr?:number; bidSecurityNpr?:number; documentFeeNpr?:number; sourceId:string; sourceUrl:string; documentUrl?:string; summary?:string; verification:Verification; lastVerifiedAt?:string; };
export function normalizeNotice(input:Partial<Notice>):Notice {
 const required=["title","issuer","kind","sourceId","sourceUrl"] as const;
 for (const key of required) if (!input[key] || typeof input[key]!=="string") throw new Error("Missing required field: "+key);
 const url=new URL(input.sourceUrl!); if (!["https:","http:"].includes(url.protocol)) throw new Error("Invalid source URL");
 if (input.documentUrl) { const doc=new URL(input.documentUrl); if (!["https:","http:"].includes(doc.protocol)) throw new Error("Invalid document URL"); }
 const id=input.id?.trim() || input.sourceId+"-"+simpleHash(input.title!+"|"+input.issuer+"|"+input.sourceUrl);
 return {...input,id,verification:input.verification==="official"?"review-required":(input.verification||"unverified")} as Notice;
}
export function simpleHash(value:string){let h=2166136261;for(let i=0;i<value.length;i++){h^=value.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(16)}
export function matchesBusiness(notice:Notice){
 const text=[notice.title,notice.summary,...(notice.category||[])].join(" ").toLowerCase();
 const groups=[["cement","concrete","ready mix","construction material"],["steel","rebar","reinforcement","rod"],["paint","painting","colour","color"],["sanitary","bathroom","plumbing","pipe","fitting","tap","toilet","basin"],["hardware","electrical","building material","maintenance"]];
 return groups.filter(group=>group.some(word=>text.includes(word))).map(group=>group[0]);
}
