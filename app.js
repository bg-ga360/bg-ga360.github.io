// GA360 — ติดตามงานฝ่าย General Affairs
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendEmailVerification, sendPasswordResetEmail, updateProfile, signOut }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, terminate, clearIndexedDbPersistence,
  doc, collection, query, where, onSnapshot, getDoc, getDocFromCache, getDocs, setDoc, updateDoc, deleteDoc, writeBatch,
  deleteField, increment, limit, Bytes }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const APP_VERSION = "1.5";
const CHANGELOG = [
  ["1.5", "ลบสถานที่ที่ไม่มีงานใช้ได้ และเรียงสถานที่ตามตัวอักษร"],
  ["1.4", "ใช้ไอคอนเมนูแบบเดิม (v1.1)"],
  ["1.3", "ไอคอนเมนูด้านล่างเป็นสีน้ำเงินชุดเดียวกับธีม"],
  ["1.2", "เปลี่ยนสีหลักและไอคอนเป็นสีน้ำเงิน BG"],
  ["1.1", "แก้ปัญหาขึ้นว่าไม่มีสิทธิ์หลังเพิ่งยืนยันอีเมล และเพิ่มปุ่มลองอีกครั้ง"],
  ["1.0", "เปิดใช้ติดตามงาน: สร้างและมอบงาน สถานะ รูปก่อน/หลัง ความเห็น หน้าประชุม แชร์ไป LINE บทบาท 4 แบบ ตั้งค่าสถานที่และแผนก Export"],
  ["0.1", "หน้าสมัคร ล็อกอิน ยืนยันอีเมล และลืมรหัสผ่าน"],
];
const HELP = [
  ["สมัครใช้งาน", `<ol><li>กด <b>สมัครใช้งาน</b> กรอกชื่อ อีเมลบริษัท และตั้งรหัสผ่านใหม่อย่างน้อย 8 ตัว (อย่าใช้ซ้ำกับอีเมลบริษัท)</li>
    <li>เปิดอีเมล หาอีเมลจาก GA360 <b>ถ้าไม่เจอให้ดูใน Junk Email</b> แล้วกดลิงก์ยืนยัน</li>
    <li>กลับมาที่แอป กด <b>ยืนยันแล้ว ตรวจอีกครั้ง</b> แล้วรอผู้ดูแลอนุมัติ</li></ol>
    <p>ถ้าลิงก์บอกว่าหมดอายุหรือใช้แล้ว ให้ลองกดตรวจอีกครั้งก่อน ถ้ายังไม่ผ่านค่อยส่งอีเมลใหม่ · คนไม่มีอีเมลบริษัทให้แจ้งผู้ดูแลใส่อีเมลส่วนตัวในรายชื่อก่อน</p>`],
  ["เปิดข้อมูลไม่ได้", `<p>กด <b>ลองอีกครั้ง</b> ถ้ายังไม่ได้ให้ออกจากระบบแล้วเข้าใหม่</p>`],
  ["ติดตั้งบนมือถือ", `<ul><li><b>Android:</b> เปิดด้วย Chrome กดจุด 3 จุด → เพิ่มลงในหน้าจอหลัก</li><li><b>iPhone:</b> เปิดด้วย Safari กดปุ่มแชร์ → เพิ่มไปยังหน้าจอโฮม</li></ul><p>ถ้าแอปเปลี่ยนสีแล้ว แต่แถบขอบจอล่างหรือไอคอนยังเป็นสีเดิม ให้ถอนแอปออกแล้วเพิ่มใหม่ ข้อมูลไม่หาย</p>`],
  ["บทบาท", `<ul><li><b>ผู้ดูแล:</b> ทำได้ทุกอย่าง อนุมัติคนเข้า ตั้งค่า และลบงาน</li>
    <li><b>หัวหน้า:</b> สร้างและมอบงาน แก้ได้เฉพาะงานที่ตัวเองสร้าง สั่ง หรือรับผิดชอบ และงานที่ยังรอมอบหมาย</li>
    <li><b>ผู้บริหาร:</b> ดูและให้ความเห็น แต่แก้งานไม่ได้</li>
    <li><b>Staff:</b> สร้างงาน เห็นงานตัวเองและงานในแผนก แก้ได้เฉพาะงานที่ตัวเองรับผิดชอบ หรืองานที่สร้างแล้วยังไม่มีคนรับ</li></ul>
    <p>งานที่มี 🔒 เห็นเฉพาะคนที่ผู้ดูแลเลือกไว้</p>`],
  ["สร้างและมอบงาน", `<p>กด <b>＋</b> กรอกชื่องานกับสถานที่ แล้วเลือกผู้รับผิดชอบ ถ้าไม่เลือก งานจะไปอยู่ที่ <b>รอมอบหมาย</b> ให้หัวหน้ามอบต่อ แผนกของงานตามแผนกของผู้รับผิดชอบเสมอ</p>`],
  ["อัปเดตงาน", `<ul><li>เปิดงาน แล้วกดสถานะ ยังไม่เริ่ม / กำลังทำ / ติดปัญหา / เสร็จ</li><li>ติดปัญหาต้องบอกว่าติดอะไรอยู่ 1 บรรทัด</li>
    <li>แนบรูปก่อนและหลังรวมกันไม่เกิน 4 รูป แอปย่อให้เอง รูปต้นฉบับยังอยู่ในมือถือ</li><li>เลยกำหนด แอปคำนวณให้</li></ul>`],
  ["ใช้คู่กับ LINE", `<p>คุยและส่งรูปใน LINE ได้ตามปกติ แต่ <b>งานที่ต้องตาม ต้องอยู่ในแอป</b> เปิดงานแล้วกด <b>แชร์ไป LINE</b> เพื่อส่งสรุปพร้อมลิงก์เข้ากลุ่ม งานที่มี 🔒 แชร์ไม่ได้</p>`],
  ["ประชุม", `<p>เมนู <b>ประชุม</b> เลือกชื่อการประชุม จะเห็นงานติดปัญหาและเลยกำหนดก่อน ตามด้วยงานค้าง และงานที่เสร็จใน 7 วัน</p>`],
  ["ตั้งค่า (ผู้ดูแล)", `<ul><li>อนุมัติคน เลือกบทบาทและแผนก</li><li>แก้สถานที่ ส่วน แผนก การประชุม และโดเมนอีเมล · รายการที่เลิกใช้ให้ <b>ซ่อน</b> งานเก่าจะไม่หาย</li><li>สถานที่เรียงตามตัวอักษรให้เอง และ <b>ลบ</b> ได้ถ้ายังไม่มีงานใช้</li>
    <li><b>จำกัดคนเห็น:</b> เลือกคนที่เห็นงานของสถานที่หรือแผนกนั้น คนอื่นไม่เห็นเลย ยกเว้นผู้ดูแล</li><li>Export เป็นไฟล์ CSV เปิดด้วย Excel ได้ (ไม่มีรูป) ควรทำเดือนละครั้งเพื่อสำรองข้อมูล</li></ul>`],
];
const ROLES = { admin: "ผู้ดูแล", head: "หัวหน้า", exec: "ผู้บริหาร", staff: "Staff" };
const ST = { new: "ยังไม่เริ่ม", doing: "กำลังทำ", stuck: "ติดปัญหา", done: "เสร็จ" };
const MAX_PH = 4;

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
auth.languageCode = "th";
let db;
try { db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
catch { db = initializeFirestore(app, {}); }

const $ = (s) => document.querySelector(s);
const view = $("#view");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const back = { url: location.origin + location.pathname };
let user = null, ready = false, signingUp = false, mailNote = "", toastT;

function toast(t) {
  const el = $("#toast"); el.textContent = t; el.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => (el.hidden = true), 3500);
}
const ERR = {
  "auth/email-already-in-use": "อีเมลนี้สมัครแล้ว ให้เข้าสู่ระบบ หรือกดลืมรหัสผ่าน",
  "auth/invalid-email": "รูปแบบอีเมลไม่ถูกต้อง",
  "auth/weak-password": "รหัสผ่านง่ายเกินไป ใช้อย่างน้อย 8 ตัว",
  "auth/invalid-credential": "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
  "auth/wrong-password": "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
  "auth/user-not-found": "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
  "auth/too-many-requests": "ทำรายการถี่เกินไป รอสักครู่แล้วลองใหม่",
  "permission-denied": "ไม่มีสิทธิ์ทำรายการนี้",
  "unavailable": "ต่ออินเทอร์เน็ตไม่ได้ ลองใหม่อีกครั้ง",
  "resource-exhausted": "วันนี้ใช้โควต้าฟรีครบแล้ว ลองใหม่พรุ่งนี้",
  "auth/network-request-failed": "ต่ออินเทอร์เน็ตไม่ได้ ลองใหม่อีกครั้ง",
};
const errText = (e) => ERR[e?.code] || `เกิดข้อผิดพลาด (${e?.code || e?.message || "ไม่ทราบสาเหตุ"})`;

