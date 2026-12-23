const K="__users",ld=()=>JSON.parse(localStorage.getItem(K)||"{}"),sv=x=>localStorage.setItem(K,JSON.stringify(x));let cb;
const mk=e=>{const d=ld()[e];return d&&{uid:d.uid,email:e,displayName:d.n,emailVerified:true,async reload(){},async getIdToken(){window.__tok=(window.__tok||0)+1;this._f=true},async getIdTokenResult(){return{claims:{email_verified:!!this._f}}}}};
const set=u=>{window.__cur=u;u?localStorage.setItem("__c",u.email):localStorage.removeItem("__c");cb(u)};
export const getAuth=()=>({});export const onAuthStateChanged=(a,f)=>{cb=f;setTimeout(()=>{const c=localStorage.getItem("__c");set(c?mk(c):null)},10)};
export const signInWithEmailAndPassword=async(a,e)=>{const u=mk(e);if(!u)throw Object.assign(Error(),{code:"auth/invalid-credential"});set(u)};
export const createUserWithEmailAndPassword=async(a,e)=>{const d=ld();d[e]={uid:"u_"+e.split("@")[0],n:""};sv(d);const u=mk(e);set(u);return{user:u}};
export const updateProfile=async(u,o)=>{u.displayName=o.displayName;const d=ld();d[u.email].n=o.displayName;sv(d)};
export const sendEmailVerification=async()=>{},sendPasswordResetEmail=async()=>{};export const signOut=async()=>set(null);
