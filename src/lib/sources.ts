export type SourceKind = "procurement" | "auction" | "oversight";
export type Source = { id:string; name:string; kind:SourceKind; url:string; scope:string; authority:string; access:"public-page"|"portal"; notes:string };
export const sources:Source[] = [
 {id:"ppmo-egp",name:"Nepal e-GP — Published Projects",kind:"procurement",url:"https://bolpatra.gov.np/",scope:"Federal, provincial and local public entities using the national e-GP system",authority:"Public Procurement Monitoring Office",access:"portal",notes:"Primary national procurement portal. Check published-project records and original bidding documents."},
 {id:"ppmo",name:"Public Procurement Monitoring Office",kind:"oversight",url:"https://ppmo.gov.np/",scope:"National procurement notices, rules, amendments and guidance",authority:"Government of Nepal — PPMO",access:"public-page",notes:"Use for procurement policy, notices and system announcements; not a substitute for the issuing entity's bid notice."},
 {id:"dmpc-auctions",name:"Department for Management of Proceeds of Crime — Notices",kind:"auction",url:"https://dmpc.moha.gov.np/en/page/notice",scope:"Auction and disposal notices published by this department",authority:"Ministry of Home Affairs",access:"public-page",notes:"One known auction publisher only; nationwide auction coverage requires adding and validating more issuer sources."}
];