// ผูกฟอร์ม: ปิดปุ่มระหว่างทำงาน และแสดงข้อผิดพลาดใต้ฟอร์ม
function onForm(fn) {
  const f = view.querySelector("form"), msg = f.querySelector(".msg"), b = f.querySelector(".btn");
  f.onsubmit = async (ev) => {
    ev.preventDefault(); msg.textContent = ""; b.disabled = true;
    try { await fn(Object.fromEntries(new FormData(f))); }
    catch (e) { msg.textContent = e.say || errText(e); }
    finally { b.disabled = false; }
  };
}

function renderLogin() {
  view.innerHTML = `<form class="card auth"><h2>เข้าสู่ระบบ</h2>
    <label for="em">อีเมล</label><input id="em" name="email" type="email" autocomplete="username" required>
    <label for="pw">รหัสผ่าน</label><input id="pw" name="pw" type="password" autocomplete="current-password" required>
    <p class="msg" role="alert"></p><button class="btn pri">เข้าสู่ระบบ</button>
    <div class="links"><a href="#/signup">สมัครใช้งาน</a><a href="#/forgot">ลืมรหัสผ่าน</a></div></form>`;
  onForm((d) => signInWithEmailAndPassword(auth, d.email.trim(), d.pw));
}

function renderSignup() {
  view.innerHTML = `<form class="card auth"><h2>สมัครใช้งาน</h2>
    <label for="nm">ชื่อ-นามสกุล</label><input id="nm" name="name" autocomplete="name" maxlength="80" required>
    <label for="em">อีเมลบริษัท</label><input id="em" name="email" type="email" autocomplete="username" required>
    <label for="pw">ตั้งรหัสผ่านใหม่ (อย่างน้อย 8 ตัว ห้ามซ้ำกับอีเมลบริษัท)</label><input id="pw" name="pw" type="password" autocomplete="new-password" minlength="8" required>
    <label for="pw2">พิมพ์รหัสผ่านอีกครั้ง</label><input id="pw2" name="pw2" type="password" autocomplete="new-password" required>
    <p class="msg" role="alert"></p><button class="btn pri">สมัคร</button>
    <div class="links"><a href="#/">มีบัญชีแล้ว เข้าสู่ระบบ</a></div></form>`;
  onForm(async (d) => {
    if (d.pw !== d.pw2) throw { say: "รหัสผ่านทั้งสองช่องไม่ตรงกัน" };
    if (!d.name.trim()) throw { say: "กรอกชื่อ-นามสกุล" };
    signingUp = true;
    try {
      const { user: u } = await createUserWithEmailAndPassword(auth, d.email.trim(), d.pw);
      user = u;
      await updateProfile(u, { displayName: d.name.trim() }).catch(() => {});
      await sendMail(u);
    } finally { signingUp = false; }
    location.hash = "#/"; route();
  });
}

async function sendMail(u) {
  try { await sendEmailVerification(u, back); mailNote = "ส่งอีเมลแล้วเมื่อ " + new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }) + " น."; }
  catch (e) { mailNote = "ส่งอีเมลไม่สำเร็จ: " + errText(e); }
}

function renderForgot() {
  view.innerHTML = `<form class="card auth"><h2>ลืมรหัสผ่าน</h2><p>กรอกอีเมลที่ใช้สมัคร ระบบจะส่งลิงก์ตั้งรหัสผ่านใหม่ให้</p>
    <label for="em">อีเมล</label><input id="em" name="email" type="email" autocomplete="username" required>
    <p class="msg" role="alert"></p><button class="btn pri">ส่งลิงก์</button>
    <div class="links"><a href="#/">กลับไปเข้าสู่ระบบ</a></div></form>`;
  onForm(async (d) => {
    await sendPasswordResetEmail(auth, d.email.trim(), back);
    toast("ถ้าอีเมลนี้สมัครไว้ จะได้รับลิงก์ใน 2–3 นาที"); location.hash = "#/";
  });
}

function renderVerify() {
  view.innerHTML = `<section class="card auth"><h2>ยืนยันอีเมล</h2>
    <p class="note"><b>${esc(user.email)}</b><br><span class="small">${esc(mailNote || "ยังไม่ได้ยืนยันอีเมลนี้")}</span></p>
    <ol><li>เปิดอีเมล หาอีเมลจาก GA360 <b>ถ้าไม่เจอให้ดูใน Junk Email</b></li><li>กดลิงก์ยืนยันในอีเมล</li><li>กลับมากดปุ่มด้านล่าง</li></ol>
    <button class="btn pri" id="chk">ยืนยันแล้ว ตรวจอีกครั้ง</button>
    <button class="btn" id="again">ส่งอีเมลอีกครั้ง</button><button class="btn" id="out">ออกจากระบบ</button></section>`;
  $("#chk").onclick = () => check(true);
  $("#again").onclick = async (e) => { e.target.disabled = true; await sendMail(user); route(); };
  $("#out").onclick = logout;
}

async function check(tell) {
  if (!user || user.emailVerified) return;
  try {
    await user.reload();
    if (user.emailVerified) { await user.getIdToken(true); route(); }
    else if (tell) toast("ยังไม่พบการยืนยัน กดลิงก์ในอีเมลก่อน");
  } catch (e) { if (tell) toast(errText(e)); }
}


async function logout() {
  if (!confirm("ออกจากระบบ?")) return;
  stopData();
  await signOut(auth);
  // ล้างข้อมูลที่จำไว้ในเครื่อง เผื่อใช้เครื่องร่วมกัน
  try { await terminate(db); await clearIndexedDbPersistence(db); } catch {}
  location.hash = "#/"; location.reload();
}

// ---------- ข้อมูล ----------
// me = users/{uid} · cfg = meta/config · ppl = meta/people.m · qs = งานจากแต่ละ query · done = งานที่เสร็จแยกตามเดือน
const S = { me: undefined, cfg: null, ppl: {}, qs: [], done: {}, pend: [], err: "",
  f: { st: "open", loc: "", dept: "", to: "", txt: "", urg: false, more: false }, mine: "to", meet: "" };
let starting = false, tried = false, unMe = null, unData = [], dataKey = "";
const D = (...p) => doc(db, ...p);
const uid = () => user.uid;
const isAdmin = () => S.me?.role === "admin";
const lower = (s) => String(s || "").trim().toLowerCase();

function stopData() { unMe?.(); unMe = null; unData.forEach((f) => f()); unData = []; dataKey = ""; Object.assign(S, { me: undefined, cfg: null, ppl: {}, qs: [], done: {}, pend: [], err: "" }); }

async function startMe() {
  if (unMe || starting) return;
  starting = true;
  // บัตรผ่าน (token) อายุ 1 ชม. ใบที่ออกก่อนยืนยันอีเมลใช้เปิดข้อมูลไม่ได้ ต้องขอใบใหม่
  try { if (!(await user.getIdTokenResult()).claims.email_verified) await user.getIdToken(true); }
  catch (e) { S.err = errText(e); starting = false; return route(); }
  starting = false;
  if (!user || unMe) return;
  unMe = onSnapshot(D("users", uid()), async (s) => {
    if (!s.exists()) {
      if (s.metadata?.fromCache) return;
      if (tried) { S.me = null; return route(); }
      tried = true;
      try { await setDoc(D("users", uid()), { name: user.displayName || user.email.split("@")[0], email: user.email, role: "pending", dept: "", at: Date.now() }); }
      catch { S.me = null; route(); }
      return;
    }
    S.me = s.data();
    ROLES[S.me.role] ? startData() : route();
  }, (e) => { unMe = null; S.err = errText(e); route(); });
}

function taskQueries(...w) {
  const T = collection(db, "tasks"), r = S.me.role;
  if (r === "admin") return [query(T, ...w)];
  const mine = query(T, where("see", "array-contains", uid()), ...w);
  if (r === "staff") return S.me.dept ? [query(T, where("lim", "==", false), where("dept", "==", S.me.dept), ...w), mine] : [mine];
  return [query(T, where("lim", "==", false), ...w), query(T, where("lim", "==", true), where("see", "array-contains", uid()), ...w)];
}

function startData() {
  const key = S.me.role + "|" + S.me.dept;
  if (key === dataKey) return route();
  unData.forEach((f) => f()); unData = []; dataKey = key; S.qs = []; S.done = {};
  const bad = (e) => { S.err = errText(e); soft(); };
  unData.push(onSnapshot(D("meta", "config"), (s) => {
    const base = { locs: [], secs: [], depts: [], meets: [], domains: [], lim: {} };
    if (!s.exists() && !s.metadata?.fromCache && isAdmin()) setDoc(D("meta", "config"), base).catch(bad);
    S.cfg = Object.assign(base, s.data());
    S.cfg.locs = [...S.cfg.locs].sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true })); // A–Z ก่อน แล้ว ก–ฮ (ข้ามสระหน้า)
    if (S.f.loc && !byId("locs", S.f.loc)) S.f.loc = "";
    soft();
  }, bad));
  unData.push(onSnapshot(D("meta", "people"), (s) => { S.ppl = s.data()?.m || {};
    if (isAdmin() && !S.ppl[uid()] && !s.metadata?.fromCache) setDoc(D("meta", "people"), { m: { [uid()]: { n: S.me.name, r: "admin", d: S.me.dept || "" } } }, { merge: true }).catch(bad);
    soft(); }, bad));
  taskQueries(where("open", "==", true)).forEach((q, i) => {
    unData.push(onSnapshot(q, (s) => { if (s.docChanges().some((c) => c.type === "removed")) S.done = {}; S.qs[i] = new Map(s.docs.map((d) => [d.id, { id: d.id, ...d.data() }])); soft(); }, bad));
  });
  if (isAdmin()) unData.push(onSnapshot(query(collection(db, "users"), where("role", "==", "pending")), (s) => { S.pend = s.docs.map((d) => ({ id: d.id, ...d.data() })); soft(); }, bad));
  route();
}

