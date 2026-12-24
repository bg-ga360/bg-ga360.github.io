// ตัวตีความ Firestore rules ขนาดเล็ก (สำหรับทดสอบเท่านั้น)
export function compile(src){
  src=src.replace(/\/\/.*$/gm,"");let i=0;const T=[];
  const re=/\s+|('(?:[^'])*')|(\d+)|([A-Za-z_]\w*)|(==|!=|<=|>=|&&|\|\||[-+<>!?:.,()\[\]{};=*\/$])/y;
  while(i<src.length){re.lastIndex=i;const m=re.exec(src);if(!m)throw Error("tok "+src.slice(i,i+30));i=re.lastIndex;if(m[1])T.push({s:m[1].slice(1,-1)});else if(m[2])T.push({n:+m[2]});else if(m[3])T.push({w:m[3]});else if(m[4])T.push({o:m[4]});}
  let p=0;const pk=()=>T[p]||{},is=o=>pk().o===o,isw=w=>pk().w===w,ex=o=>{if(!is(o))throw Error("want "+o+" got "+JSON.stringify(T.slice(p,p+5)));p++};
  const tern=()=>{const c=or();if(is("?")){p++;const a=tern();ex(":");const b=tern();return{k:"?",c,a,b}}return c};
  const or=()=>{let l=and();while(is("||")){p++;l={k:"||",l,r:and()}}return l};
  const and=()=>{let l=cmp();while(is("&&")){p++;l={k:"&&",l,r:cmp()}}return l};
  const add=()=>{let l=un();while(is("+")){p++;l={k:"+",l,r:un()}}return l};
  const cmp=()=>{let l=add();while(["==","!=","<","<=",">",">="].includes(pk().o)||isw("in")||isw("is")){const o=pk().o||pk().w;p++;l=o==="is"?{k:"is",l,t:T[p++].w}:{k:"cmp",o,l,r:add()}}return l};
  const un=()=>{if(is("!")){p++;return{k:"!",e:un()}}return post()};
  const path=()=>{const a=[];while(is("/")){p++;if(is("$")){p++;ex("(");a.push(tern());ex(")")}else a.push({k:"v",v:T[p++].w})}return{k:"path",a}};
  const args=()=>{const a=[];ex("(");while(!is(")")){a.push(is("/")?path():tern());if(is(","))p++}ex(")");return a};
  const post=()=>{let e=prim();for(;;){if(is(".")){p++;const n=T[p++].w;e=is("(")?{k:"m",e,n,a:args()}:{k:".",e,n}}else if(is("[")){p++;const x=tern();if(is(":")){p++;const y=tern();ex("]");e={k:"[:]",e,x,y}}else{ex("]");e={k:"[]",e,x}}}else return e}};
  const prim=()=>{const t=T[p++];if("s"in t)return{k:"v",v:t.s};if("n"in t)return{k:"v",v:t.n};if(t.o==="("){const e=tern();ex(")");return e}if(t.o==="["){const a=[];while(!is("]")){a.push(tern());if(is(","))p++}ex("]");return{k:"l",a}}
    if(t.w){if(t.w==="true"||t.w==="false")return{k:"v",v:t.w==="true"};if(t.w==="null")return{k:"v",v:null};if(is("("))return{k:"call",n:t.w,a:args()};return{k:"id",n:t.w}}throw Error("prim "+JSON.stringify(t))};
  const block=()=>{const b={fn:{},al:[],ma:[]};ex("{");while(!is("}")){
    if(isw("function")){p++;const n=T[p++].w;ex("(");const a=[];while(!is(")")){a.push(T[p++].w);if(is(","))p++}ex(")");ex("{");if(!isw("return"))throw Error("ret");p++;const e=tern();ex(";");ex("}");b.fn[n]={a,e}}
    else if(isw("allow")){p++;const o=[];while(!is(":")){o.push(T[p++].w);if(is(","))p++}ex(":");p++;const e=tern();ex(";");b.al.push({o,e})}
    else if(isw("match")){p++;const s=[];while(is("/")){p++;if(is("{")){p++;const v=T[p++].w;let g=false;if(is("=")){p+=3;g=true}ex("}");s.push({v,g})}else s.push({c:T[p++].w})}b.ma.push({s,b:block()})}
    else throw Error("block "+JSON.stringify(T.slice(p,p+4)))}ex("}");return b};
  while(!isw("service"))p++;p++;while(!is("{"))p++;return block();
}
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);const err=m=>{throw Error("rules: "+m)};
const bool=v=>typeof v==="boolean"?v:err("not bool");
export function allowed(root,op,path,ctx){
  const ops={get:["get","read"],list:["list","read"],create:["create","write"],update:["update","write"],delete:["delete","write"]}[op];
  const seg=("databases/(default)/documents/"+path).split("/");
  const ev=(e,env)=>{const E=x=>ev(x,env);switch(e.k){
    case"v":return e.v;case"l":return e.a.map(E);case"?":return bool(E(e.c))?E(e.a):E(e.b);case"!":return!bool(E(e.e));
    case"||":{let er;try{if(bool(E(e.l)))return true}catch(x){er=x}if(bool(E(e.r)))return true;if(er)throw er;return false}
    case"&&":{let er;try{if(!bool(E(e.l)))return false}catch(x){er=x}if(!bool(E(e.r)))return false;if(er)throw er;return true}
    case"is":return typeof E(e.l)===e.t;
    case"cmp":{const a=E(e.l),b=E(e.r);if(e.o==="==")return eq(a,b);if(e.o==="!=")return!eq(a,b);if(e.o==="in")return Array.isArray(b)?b.some(x=>eq(x,a)):Object.prototype.hasOwnProperty.call(b,a);return e.o==="<"?a<b:e.o==="<="?a<=b:e.o===">"?a>b:a>=b}
    case"id":return e.n in env.v?env.v[e.n]:err("var "+e.n);
    case".":{const o=E(e.e);if(o==null||!(e.n in Object(o)))err("field "+e.n);return o[e.n]}
    case"[]":{const o=E(e.e),x=E(e.x);if(o==null||!(x in o))err("key "+x);return o[x]}
    case"+":return E(e.l)+E(e.r);
    case"[:]":{const o=E(e.e),x=E(e.x),y=E(e.y);if(!Array.isArray(o)||x>y||y>o.length)err("range");return o.slice(x,y)}
    case"path":return e.a.map(E).slice(3).join("/");
    case"m":{const o=E(e.e),a=e.a.map(E);if(o==null)err("null."+e.n);switch(e.n){case"size":return typeof o==="string"||Array.isArray(o)?o.length:o._n;case"matches":return new RegExp("^(?:"+a[0]+")$").test(o);case"lower":return o.toLowerCase();case"split":return o.split(a[0]);case"keys":return Object.keys(o);case"hasOnly":return o.every(x=>a[0].some(y=>eq(x,y)));case"hasAny":return o.some(x=>a[0].some(y=>eq(x,y)));case"affectedKeys":return o._d;case"diff":return{_d:[...new Set([...Object.keys(o),...Object.keys(a[0])])].filter(k=>!eq(o[k],a[0][k]))}}err("method "+e.n)}
    case"call":{if(e.n==="get"||e.n==="getAfter"||e.n==="exists"){const d=(e.n==="getAfter"?ctx.after:ctx.before)[E(e.a[0])];if(e.n==="exists")return!!d;if(!d)err("no doc "+E(e.a[0]));return{data:d}}
      const f=env.f[e.n]||err("fn "+e.n);const v={...f.env.v};f.a.forEach((n,i)=>v[n]=E(e.a[i]));return ev(f.e,{v,f:f.env.f})}}
    err("k "+e.k)};
  const walk=(b,i,env)=>{const en={v:env.v,f:{...env.f}};for(const n in b.fn)en.f[n]={...b.fn[n],env:en};
    if(i===seg.length)for(const a of b.al)if(a.o.some(o=>ops.includes(o))){try{if(ev(a.e,en)===true)return true}catch(x){ctx.err=x.message}}
    for(const m of b.ma){const v={...en.v};let j=i,ok=true;for(const s of m.s){if(s.g){v[s.v]=seg.slice(j).join("/");j=seg.length}else if(j>=seg.length||(s.c&&s.c!==seg[j])){ok=false;break}else{if(s.v)v[s.v]=seg[j];j++}}if(ok&&walk(m.b,j,{v,f:en.f}))return true}return false};
  return walk(root,0,{v:{request:ctx.request,resource:ctx.resource},f:{}});
}
