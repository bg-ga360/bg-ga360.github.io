import {compile,allowed} from "/__rules.js";
const root=compile(await (await fetch("/firestore.rules")).text());
const KEY="__db";let L=[];const load=()=>JSON.parse(localStorage.getItem(KEY)||"{}");const save=d=>localStorage.setItem(KEY,JSON.stringify(d));
const clone=x=>JSON.parse(JSON.stringify(x));
const auth=()=>{const u=window.__cur;return u?{uid:u.uid,token:{email:u.email,email_verified:u.emailVerified}}:null};
export class Bytes{constructor(a){this._b=Array.from(a);this._n=a.length}static fromUint8Array(a){return new Bytes(a)}toUint8Array(){return new Uint8Array(this._b)}toJSON(){return{_n:this._n,_b:this._b}}}
const hyd=d=>{const o=clone(d);for(const k in o)if(o[k]&&o[k]._b)o[k]=new Bytes(o[k]._b);return o};
const deny=(op,p,c)=>{(window.__denied=window.__denied||[]).push(op+" "+p+" "+(c.err||""));return Object.assign(new Error("denied"),{code:"permission-denied"})};
const chk=(op,p,before,after)=>{const c={before,after:after||before,resource:before[p]?{data:before[p]}:null,request:{auth:auth(),resource:after?{data:after[p]}:null}};if(!allowed(root,op,p,c))throw deny(op,p,c)};
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>0,persistentMultipleTabManager=()=>0;export const terminate=async()=>{},clearIndexedDbPersistence=async()=>{};
let n=0;const rid=()=>{let s="";while(s.length<20)s+=Math.random().toString(36).slice(2);return s.slice(0,20)};
export const collection=(d,...p)=>({c:p.join("/")});
export const doc=(d,...p)=>d.c!==undefined?{p:d.c+"/"+(p[0]||rid()),get id(){return this.p.split("/").pop()}}:{p:p.join("/"),id:p.at(-1)};
export const where=(f,o,v)=>({f,o,v});export const limit=n=>({lim:n});export const query=(q,...w)=>({c:q.c,w:[...(q.w||[]),...w].filter(x=>!x.lim)});
export const deleteField=()=>({__del:1}),increment=x=>({__inc:x}),arrayUnion=(...x)=>({__au:x});
const apply=(old,d,merge)=>{const o=merge?clone(old||{}):{};for(const k in d){const v=d[k];if(v&&v.__del)delete o[k];else if(v&&v.__au)o[k]=[...(o[k]||[]),...clone(v.__au)];else if(v&&v.__inc)o[k]=(o[k]||0)+v.__inc;else if(merge===2&&v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length)o[k]=apply(o[k],v,2);else o[k]=clone(v)}return o};
const run=ops=>{const b=load(),a=clone(b);for(const o of ops){if(o.t==="d")delete a[o.p];else if(o.t==="u"){if(!a[o.p])throw Object.assign(Error("nf"),{code:"not-found"});a[o.p]=apply(a[o.p],o.d,1)}else a[o.p]=apply(a[o.p],o.d,o.m?2:0)}
  for(const o of ops)chk(o.t==="d"?"delete":b[o.p]?"update":"create",o.p,b,a);save(a);window.__w=(window.__w||0)+ops.length;setTimeout(()=>L.forEach(f=>f()),0)};
const snapD=(p,d)=>({id:p.split("/").pop(),ref:{p},exists:()=>!!d,data:()=>d?hyd(d):undefined,metadata:{fromCache:false}});
const list=q=>{const b=load(),k=q.c.split("/").length+1;const r=Object.keys(b).filter(p=>p.startsWith(q.c+"/")&&p.split("/").length===k&&(q.w||[]).every(w=>w.o==="=="?b[p][w.f]===w.v:w.o===">"?b[p][w.f]>w.v:w.o==="<="?b[p][w.f]<=w.v:w.o==="in"?w.v.includes(b[p][w.f]):(b[p][w.f]||[]).includes(w.v)));r.forEach(p=>chk("list",p,b));if(!r.length&&!auth())throw deny("list",q.c,{});const docs=r.map(p=>snapD(p,b[p]));return{docs,forEach:f=>docs.forEach(f)}};
export const getDoc=async r=>{const b=load();chk("get",r.p,b);return snapD(r.p,b[r.p])};export const getDocFromCache=async()=>{throw Error("nc")};export const getDocs=async q=>list(q);
export const setDoc=async(r,d,o)=>run([{t:"s",p:r.p,d,m:o?.merge}]);export const updateDoc=async(r,d)=>run([{t:"u",p:r.p,d}]);export const deleteDoc=async r=>run([{t:"d",p:r.p}]);
export const writeBatch=()=>{const o=[];return{set:(r,d,m)=>o.push({t:"s",p:r.p,d,m:m?.merge}),update:(r,d)=>o.push({t:"u",p:r.p,d}),delete:r=>o.push({t:"d",p:r.p}),commit:async()=>run(o)}};
export const onSnapshot=(q,ok,bad)=>{let last,prev=[],dead=false;const f=()=>{if(dead)return;try{if(q.p){const b=load();if(b[q.p]||!q.p.startsWith("users/"))chk("get",q.p,b);const j=JSON.stringify(b[q.p]);if(j!==last||last===undefined){last=j??null;ok(snapD(q.p,b[q.p]))}}else{const s=list(q),j=JSON.stringify(s.docs.map(d=>[d.id,d.data()]));if(j!==last){last=j;const ids=s.docs.map(d=>d.id),rm=prev.filter(x=>!ids.includes(x));prev=ids;ok({...s,docChanges:()=>rm.map(()=>({type:"removed"}))})}}}catch(e){dead=true;L=L.filter(x=>x!==f);bad?.(e)}};L.push(f);setTimeout(f,0);return()=>{dead=true;L=L.filter(x=>x!==f)}};
window.__fs={getDoc,getDocs,setDoc,updateDoc,deleteDoc,doc,collection,query,where,writeBatch,arrayUnion,load};