const openTasks = () => { const m = new Map(); S.qs.forEach((q) => q?.forEach((t, id) => m.set(id, t))); return [...m.values()]; };
const monKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
async function loadDone(mon, fresh) {
  if (S.done[mon] && !fresh) return S.done[mon];
  const m = new Map();
  for (const q of taskQueries(where("doneMon", "==", mon))) (await getDocs(q)).forEach((d) => m.set(d.id, { id: d.id, ...d.data() }));
  return (S.done[mon] = [...m.values()].sort((a, b) => b.doneAt - a.doneAt));
}

// ---------- ตัวช่วย ----------
const TZ = "th-TH-u-ca-gregory";
const today = () => { const d = new Date(); return `${monKey(d)}-${String(d.getDate()).padStart(2, "0")}`; };
const fDate = (s) => s ? new Date(s + "T00:00").toLocaleDateString(TZ, { day: "numeric", month: "short", year: "numeric" }) : "ไม่กำหนด";
const fTime = (ms) => new Date(ms).toLocaleString(TZ, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const late = (t) => t.open && t.due && t.due < today();
const byId = (list, id) => (S.cfg?.[list] || []).find((x) => x.id === id);
const nm = (list, id) => byId(list, id)?.name || "";
const who = (u) => S.ppl[u]?.n || "ไม่ทราบชื่อ";
const deptName = (id) => nm("depts", id) || nm("secs", id);
const secOf = (id) => byId("depts", id)?.sec || id;
const live = (list) => (S.cfg?.[list] || []).filter((x) => !x.hide);
const limOf = (loc, dept) => S.cfg.lim[loc] || S.cfg.lim[dept] || null;
const newId = () => doc(collection(db, "tasks")).id;
const opts = (arr, sel, first) => (first !== undefined ? `<option value="">${esc(first)}</option>` : "") + arr.map(([v, t]) => `<option value="${esc(v)}"${v === sel ? " selected" : ""}>${esc(t)}</option>`).join("");
const deptOpts = (sel, first) => `<option value="">${esc(first)}</option>` + live("secs").map((s) => `<optgroup label="${esc(s.name)}"><option value="${s.id}"${s.id === sel ? " selected" : ""}>${esc(s.name)} (ทั้งส่วน)</option>${live("depts").filter((d) => d.sec === s.id).map((d) => `<option value="${d.id}"${d.id === sel ? " selected" : ""}>${esc(d.name)}</option>`).join("")}</optgroup>`).join("");
const people = (roles) => Object.entries(S.ppl).filter(([, p]) => roles.includes(p.r)).sort((a, b) => a[1].n.localeCompare(b[1].n, "th"));

const canEdit = (t) => isAdmin() || (S.me.role === "head" && ([t.by, t.to, t.cr].includes(uid()) || !t.to)) || (S.me.role === "staff" && (t.to === uid() || (t.cr === uid() && !t.to)));
const canFull = (t) => canEdit(t) && (S.me.role !== "staff" || t.by === uid());
const canComment = (t) => canEdit(t) || ["head", "exec"].includes(S.me.role);

// ข้อผิดพลาดจากปุ่ม: ปิดปุ่มระหว่างทำ แล้วแจ้งผล
async function run(btn, fn) {
  if (btn) btn.disabled = true;
  try { await fn(); } catch (e) { toast(e.say || errText(e)); } finally { if (btn) btn.disabled = false; }
}

function commit(b) {
  if (!navigator.onLine) throw { say: "ไม่มีอินเทอร์เน็ต ต่อเน็ตแล้วลองใหม่" };
  return b.commit();
}

// ---------- รูป ----------
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url;
    try { await im.decode(); } catch { throw { say: "เปิดรูปนี้ไม่ได้ ลองรูปอื่นหรือถ่ายใหม่" }; }
    const draw = (max, sq) => {
      const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement("canvas"), x = c.getContext("2d");
      if (sq) { const m = Math.min(w, h); c.width = c.height = max; x.drawImage(im, (w - m) / 2, (h - m) / 2, m, m, 0, 0, max, max); }
      else { const k = Math.min(1, max / Math.max(w, h)); c.width = Math.round(w * k); c.height = Math.round(h * k); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); }
      return c;
    };
    const big = draw(1280), blob = (q) => new Promise((r) => big.toBlob(r, "image/jpeg", q));
    let b = await blob(0.72);
    if (b.size > 300000) b = await blob(0.55);
    if (b.size > 450000) b = await blob(0.35);
    return { bytes: new Uint8Array(await b.arrayBuffer()), url: URL.createObjectURL(b), th: draw(112, true).toDataURL("image/jpeg", 0.5) };
  } finally { URL.revokeObjectURL(url); }
}
const imgUrl = new Map();
async function photoUrl(tid, pid) {
  if (imgUrl.has(pid)) return imgUrl.get(pid);
  const ref = D("tasks", tid, "p", pid);
  let s; try { s = await getDocFromCache(ref); } catch { s = await getDoc(ref); }
  if (!s.exists()) throw { say: "ไม่พบรูป" };
  const u = URL.createObjectURL(new Blob([s.data().b.toUint8Array()], { type: "image/jpeg" }));
  imgUrl.set(pid, u); return u;
}
function pickPhoto(cb) {
  const i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; i.multiple = true;
  i.onchange = () => cb([...i.files]); i.click();
}
function zoom(u) {
  const m = document.createElement("dialog"); m.className = "zoom";
  m.innerHTML = `<img src="${u}" alt="รูปขยาย"><button class="btn" aria-label="ปิด">ปิด</button>`;
  m.onclick = () => { m.close(); m.remove(); }; document.body.append(m); m.showModal();
}

// ---------- บันทึกงาน ----------
// ทุกการแก้เพิ่มบรรทัดประวัติ (k:"s") ใน batch เดียวกัน
function logTo(b, id, x) { b.set(doc(collection(db, "tasks", id, "c")), { k: "s", by: uid(), at: Date.now(), x }); }
function audience(t) {
  const L = limOf(t.loc, t.dept);
  if (!L) return { lim: false, see: [...new Set([t.cr, t.by, t.to].filter(Boolean))] };
  if (!isAdmin() && !L.includes(uid())) throw { say: "คุณไม่ได้อยู่ในรายชื่อที่เห็นงานของสถานที่หรือแผนกนี้" };
  if (t.to && !L.includes(t.to) && S.ppl[t.to]?.r !== "admin") throw { say: `${who(t.to)} ไม่ได้อยู่ในรายชื่อที่เห็นงานนี้ ให้ผู้ดูแลเพิ่มชื่อก่อน` };
  return { lim: true, see: L };
}
async function saveStatus(t, st, why = "") {
  const now = Date.now(), b = writeBatch(db);
  b.update(D("tasks", t.id), { st, why, open: st !== "done", doneAt: st === "done" ? now : 0, doneMon: st === "done" ? monKey() : "", up: now, upBy: uid() });
  logTo(b, t.id, `สถานะ: ${ST[t.st]} → ${ST[st]}${why ? ` (${why})` : ""}`);
  await commit(b); S.done = {};
}

// ---------- หน้าแอป ----------
const badge = (t) => `${t.urg && t.open ? `<b class="bd urg">ด่วน</b>` : ""}${late(t) ? `<b class="bd urg">เลยกำหนด</b>` : ""}<b class="bd ${t.st}">${ST[t.st]}</b>${t.lim ? `<b class="bd">🔒</b>` : ""}`;
function rowHtml(t, showLoc) {
  return `<a class="row" href="#/t/${t.id}"><span class="th">${t.th ? `<img src="${esc(t.th)}" alt="">` : "📋"}</span><span class="rt">
    <span class="bds">${badge(t)}</span><span class="tt">${esc(t.t)}</span>
    <span class="sub">${showLoc ? esc(nm("locs", t.loc)) + " · " : ""}${t.to ? esc(who(t.to)) : "รอมอบหมาย"} · ${t.open ? fDate(t.due) : "เสร็จ " + fTime(t.doneAt)}</span>
    ${t.st === "stuck" && t.why ? `<span class="why">ติด: ${esc(t.why)}</span>` : ""}${t.lc ? `<span class="sub cl">💬 ${esc(who(t.lc.by))}: ${esc(t.lc.x)}</span>` : ""}</span></a>`;
}
const rank = (a, b) => (late(b) - late(a)) || (b.urg - a.urg) || (a.due || "9999").localeCompare(b.due || "9999") || a.at - b.at;
const rows = (ts, loc, empty = "ไม่มีงาน") => ts.length ? ts.map((t) => rowHtml(t, loc)).join("") : `<p class="muted center">${empty}</p>`;
const chip = (on, data, label) => `<button class="chip${on ? " on" : ""}" ${data} aria-pressed="${!!on}">${label}</button>`;
const monOpts = (sel) => opts([...Array(12)].map((_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); return [monKey(d), d.toLocaleDateString(TZ, { month: "long", year: "numeric" })]; }), sel);

