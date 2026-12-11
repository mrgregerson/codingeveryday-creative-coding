export const PROTOCOL='ced-workspace-v1';
export const PARENT_ORIGIN='https://studio.codingeveryday.com';
export const LIVE_BROKER_ORIGIN='https://codingeveryday-interactive-studio.pages.dev';
export const allowedKind=k=>k==='app'||k==='web';
export const validNonce=n=>typeof n==='string'&&/^[0-9a-f]{32}$/.test(n);
export function validEnvelope(event,source,origin,nonce){
 const d=event.data;
 return event.source===source&&event.origin===origin&&d!==null&&typeof d==='object'&&d.protocol===PROTOCOL&&validNonce(nonce)&&d.nonce===nonce;
}
export function validBrokerOrigin(origin){
 return typeof origin==='string'&&/^https:\/\/(?:[a-z0-9-]+\.)?codingeveryday-interactive-studio\.pages\.dev$/.test(origin);
}
export const validRequestId=id=>Number.isSafeInteger(id)&&id>0;
