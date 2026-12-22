// GA360 — ติดตามงานฝ่าย General Affairs
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendEmailVerification, sendPasswordResetEmail, updateProfile, signOut }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js";

const APP_VERSION = "0.1";
const CHANGELOG = [
  ["0.1", "หน้าสมัคร ล็อกอิน ยืนยันอีเมล และลืมรหัสผ่าน (รุ่นทดสอบอีเมล)"],
];
const HELP = [
  ["สมัครใช้งาน", `<ol><li>กด <b>สมัครใช้งาน</b> แล้วกรอกชื่อ อีเมลบริษัท และตั้งรหัสผ่านใหม่อย่างน้อย 8 ตัว</li>
    <li>เปิดอีเมลบริษัท หาอีเมลจาก GA360 แล้วกดลิงก์ยืนยัน</li><li>กลับมาที่แอป กด <b>ยืนยันแล้ว ตรวจอีกครั้ง</b></li></ol>
    <p>อย่าใช้รหัสผ่านเดียวกับอีเมลบริษัท</p>`],
  ["ไม่ได้รับอีเมล", `<ul><li>รอ 2–3 นาที แล้วดูในโฟลเดอร์ Junk หรือ Spam</li><li>กด <b>ส่งอีเมลอีกครั้ง</b></li></ul>`],
  ["ลิงก์บอกว่าหมดอายุหรือใช้แล้ว", `<p>ระบบอีเมลบริษัทอาจเปิดลิงก์ตรวจก่อนคุณ กลับมาที่แอปแล้วกด <b>ยืนยันแล้ว ตรวจอีกครั้ง</b> ถ้ายังไม่ผ่านให้ส่งอีเมลใหม่</p>`],
  ["ลืมรหัสผ่าน", `<p>หน้าเข้าสู่ระบบ กด <b>ลืมรหัสผ่าน</b> แล้วทำตามลิงก์ในอีเมล</p>`],
];

const auth = getAuth(initializeApp(firebaseConfig));
auth.languageCode = "th";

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
    <ol><li>เปิดอีเมล หาอีเมลจาก GA360 (ดูใน Junk ด้วย)</li><li>กดลิงก์ยืนยันในอีเมล</li><li>กลับมากดปุ่มด้านล่าง</li></ol>
    <button class="btn pri" id="chk">ยืนยันแล้ว ตรวจอีกครั้ง</button>
    <button class="btn" id="again">ส่งอีเมลอีกครั้ง</button><button class="btn" id="out">ออกจากระบบ</button></section>`;
  $("#chk").onclick = () => check(true);
  $("#again").onclick = async (e) => { e.target.disabled = true; await sendMail(user); route(); };
  $("#out").onclick = () => signOut(auth);
}

async function check(tell) {
  if (!user || user.emailVerified) return;
  try {
    await user.reload();
    if (user.emailVerified) { await user.getIdToken(true); route(); }
    else if (tell) toast("ยังไม่พบการยืนยัน กดลิงก์ในอีเมลก่อน");
  } catch (e) { if (tell) toast(errText(e)); }
}

function renderHome() {
  view.innerHTML = `<section class="card auth"><h2>ยืนยันอีเมลสำเร็จ</h2>
    <p class="note"><b>${esc(user.displayName || "")}</b><br>${esc(user.email)}</p>
    <p>อีเมลนี้ใช้กับ GA360 ได้ ส่วนติดตามงานกำลังสร้าง เมื่อเปิดใช้แล้วเข้าด้วยบัญชีนี้ได้เลย</p>
    <button class="btn" id="out">ออกจากระบบ</button></section>`;
  $("#out").onclick = () => signOut(auth);
}

function renderHelp() {
  view.innerHTML = `<section class="card"><h2>คู่มือ</h2>${HELP.map(([t, h]) => `<h3>${t}</h3>${h}`).join("")}
    <h3>ประวัติการแก้ไข</h3><ul>${CHANGELOG.map(([v, t]) => `<li><b>v${v}</b> ${t}</li>`).join("")}</ul>
    <a href="#/">กลับ</a></section>`;
}

function route() {
  if (location.hash === "#/help") return renderHelp();
  if (!ready) return;
  if (!user) return ({ "#/signup": renderSignup, "#/forgot": renderForgot }[location.hash] || renderLogin)();
  return user.emailVerified ? renderHome() : renderVerify();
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
onAuthStateChanged(auth, (u) => { ready = true; user = u; if (!u) mailNote = ""; if (!signingUp) route(); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
route(); checkUpdate();