const TESTS = { open: () => true, late, stuck: (t) => t.st === "stuck", wait: (t) => !t.to };
function matchF(t) {
  const f = S.f, q = lower(f.txt);
  return (!f.loc || t.loc === f.loc) && (!f.dept || t.dept === f.dept || secOf(t.dept) === f.dept) && (!f.to || t.to === f.to) && (!f.urg || t.urg)
    && (!q || lower([t.t, t.d, t.why, nm("locs", t.loc), t.to && who(t.to)].join(" ")).includes(q));
}
function renderList() {
  const f = S.f, base = openTasks().filter(matchF), n = (k) => base.filter(TESTS[k]).length;
  const used = [f.dept, f.to, f.urg].filter(Boolean).length;
  view.innerHTML = `<div class="tools"><input type="search" id="q" placeholder="ค้นหางาน สถานที่ ชื่อคน" aria-label="ค้นหา" value="${esc(f.txt)}">
    <div class="chips">${chip(!f.loc, 'data-loc=""', "ทุกสถานที่")}${live("locs").map((l) => chip(f.loc === l.id, `data-loc="${l.id}"`, esc(l.name))).join("")}</div>
    <div class="chips">${[["open", "ค้าง"], ["late", "เลยกำหนด"], ["stuck", "ติดปัญหา"], ["wait", "รอมอบหมาย"]].map(([k, t]) => chip(f.st === k, `data-st="${k}"`, `${t} ${n(k)}`)).join("")}${chip(f.st === "done", 'data-st="done"', "เสร็จ")}${chip(f.more, 'id="more"', `ตัวกรอง${used ? " " + used : ""}`)}</div>
    ${f.more ? `<div class="panel"><label for="fd">ส่วน / แผนก</label><select id="fd">${deptOpts(f.dept, "ทั้งหมด")}</select>
      <label for="ft">ผู้รับผิดชอบ</label><select id="ft">${opts(people(["admin", "head", "staff"]).map(([u, p]) => [u, p.n]), f.to, "ทุกคน")}</select>
      <label class="ck"><input type="checkbox" id="fu"${f.urg ? " checked" : ""}> เฉพาะงานด่วน</label></div>` : ""}</div><div id="list"></div>`;
  $("#q").oninput = (e) => { f.txt = e.target.value; drawList(); };
  view.querySelectorAll("[data-loc]").forEach((b) => b.onclick = () => { f.loc = b.dataset.loc; renderList(); });
  view.querySelectorAll("[data-st]").forEach((b) => b.onclick = () => { f.st = b.dataset.st; renderList(); });
  $("#more").onclick = () => { f.more = !f.more; renderList(); };
  if (f.more) {
    $("#fd").onchange = (e) => { f.dept = e.target.value; renderList(); };
    $("#ft").onchange = (e) => { f.to = e.target.value; renderList(); };
    $("#fu").onchange = (e) => { f.urg = e.target.checked; renderList(); };
  }
  drawList();
}
let doneMon = monKey();
async function drawList() {
  const box = $("#list"); if (!box) return;
  if (S.f.st === "done") {
    box.innerHTML = `<label for="mon">เดือนที่เสร็จ</label><select id="mon">${monOpts(doneMon)}</select><div id="dl"><p class="muted center">กำลังโหลด…</p></div>`;
    $("#mon").onchange = (e) => { doneMon = e.target.value; drawList(); };
    try { const ts = (await loadDone(doneMon)).filter(matchF); if ($("#dl")) $("#dl").innerHTML = rows(ts, true, "ไม่มีงานที่เสร็จในเดือนนี้"); }
    catch (e) { if ($("#dl")) $("#dl").innerHTML = `<p class="msg">${esc(errText(e))}</p>`; }
    return;
  }
  const ts = openTasks().filter(matchF).filter(TESTS[S.f.st]).sort(rank);
  const order = [...S.cfg.locs.map((l) => l.id)], ids = [...new Set(ts.map((t) => t.loc))].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  box.innerHTML = ids.length ? ids.map((l) => { const g = ts.filter((t) => t.loc === l); return `<section class="grp"><h3>${esc(nm("locs", l) || "ไม่ระบุสถานที่")} <span class="muted">${g.length}</span></h3><div class="rows">${rows(g)}</div></section>`; }).join("")
    : `<p class="muted center">${openTasks().length ? "ไม่มีงานตามที่เลือก" : S.me.role === "exec" ? "ยังไม่มีงานค้าง" : "ยังไม่มีงานค้าง กด ＋ เพื่อสร้างงาน"}</p>`;
}

function renderMine() {
  const all = openTasks(), a = all.filter((t) => t.to === uid()), b = all.filter((t) => t.by === uid() && t.to !== uid());
  view.innerHTML = `<h2>งานของฉัน</h2><div class="seg">${chip(S.mine === "to", 'data-m="to"', `ฉันรับผิดชอบ ${a.length}`)}${chip(S.mine === "by", 'data-m="by"', `ฉันสั่ง ${b.length}`)}</div>
    <div class="rows">${rows((S.mine === "to" ? a : b).sort(rank), true)}</div>`;
  view.querySelectorAll("[data-m]").forEach((x) => x.onclick = () => { S.mine = x.dataset.m; renderMine(); });
}

async function renderMeet() {
  const has = (t) => !S.meet || t.meets.includes(S.meet), ts = openTasks().filter(has).sort(rank);
  const stuck = ts.filter((t) => t.st === "stuck"), lt = ts.filter((t) => late(t) && t.st !== "stuck"), rest = ts.filter((t) => !late(t) && t.st !== "stuck");
  const sec = (h, list) => list.length ? `<section class="grp"><h3>${h} <span class="muted">${list.length}</span></h3><div class="rows">${rows(list, true)}</div></section>` : "";
  view.innerHTML = `<h2>สรุปประชุม</h2><div class="chips">${chip(!S.meet, 'data-g=""', "ทุกงาน")}${live("meets").map((m) => chip(S.meet === m.id, `data-g="${m.id}"`, esc(m.name))).join("")}</div>
    <div class="stats"><div><b>${ts.length}</b>ค้าง</div><div><b>${ts.filter(late).length}</b>เลยกำหนด</div><div><b>${stuck.length}</b>ติดปัญหา</div><div><b id="nd">…</b>เสร็จ 7 วัน</div></div>
    ${sec("ติดปัญหา", stuck)}${sec("เลยกำหนด", lt)}${sec("งานค้างอื่น", rest)}${ts.length ? "" : `<p class="muted center">ไม่มีงานค้าง</p>`}<div id="dn"></div>`;
  view.querySelectorAll("[data-g]").forEach((x) => x.onclick = () => { S.meet = x.dataset.g; renderMeet(); });
  const from = Date.now() - 7 * 864e5, mons = [...new Set([monKey(), monKey(new Date(from))])];
  try {
    const d = (await Promise.all(mons.map((m) => loadDone(m)))).flat().filter((t) => t.doneAt >= from && has(t));
    if ($("#nd")) { $("#nd").textContent = d.length; $("#dn").innerHTML = sec("เสร็จใน 7 วัน", d); }
  } catch { if ($("#nd")) $("#nd").textContent = "-"; }
}

// ---------- รายละเอียดงาน ----------
let cur = null; // { id, t, cs, un }
function closeTask() { cur?.un.forEach((f) => f()); cur = null; }
function openTask(id) {
  if (cur?.id === id) return drawTask();
  closeTask(); cur = { id, t: undefined, cs: [], un: [] };
  view.innerHTML = `<p class="center muted">กำลังโหลด…</p>`;
  const c = cur;
  c.un.push(onSnapshot(D("tasks", id), (s) => {
    c.t = s.exists() ? { id, ...s.data() } : null;
    if (c.t && c.un.length === 1) c.un.push(onSnapshot(collection(db, "tasks", id, "c"), (q) => { c.cs = q.docs.map((d) => d.data()).sort((a, b) => b.at - a.at); if (cur === c) drawTask(); }, () => {}));
    if (cur === c) drawTask();
  }, () => { c.t = null; if (cur === c) drawTask(); }));
}
function shareText(t) {
  return `📋 ${t.t}\nสถานที่: ${nm("locs", t.loc)}\nผู้รับผิดชอบ: ${t.to ? who(t.to) : "รอมอบหมาย"}\nกำหนดเสร็จ: ${fDate(t.due)}\nสถานะ: ${ST[t.st]}${t.why ? ` (${t.why})` : ""}\n${location.origin}${location.pathname}?openExternalBrowser=1#/t/${t.id}`;
}
function drawTask() {
  if (!location.hash.startsWith("#/t/") || !S.cfg) return;
  const t = cur.t;
  if (t === undefined) return;
  if (!t) { view.innerHTML = `<div class="card auth"><h2>เปิดงานนี้ไม่ได้</h2><p>งานถูกลบแล้ว หรือคุณไม่มีสิทธิ์เห็นงานนี้</p><a href="#/">กลับไปรายการงาน</a></div>`; return; }
  const ed = canEdit(t), old = $("#cx")?.value || "", foc = document.activeElement?.id === "cx";
  const ph = (k, h) => { const l = t.ph.filter((p) => p.k === k); return l.length || ed ? `<h3>${h}</h3><div class="phs">${l.map((p) => `<span class="phw"><button class="ph" data-ph="${p.id}" aria-label="ดู${h}">…</button>${ed ? `<button class="px" data-del="${p.id}" aria-label="ลบรูป">✕</button>` : ""}</span>`).join("")}${ed && t.ph.length < MAX_PH ? `<button class="ph add" data-add="${k}">＋ รูป</button>` : ""}</div>` : ""; };
  view.innerHTML = `<article class="card"><div class="bds">${badge(t)}</div><h2>${esc(t.t)}</h2>${t.d ? `<p class="pre">${esc(t.d)}</p>` : ""}
    ${t.st === "stuck" ? `<p class="note"><b>ติดอะไรอยู่:</b> ${esc(t.why)}</p>` : ""}
    <dl><dt>สถานที่</dt><dd>${esc(nm("locs", t.loc))}</dd><dt>ผู้รับผิดชอบ</dt><dd>${t.to ? esc(who(t.to)) : "รอมอบหมาย"}</dd><dt>แผนก</dt><dd>${esc(deptName(t.dept) || "-")}</dd>
      <dt>ผู้สั่งงาน</dt><dd>${esc(who(t.by))}</dd><dt>กำหนดเสร็จ</dt><dd>${fDate(t.due)}</dd>${t.meets.length ? `<dt>ประชุม</dt><dd>${t.meets.map((m) => esc(nm("meets", m))).join(", ")}</dd>` : ""}
      <dt>สร้างโดย</dt><dd>${esc(who(t.cr))} · ${fTime(t.at)}</dd></dl>
    ${ed ? `<h3>เปลี่ยนสถานะ</h3><div class="seg four">${Object.entries(ST).map(([k, v]) => chip(t.st === k, `data-s="${k}"`, v)).join("")}</div>
      <form id="wf" hidden><label for="wy">ติดอะไรอยู่ (1 บรรทัด)</label><input id="wy" maxlength="200" value="${esc(t.why)}" required><button class="btn pri">บันทึกว่าติดปัญหา</button></form>` : ""}
    ${ph("b", "รูปก่อน")}${ph("a", "รูปหลัง")}
    <div class="acts">${t.lim ? "" : `<button class="btn" id="ln">แชร์ไป LINE</button><button class="btn" id="cp">คัดลอกข้อความ</button>`}${canFull(t) ? `<a class="btn" href="#/edit/${t.id}">แก้ไขงาน</a>` : ""}${isAdmin() ? `<button class="btn bad" id="rm">ลบงาน</button>` : ""}</div></article>
    <section class="card"><h3 class="top">ความเห็นและประวัติ</h3>${canComment(t) ? `<form id="cf"><label for="cx">เพิ่มความเห็น</label><textarea id="cx" maxlength="2000" required></textarea><button class="btn pri">ส่งความเห็น</button></form>` : ""}
    <ul class="tl">${cur.cs.map((c) => `<li class="${c.k}"><span class="sub">${esc(who(c.by))} · ${fTime(c.at)}</span><br><span class="pre">${esc(c.x)}</span></li>`).join("")}</ul></section>`;
  if ($("#cx")) { $("#cx").value = old; if (foc) $("#cx").focus(); }
  view.querySelectorAll("[data-ph]").forEach(async (b) => {
    try { const u = await photoUrl(t.id, b.dataset.ph); b.innerHTML = `<img src="${u}" alt="">`; b.onclick = () => zoom(u); } catch { b.textContent = "โหลดไม่ได้"; }
  });
  view.querySelectorAll("[data-s]").forEach((b) => b.onclick = () => {
    const s = b.dataset.s;
    if (s === "stuck") { $("#wf").hidden = false; $("#wy").focus(); return; }
    if (s !== t.st) run(b, () => saveStatus(t, s));
  });
  if ($("#wf")) $("#wf").onsubmit = (e) => { e.preventDefault(); const w = $("#wy").value.trim(); if (w) run(e.submitter, () => saveStatus(t, "stuck", w)); };
  view.querySelectorAll("[data-add]").forEach((b) => b.onclick = () => pickPhoto((fs) => run(b, () => addPhotos(t, b.dataset.add, fs))));
  view.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => confirm("ลบรูปนี้?") && run(b, () => delPhoto(t, b.dataset.del)));
  if ($("#ln")) $("#ln").onclick = () => window.open("https://line.me/R/share?text=" + encodeURIComponent(shareText(t)), "_blank", "noopener");
  if ($("#cp")) $("#cp").onclick = () => navigator.clipboard.writeText(shareText(t)).then(() => toast("คัดลอกแล้ว วางใน LINE ได้เลย"), () => toast("คัดลอกไม่ได้ในเบราว์เซอร์นี้"));
  if ($("#rm")) $("#rm").onclick = (e) => confirm(`ลบงาน "${t.t}" พร้อมรูปและความเห็นทั้งหมด?\nลบแล้วกู้คืนไม่ได้`) && run(e.target, () => delTask(t));
  if ($("#cf")) $("#cf").onsubmit = (e) => {
    e.preventDefault(); const x = $("#cx").value.trim(); if (!x) return;
    run(e.submitter, async () => {
      const now = Date.now(), b = writeBatch(db);
      b.set(doc(collection(db, "tasks", t.id, "c")), { k: "c", by: uid(), at: now, x });
      b.update(D("tasks", t.id), { cm: increment(1), lc: { by: uid(), at: now, x: x.slice(0, 80) } });
      $("#cx").value = ""; try { await commit(b); } catch (er) { if ($("#cx")) $("#cx").value = x; throw er; }
    });
  };
}
async function addPhotos(t, k, files) {
  const room = MAX_PH - t.ph.length;
  if (files.length > room) toast(`แนบได้อีก ${room} รูป ใช้ ${room} รูปแรก`);
  const list = [];
  for (const f of files.slice(0, room)) list.push({ id: newId(), k, ...(await shrink(f)) });
  if (!list.length) return;
  const b = writeBatch(db), now = Date.now();
  list.forEach((p) => { b.set(D("tasks", t.id, "p", p.id), { b: Bytes.fromUint8Array(p.bytes), by: uid(), at: now }); imgUrl.set(p.id, p.url); });
  b.update(D("tasks", t.id), { ph: [...t.ph, ...list.map(({ id, k }) => ({ id, k }))], th: list.at(-1).th, up: now, upBy: uid() });
  logTo(b, t.id, `เพิ่มรูป${k === "b" ? "ก่อน" : "หลัง"} ${list.length} รูป`);
  await commit(b);
}
async function delPhoto(t, pid) {
  const b = writeBatch(db), ph = t.ph.filter((p) => p.id !== pid);
  b.delete(D("tasks", t.id, "p", pid));
  b.update(D("tasks", t.id), { ph, ...(ph.length ? {} : { th: "" }), up: Date.now(), upBy: uid() });
  logTo(b, t.id, "ลบรูป 1 รูป"); await commit(b);
}
async function delTask(t) {
  const c = await getDocs(collection(db, "tasks", t.id, "c")), refs = [...c.docs.map((d) => d.ref), ...t.ph.map((p) => D("tasks", t.id, "p", p.id))];
  for (let i = 0; i < refs.length; i += 400) { const b = writeBatch(db); refs.slice(i, i + 400).forEach((r) => b.delete(r)); await commit(b); }
  await deleteDoc(D("tasks", t.id)); S.done = {}; location.hash = "#/"; toast("ลบงานแล้ว");
}

// ---------- สร้าง / แก้ไขงาน ----------
async function renderForm(id) {
  let t = { t: "", d: "", loc: S.f.loc, to: S.me.role === "staff" ? uid() : "", by: uid(), cr: uid(), due: "", urg: false, meets: [], ph: [], dept: "" };
  if (id) {
    const s = await getDoc(D("tasks", id)).catch(() => null);
    if (location.hash !== "#/edit/" + id) return;
    if (!s?.exists() || !canFull((t = { id, ...s.data() }))) { view.innerHTML = `<div class="card auth"><h2>แก้ไขงานนี้ไม่ได้</h2><a href="#/">กลับไปรายการงาน</a></div>`; return; }
  }
  const staff = S.me.role === "staff", locs = live("locs").filter((l) => isAdmin() || !S.cfg.lim[l.id] || S.cfg.lim[l.id].includes(uid()));
  if (t.loc && !locs.some((l) => l.id === t.loc)) { const l = byId("locs", t.loc); id && l ? locs.push(l) : (t.loc = ""); }
  const tos = staff ? [[uid(), "ฉันรับผิดชอบเอง"]] : people(["admin", "head", "staff"]).map(([u, p]) => [u, `${p.n}${deptName(p.d) ? " · " + deptName(p.d) : ""}`]);
  if (t.to && !tos.some(([u]) => u === t.to)) tos.push([t.to, who(t.to)]);
  const bys = people(["admin", "head", "exec", "staff"]).map(([u, p]) => [u, p.n]);
  const pend = [];
  view.innerHTML = `<form class="card"><h2>${id ? "แก้ไขงาน" : "งานใหม่"}</h2>
    <label for="t">ชื่องาน</label><input id="t" name="t" maxlength="200" value="${esc(t.t)}" required>
    <label for="loc">สถานที่</label><select id="loc" name="loc" required>${opts(locs.map((l) => [l.id, l.name]), t.loc, "เลือกสถานที่")}</select>
    <label for="to">ผู้รับผิดชอบ</label><select id="to" name="to">${opts(tos, t.to, staff ? "ส่งให้หัวหน้าพิจารณา" : "ยังไม่มอบหมาย")}</select>
    <div class="two"><div><label for="due">กำหนดเสร็จ</label><input id="due" name="due" type="date" value="${esc(t.due)}"></div>
    ${staff ? "" : `<div><label for="by">ผู้สั่งงาน</label><select id="by" name="by">${opts(bys, t.by)}</select></div>`}</div>
    <label class="ck"><input type="checkbox" name="urg"${t.urg ? " checked" : ""}> งานด่วน</label>
    ${live("meets").length ? `<fieldset><legend>ใช้ในการประชุม (ไม่เลือกก็ได้)</legend>${live("meets").map((m) => `<label class="ck"><input type="checkbox" name="meets" value="${m.id}"${t.meets.includes(m.id) ? " checked" : ""}> ${esc(m.name)}</label>`).join("")}</fieldset>` : ""}
    <label for="d">รายละเอียด (ไม่ใส่ก็ได้)</label><textarea id="d" name="d" maxlength="4000">${esc(t.d)}</textarea>
    ${id ? "" : `<h3>รูปก่อน</h3><div class="phs" id="np"></div>`}
    <p class="msg" role="alert"></p><button class="btn pri">${id ? "บันทึก" : "สร้างงาน"}</button><a class="btn" href="${id ? "#/t/" + id : "#/"}">ยกเลิก</a></form>`;
  const drawP = () => {
    const box = $("#np"); if (!box) return;
    box.innerHTML = pend.map((p, i) => `<span class="phw"><span class="ph"><img src="${p.url}" alt=""></span><button type="button" class="px" data-i="${i}" aria-label="ลบรูป">✕</button></span>`).join("") + (pend.length < MAX_PH ? `<button type="button" class="ph add" id="na">＋ รูป</button>` : "");
    box.querySelectorAll("[data-i]").forEach((b) => b.onclick = () => { pend.splice(+b.dataset.i, 1); drawP(); });
    if ($("#na")) $("#na").onclick = () => pickPhoto((fs) => run($("#na"), async () => { for (const f of fs.slice(0, MAX_PH - pend.length)) pend.push({ id: newId(), ...(await shrink(f)) }); drawP(); }));
  };
  drawP();
  const f = view.querySelector("form");
  onForm(async (v) => {
    const now = Date.now(), n = { t: v.t.trim(), d: v.d.trim(), loc: v.loc, to: v.to, by: staff ? t.by : v.by, due: v.due, urg: !!v.urg, meets: [...f.querySelectorAll("[name=meets]:checked")].map((x) => x.value).concat(t.meets.filter((m) => byId("meets", m)?.hide)), cr: t.cr };
    if (!n.t) throw { say: "กรอกชื่องาน" };
    // หัวหน้ารับงานที่ Staff ส่งมาแล้วมอบต่อ = หัวหน้าเป็นผู้สั่งงาน
    if (id && !staff && !t.to && n.to && n.by === t.by && S.ppl[t.by]?.r === "staff") n.by = uid();
    n.dept = staff ? S.me.dept : n.to ? (S.ppl[n.to]?.d || "") : (t.dept || S.me.dept || "");
    Object.assign(n, audience(n), { up: now, upBy: uid() });
    const b = writeBatch(db), nid = id || newId();
    if (id) {
      const ch = [];
      if (n.t !== t.t) ch.push(`ชื่องาน: ${n.t}`); if (n.loc !== t.loc) ch.push(`สถานที่: ${nm("locs", n.loc)}`);
      if (n.to !== t.to) ch.push(`ผู้รับผิดชอบ: ${n.to ? who(n.to) : "รอมอบหมาย"}`); if (n.due !== t.due) ch.push(`กำหนดเสร็จ: ${fDate(t.due)} → ${fDate(n.due)}`);
      if (n.by !== t.by) ch.push(`ผู้สั่งงาน: ${who(n.by)}`); if (n.urg !== t.urg) ch.push(n.urg ? "ตั้งเป็นงานด่วน" : "ยกเลิกงานด่วน"); if (n.d !== t.d) ch.push("แก้รายละเอียด");
      b.update(D("tasks", id), n); logTo(b, id, "แก้ไขงาน" + (ch.length ? "\n" + ch.join("\n") : ""));
    } else {
      b.set(D("tasks", nid), { ...n, st: "new", why: "", open: true, doneAt: 0, doneMon: "", at: now, cm: 0, lc: null, ph: pend.map((p) => ({ id: p.id, k: "b" })), th: pend.at(-1)?.th || "" });
      pend.forEach((p) => { b.set(D("tasks", nid, "p", p.id), { b: Bytes.fromUint8Array(p.bytes), by: uid(), at: now }); imgUrl.set(p.id, p.url); });
      logTo(b, nid, "สร้างงาน" + (n.to ? ` มอบให้ ${who(n.to)}` : " รอมอบหมาย"));
    }
    await commit(b); S.done = {}; closeTask(); location.hash = "#/t/" + nid;
  });
}

// ---------- ตั้งค่า ----------
const LISTS = { locs: "สถานที่", secs: "ส่วน", depts: "แผนก", meets: "การประชุม" };
let setOpen = "", users = null;
function renderSettings() {
  const sec = (k, h, body) => `<details class="card" data-k="${k}"${setOpen === k ? " open" : ""}><summary>${h}</summary>${body}</details>`;
  const item = (l, x) => `<div class="it${x.hide ? " off" : ""}"><span class="rt">${l === "depts" ? `<span class="sub">${esc(nm("secs", x.sec))}</span>` : ""}<b>${esc(x.name)}</b>${S.cfg.lim[x.id] ? `<span class="sub">🔒 เห็นได้ ${S.cfg.lim[x.id].length} คน</span>` : ""}${x.hide ? `<span class="sub">ซ่อนอยู่</span>` : ""}</span><button class="btn sm" data-ed="${l}|${x.id}">แก้ไข</button>${l === "locs" ? `<button class="btn sm bad" data-rm="${x.id}">ลบ</button>` : ""}</div>`;
  const listSec = (l) => sec(l, LISTS[l], (l === "depts" ? S.cfg.secs.flatMap((s) => S.cfg.depts.filter((d) => d.sec === s.id)) : S.cfg[l]).map((x) => item(l, x)).join("") + `<button class="btn" data-ed="${l}|">เพิ่ม${LISTS[l]}</button>`);
  view.innerHTML = `<h2>ตั้งค่า</h2><section class="card"><b>${esc(S.me.name)}</b><br><span class="muted">${esc(S.me.email)}<br>${ROLES[S.me.role]}${deptName(S.me.dept) ? " · " + esc(deptName(S.me.dept)) : ""}</span><button class="btn" id="out">ออกจากระบบ</button></section>
    ${isAdmin() ? `${S.pend.length ? `<section class="card"><h3 class="top">รออนุมัติ ${S.pend.length} คน</h3>${S.pend.map((p) => userRow(p)).join("")}</section>` : ""}
      ${sec("users", "ผู้ใช้", `<div id="us"><p class="muted">กำลังโหลด…</p></div>`)}${listSec("locs")}${listSec("secs")}${listSec("depts")}${listSec("meets")}
      ${sec("bulk", "เพิ่มหลายรายการพร้อมกัน", `<form id="bk"><label for="bl">เพิ่มเข้า</label><select id="bl"><option value="locs">สถานที่</option><option value="depts">ส่วนและแผนก</option><option value="meets">การประชุม</option></select>
        <label for="bx">พิมพ์บรรทัดละ 1 รายการ (แผนกให้ขึ้นต้นด้วย - ใต้ชื่อส่วน)</label><textarea id="bx" rows="6" required></textarea><button class="btn pri">เพิ่มรายการ</button></form>`)}
      ${sec("mail", "อีเมลที่สมัครได้", `<form id="dm"><label for="dx">โดเมนอีเมลบริษัท (บรรทัดละ 1 โดเมน ไม่ต้องใส่ @)</label><textarea id="dx" rows="3">${esc(S.cfg.domains.join("\n"))}</textarea><button class="btn pri">บันทึกโดเมน</button></form>
        <form id="iv"><label for="ie">เพิ่มอีเมลส่วนตัวของคนที่ไม่มีอีเมลบริษัท</label><input id="ie" type="email" required><button class="btn">เพิ่มอีเมล</button></form><div id="il"></div>`)}
      ${sec("exp", "Export ข้อมูล", `<p>งานทั้งหมดเป็นไฟล์ CSV เปิดด้วย Excel ได้ ไม่รวมรูป</p><button class="btn pri" id="ex">Export งานทั้งหมด</button>`)}` : ""}
    <a class="btn" href="#/help">คู่มือและประวัติการแก้ไข</a>`;
  $("#out").onclick = logout;
  if (!isAdmin()) return;
  view.querySelectorAll("details").forEach((d) => d.ontoggle = () => { if (d.open) { setOpen = d.dataset.k; if (setOpen === "users") loadUsers(); if (setOpen === "mail") loadInvites(); } else if (setOpen === d.dataset.k) setOpen = ""; });
  bindUsers(view);
  view.querySelectorAll("[data-ed]").forEach((b) => b.onclick = () => editItem(...b.dataset.ed.split("|")));
  view.querySelectorAll("[data-rm]").forEach((b) => b.onclick = () => run(b, () => delLoc(b.dataset.rm)));
  $("#bk").onsubmit = (e) => { e.preventDefault(); run(e.submitter, () => bulkAdd($("#bl").value, $("#bx").value)); };
  $("#dm").onsubmit = (e) => { e.preventDefault(); run(e.submitter, async () => {
    const ds = [...new Set($("#dx").value.split(/\s+/).map((x) => lower(x).replace(/^@/, "")).filter(Boolean))];
    if (ds.some((d) => !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d))) throw { say: "มีโดเมนที่รูปแบบไม่ถูกต้อง" };
    await saveCfg({ domains: ds }); toast("บันทึกโดเมนแล้ว"); }); };
  $("#iv").onsubmit = (e) => { e.preventDefault(); run(e.submitter, async () => { await setDoc(D("invites", lower($("#ie").value)), { by: uid(), at: Date.now() }); $("#ie").value = ""; toast("เพิ่มแล้ว ให้เขาสมัครด้วยอีเมลนี้ได้เลย"); loadInvites(); }); };
  $("#ex").onclick = (e) => run(e.target, exportCsv);
}
const saveCfg = (o) => setDoc(D("meta", "config"), o, { merge: true });
const userRow = (p) => `<div class="it"><span class="rt"><b>${esc(p.name)}</b><span class="sub">${esc(p.email)}</span><span class="sub">${ROLES[p.role] || (p.role === "off" ? "ปิดการใช้งาน" : "รออนุมัติ")}${deptName(p.dept) ? " · " + esc(deptName(p.dept)) : ""}</span></span><button class="btn sm" data-u="${p.id}">${p.role === "pending" ? "อนุมัติ" : "แก้ไข"}</button></div>`;
const bindUsers = (el) => el.querySelectorAll("[data-u]").forEach((b) => b.onclick = () => editUser([...S.pend, ...(users || [])].find((p) => p.id === b.dataset.u)));
async function loadUsers() {
  try {
    users = (await getDocs(collection(db, "users"))).docs.map((d) => ({ id: d.id, ...d.data() })).filter((p) => p.role !== "pending").sort((a, b) => a.name.localeCompare(b.name, "th"));
    if ($("#us")) { $("#us").innerHTML = users.map(userRow).join(""); bindUsers($("#us")); }
  } catch (e) { if ($("#us")) $("#us").textContent = errText(e); }
}
async function loadInvites() {
  const l = await getDocs(collection(db, "invites")).catch(() => null); if (!l || !$("#il")) return;
  $("#il").innerHTML = l.docs.map((d) => `<div class="it"><span class="rt">${esc(d.id)}</span><button class="btn sm" data-x="${esc(d.id)}">ลบ</button></div>`).join("");
  $("#il").querySelectorAll("[data-x]").forEach((b) => b.onclick = () => run(b, async () => { await deleteDoc(D("invites", b.dataset.x)); loadInvites(); }));
}
function dialog(html, onSave) {
  const m = document.createElement("dialog"); m.className = "dlg";
  m.innerHTML = `<form>${html}<p class="msg" role="alert"></p><button class="btn pri">บันทึก</button><button type="button" class="btn" id="dc">ยกเลิก</button></form>`;
  document.body.append(m); const end = () => { m.close(); m.remove(); };
  m.oncancel = () => m.remove(); m.querySelector("#dc").onclick = end;
  const f = m.querySelector("form");
  f.onsubmit = async (e) => { e.preventDefault(); const b = f.querySelector(".pri"); b.disabled = true; try { await onSave(new FormData(f), f); end(); toast("บันทึกแล้ว"); if (location.hash === "#/settings") setTimeout(renderSettings, 50); } catch (er) { f.querySelector(".msg").textContent = er.say || errText(er); b.disabled = false; } };
  m.showModal(); return m;
}
function editUser(p) {
  dialog(`<h2>${esc(p.email)}</h2><label for="un">ชื่อที่แสดง</label><input id="un" name="name" maxlength="80" value="${esc(p.name)}" required>
    <label for="ur">บทบาท</label><select id="ur" name="role" required>${opts([...Object.entries(ROLES), ["off", "ปิดการใช้งาน"]], p.role, p.role === "pending" ? "เลือกบทบาท" : undefined)}</select>
    <label for="ud">แผนก (หัวหน้าส่วนเลือกทั้งส่วนได้)</label><select id="ud" name="dept">${deptOpts(p.dept, "ไม่ระบุ")}</select>`, async (v) => {
    const name = v.get("name").trim(), role = v.get("role"), dept = v.get("dept") || "";
    if (!name || !role) throw { say: "กรอกชื่อและเลือกบทบาท" };
    if (role === "staff" && !dept) throw { say: "Staff ต้องเลือกแผนก" };
    if (p.id === uid() && role !== "admin") throw { say: "เปลี่ยนบทบาทตัวเองไม่ได้ ให้ผู้ดูแลอีกคนทำ" };
    const b = writeBatch(db);
    b.update(D("users", p.id), { name, role, dept });
    b.set(D("meta", "people"), { m: { [p.id]: { n: name, r: role, d: dept } } }, { merge: true });
    await commit(b);
    if (dept !== p.dept) await syncTasks(where("to", "==", p.id), (t) => ({ dept }), true);
  });
}
// ปรับงานเดิมให้ตรงกับแผนก/รายชื่อจำกัดคนเห็นที่เปลี่ยนไป
async function syncTasks(w, fix = () => ({}), openOnly) {
  const ds = (await getDocs(query(collection(db, "tasks"), w))).docs.filter((d) => !openOnly || d.data().open);
  const cfg = (await getDoc(D("meta", "config"))).data();
  for (let i = 0; i < ds.length; i += 200) {
    const b = writeBatch(db);
    ds.slice(i, i + 200).forEach((d) => { const t = { ...d.data(), ...fix(d.data()) }, L = cfg.lim[t.loc] || cfg.lim[t.dept]; b.update(d.ref, { dept: t.dept, lim: !!L, see: L || [...new Set([t.cr, t.by, t.to].filter(Boolean))] }); });
    await commit(b);
  }
}
function editItem(l, id) {
  const x = byId(l, id) || { name: "" }, canLim = l === "locs" || l === "depts", L = S.cfg.lim[id];
  dialog(`<h2>${id ? "แก้ไข" : "เพิ่ม"}${LISTS[l]}</h2><label for="xn">ชื่อ</label><input id="xn" name="name" maxlength="80" value="${esc(x.name)}" required>
    ${l === "depts" ? `<label for="xs">อยู่ในส่วน</label><select id="xs" name="sec" required>${opts(live("secs").map((s) => [s.id, s.name]), x.sec, "เลือกส่วน")}</select>` : ""}
    ${id && l !== "locs" ? `<label for="xp">ลำดับที่</label><input id="xp" name="pos" type="number" min="1" max="${S.cfg[l].length}" value="${S.cfg[l].indexOf(x) + 1}">` : ""}${id ? `<label class="ck"><input type="checkbox" name="hide"${x.hide ? " checked" : ""}> ซ่อน (เลิกใช้ แต่เก็บงานเก่าไว้)</label>` : ""}
    ${canLim ? `<label class="ck"><input type="checkbox" name="lim"${L ? " checked" : ""}> จำกัดคนเห็น</label><fieldset id="lm"${L ? "" : " hidden"}><legend>คนที่เห็นงานได้ (ผู้ดูแลเห็นเสมอ)</legend>${people(["head", "exec", "staff"]).map(([u, p]) => `<label class="ck"><input type="checkbox" name="u" value="${u}"${L?.includes(u) ? " checked" : ""}> ${esc(p.n)}</label>`).join("") || `<p class="muted">ยังไม่มีผู้ใช้อื่น</p>`}</fieldset>` : ""}`, async (v) => {
    const name = v.get("name").trim(); if (!name) throw { say: "กรอกชื่อ" };
    if (S.cfg[l].some((y) => y.id !== id && y.name === name && (l !== "depts" || y.sec === v.get("sec")))) throw { say: "มีชื่อนี้แล้ว" };
    const n = { id: id || l[0] + newId().slice(0, 7), name, ...(l === "depts" ? { sec: v.get("sec") } : {}), ...(v.get("hide") ? { hide: true } : {}) };
    const arr = S.cfg[l].filter((y) => y.id !== id), pos = id ? Math.min(Math.max(+v.get("pos") || 1, 1), arr.length + 1) - 1 : arr.length;
    arr.splice(pos, 0, n);
    const nl = canLim && v.get("lim") ? v.getAll("u").sort() : null, changed = canLim && JSON.stringify(nl) !== JSON.stringify(L || null);
    await saveCfg({ [l]: arr, ...(changed ? { lim: { [n.id]: nl || deleteField() } } : {}) });
    if (changed && id) await syncTasks(where(l === "locs" ? "loc" : "dept", "==", id));
  }).querySelector("[name=lim]")?.addEventListener("change", (e) => (document.querySelector("#lm").hidden = !e.target.checked));
}
// ลบได้เฉพาะสถานที่ที่ไม่มีงานเลย (รวมงานที่เสร็จแล้ว) ไม่อย่างนั้นงานเก่าจะไม่รู้ว่าอยู่ที่ไหน
async function delLoc(id) {
  const x = byId("locs", id); if (!x) return;
  if ((await getDocs(query(collection(db, "tasks"), where("loc", "==", id), limit(1)))).docs.length)
    throw { say: `ลบ "${x.name}" ไม่ได้ เพราะมีงานใช้อยู่ ให้กดแก้ไขแล้วเลือกซ่อนแทน` };
  if (!confirm(`ลบสถานที่ "${x.name}"?`)) return;
  await saveCfg({ locs: S.cfg.locs.filter((y) => y.id !== id), ...(S.cfg.lim[id] ? { lim: { [id]: deleteField() } } : {}) });
  toast("ลบแล้ว"); setTimeout(renderSettings, 50);
}
async function bulkAdd(l, txt) {
  const lines = txt.split("\n").map((x) => x.trim()).filter(Boolean), mk = (k) => k[0] + newId().slice(0, 7), out = { [l]: [...S.cfg[l]] }; let n = 0;
  if (l === "depts") {
    out.secs = [...S.cfg.secs]; let sec = null;
    for (const x of lines) {
      const name = x.replace(/^-\s*/, "").slice(0, 80);
      if (!x.startsWith("-")) { sec = out.secs.find((s) => s.name === name); if (!sec) { out.secs.push((sec = { id: mk("secs"), name })); n++; } }
      else if (!sec) throw { say: "บรรทัดแรกต้องเป็นชื่อส่วน ไม่ขึ้นต้นด้วย -" };
      else if (!out.depts.some((d) => d.name === name && d.sec === sec.id)) { out.depts.push({ id: mk("depts"), name, sec: sec.id }); n++; }
    }
  } else for (const x of lines) if (!out[l].some((y) => y.name === x)) { out[l].push({ id: mk(l), name: x.slice(0, 80) }); n++; }
  await saveCfg(out); toast(`เพิ่ม ${n} รายการ`); setOpen = l; setTimeout(renderSettings, 0);
}
async function exportCsv() {
  const ds = (await getDocs(collection(db, "tasks"))).docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => a.at - b.at);
  const cell = (v) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const day = (ms) => ms ? new Date(ms).toLocaleString("sv-SE").slice(0, 16) : "";
  const R = [["ชื่องาน", "รายละเอียด", "สถานที่", "ส่วน", "แผนก", "ผู้รับผิดชอบ", "ผู้สั่งงาน", "สร้างโดย", "สร้างเมื่อ", "กำหนดเสร็จ", "สถานะ", "ติดอะไรอยู่", "ด่วน", "ประชุม", "เสร็จเมื่อ", "จำนวนรูป", "จำนวนความเห็น", "ความเห็นล่าสุด", "ลิงก์"],
    ...ds.map((t) => [t.t, t.d, nm("locs", t.loc), nm("secs", secOf(t.dept)), nm("depts", t.dept), t.to && who(t.to), who(t.by), who(t.cr), day(t.at), t.due, ST[t.st], t.why, t.urg ? "ด่วน" : "", t.meets.map((m) => nm("meets", m)).join(", "), day(t.doneAt), t.ph.length, t.cm, t.lc?.x, `${location.origin}${location.pathname}#/t/${t.id}`])];
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + R.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
  a.download = `GA360_${today()}.csv`; a.click(); toast(`Export ${ds.length} งาน`);
}

// ---------- หน้ารอ ----------
function renderWait() {
  const off = S.me?.role === "off", no = S.me === null;
  view.innerHTML = `<section class="card auth"><h2>${no ? "อีเมลนี้ยังสมัครไม่ได้" : off ? "บัญชีถูกปิดการใช้งาน" : "รอผู้ดูแลอนุมัติ"}</h2>
    <p class="note"><b>${esc(S.me?.name || user.displayName || "")}</b><br>${esc(user.email)}</p>
    <p>${no ? "ใช้อีเมลบริษัท หรือให้ผู้ดูแลเพิ่มอีเมลนี้ในรายชื่อก่อน" : off ? "ติดต่อผู้ดูแลถ้าต้องการใช้งานอีก" : "ยืนยันอีเมลแล้ว เมื่อผู้ดูแลอนุมัติ หน้านี้จะเปิดแอปให้เอง"}</p>
    ${no ? `<button class="btn pri" id="re">ลองอีกครั้ง</button>` : ""}<button class="btn" id="out">ออกจากระบบ</button></section>`;
  $("#out").onclick = logout; if (no) $("#re").onclick = () => { tried = false; stopData(); startMe(); };
}

function renderHelp() {
  view.innerHTML = `<section class="card"><h2>คู่มือ</h2>${HELP.map(([t, h]) => `<h3>${t}</h3>${h}`).join("")}
    <h3>ประวัติการแก้ไข</h3><ul>${CHANGELOG.map(([v, t]) => `<li><b>v${v}</b> ${t}</li>`).join("")}</ul>
    <a href="#/">กลับ</a></section>`;
}

const loading = () => {
  if (!S.err) { view.innerHTML = `<p class="center muted">กำลังโหลด…</p>`; return; }
  view.innerHTML = `<section class="card auth"><h2>เปิดข้อมูลไม่ได้</h2><p>${esc(S.err)}</p><button class="btn pri" id="re">ลองอีกครั้ง</button><button class="btn" id="out">ออกจากระบบ</button></section>`;
  $("#re").onclick = (e) => run(e.target, async () => { await user.getIdToken(true); stopData(); tried = false; route(); });
  $("#out").onclick = logout;
};
function nav(h) {
  const on = !!user?.emailVerified && !!ROLES[S.me?.role];
  $("#nav").hidden = !on; if (!on) return;
  document.body.classList.toggle("noadd", S.me.role === "exec");
  $("#nav").querySelectorAll("a").forEach((a) => { const c = a.getAttribute("href") === h || (a.dataset.home && h.startsWith("#/t/")); a.classList.toggle("on", !!c); c ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); });
  $("#np0").textContent = isAdmin() && S.pend.length ? S.pend.length : "";
}
let lastHash = null;
function route() {
  const h = location.hash || "#/";
  if (h !== lastHash) { scrollTo(0, 0); lastHash = h; }
  if (!h.startsWith("#/t/")) closeTask();
  nav(h);
  if (h === "#/help") return renderHelp();
  if (!ready) return;
  if (!user) return ({ "#/signup": renderSignup, "#/forgot": renderForgot }[h] || renderLogin)();
  if (!user.emailVerified) return renderVerify();
  if (S.me === undefined) { if (!S.err) startMe(); return loading(); }
  if (!ROLES[S.me?.role]) return renderWait();
  if (!S.cfg || !S.qs.length) return loading();
  if (h.startsWith("#/t/")) return openTask(h.slice(4));
  if (h.startsWith("#/edit/")) return renderForm(h.slice(7));
  if (h === "#/new" && S.me.role !== "exec") return renderForm();
  return ({ "#/mine": renderMine, "#/meet": renderMeet, "#/settings": renderSettings }[h] || renderList)();
}
// ข้อมูลเปลี่ยน: วาดใหม่เฉพาะหน้าที่ไม่ได้กำลังพิมพ์
let softT, drawn = "";
function soft() {
  clearTimeout(softT);
  softT = setTimeout(() => {
    const h = location.hash || "#/"; nav(h);
    const typing = h === "#/new" || h.startsWith("#/edit/") || h === "#/help" || (h === "#/settings" && (setOpen || document.querySelector("dialog")));
    if (view.querySelector(".center") && !view.querySelector(".tools,.stats,form")) return route();
    if (typing) return;
    if (document.activeElement?.id === "q") return drawList();
    if (h === "#/" && document.activeElement?.closest?.(".panel")) return drawList();
    const y = scrollY; route(); scrollTo(0, y);
  }, 60);
}

async function checkUpdate() {
  try {
    const { v } = await (await fetch("version.json?t=" + Date.now(), { cache: "no-store" })).json();
    if (v === APP_VERSION || $(".updbar")) return;
    const b = document.createElement("button");
    b.className = "updbar"; b.textContent = "มีเวอร์ชันใหม่ แตะเพื่ออัปเดต";
    b.onclick = async () => { await fetch("./", { cache: "reload" }).catch(() => {}); location.reload(); };
    document.body.prepend(b);
  } catch {}
}

$("#ver").textContent = "v" + APP_VERSION;
addEventListener("hashchange", route);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { check(false); checkUpdate(); } });
onAuthStateChanged(auth, (u) => { ready = true; user = u; if (!u) { mailNote = ""; stopData(); } if (!signingUp) route(); if (u) check(false); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
route(); checkUpdate();
