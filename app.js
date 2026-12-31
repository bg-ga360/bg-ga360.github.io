// GA360 — ติดตามงานฝ่าย General Affairs
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendEmailVerification, sendPasswordResetEmail, updateProfile, signOut }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, terminate, clearIndexedDbPersistence,
  doc, collection, query, where, onSnapshot, getDoc, getDocFromCache, getDocs, setDoc, updateDoc, deleteDoc, writeBatch,
  deleteField, arrayUnion, increment, limit, Bytes }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const APP_VERSION = "1.37";
// บันทึกเวอร์ชันสำหรับผู้พัฒนา ไม่แสดงในแอป
const CHANGELOG = [
  ["1.37", "ส่ง LINE ทีละงานพร้อมรูปได้"],
  ["1.36", "แตะเลือกงานในหน้าหลักแล้วส่งออกเป็น PDF, Excel หรือข้อความ LINE (ข้อความยาวแบ่งเป็นส่วนให้)"],
  ["1.35", "หน้ารายละเอียดงาน: ปุ่มก่อนหน้า/ถัดไป เลื่อนดูงานตามรายการที่กรองไว้ พร้อมเลขบอกว่าเป็นงานที่เท่าไหร่จากทั้งหมด"],
  ["1.34", "จอคอมพิวเตอร์: รายการงานเรียงแถวเดียว งานละ 1 บรรทัด ไล่จากบนลงล่าง มือถือเหมือนเดิม"],
  ["1.33", "หน้าสมัครใช้ Gmail ได้ ไม่ต้องเป็นอีเมลบริษัท ผู้ดูแลเปิดหรือปิดรับ Gmail ได้ในตั้งค่า"],
  ["1.32", "รายงาน PDF ของงานที่เลือก มีตารางสรุป รายละเอียด และรูปแนบ ส่งให้คนนอกระบบทาง LINE ได้"],
  ["1.31", "หน้าหลัก: เลือก Area แล้วมีแถวที่ 2 ให้เลือกสาขาหรือรายการย่อยของ Area นั้น"],
  ["1.30", "หน้าแก้ไขผู้ใช้บอกเหตุผลเมื่อตั้งสิทธิ์ตามสถานที่ไม่ได้ เช่น เป็นผู้ดูแล"],
  ["1.29", "ตั้งสิทธิ์รายคน: มีปุ่มเลือกทั้ง Area ได้ในแตะเดียว"],
  ["1.28", "ผู้ดูแลตั้งได้ว่าผู้ใช้แต่ละคนเห็นงานของสถานที่ไหน และแก้ได้ทุกงานที่ไหน (ต้อง Publish firestore.rules)"],
  ["1.27", "หน้าแชร์แอปให้เพื่อน มีลิงก์และ QR Code"],
  ["1.26", "แนบรูป HEIC และรูปขนาดใหญ่จากมือถือได้ ถ้าเปิดไม่ได้จะบอกชนิดและขนาดไฟล์"],
  ["1.25", "ทุกคนเพิ่มประเภทงานใหม่ได้จากหน้าตั้งค่า (แก้ไขและลบยังเป็นของผู้ดูแล)"],
  ["1.24", "ปุ่มลบประเภทงานในหน้าตั้งค่า (เฉพาะผู้ดูแล) งานเก่ายังแสดงชื่อประเภทเดิม"],
  ["1.23", "ปุ่มบ้านตรงกลางแถบล่างมีวงกลมกรอบสีน้ำเงินล้อม ให้เด่นขึ้น"],
  ["1.22", "ปุ่มบ้านตรงกลางแถบล่างไม่มีพื้นสีน้ำเงินแล้ว เหลือแค่ไอคอนรูปบ้าน"],
  ["1.21", "ย้ายปุ่มแก้ไขและลบจากการ์ดในรายการ ไปอยู่มุมขวาบนของหน้ารายละเอียดงาน"],
  ["1.20", "ปุ่มสร้างงานย้ายไปซ้ายสุดของแถบล่าง ปุ่มตรงกลางเป็นรูปบ้านกลับหน้าหลักได้ ไม่มีชื่อปุ่ม"],
  ["1.19", "ปุ่มแก้ไข (ดินสอ) และลบ (ถังขยะ) บนการ์ดงาน ยืนยัน 2 ครั้งก่อนลบ งานที่ลบอยู่ในถังขยะ 30 วัน กู้คืนหรือล้างถังขยะได้"],
  ["1.18", "กระดิ่งแจ้งเตือนบนหัวแอป เมื่อมีคนมอบหมายงานให้ หรือมีความเห็นใหม่ในงานที่รับผิดชอบ"],
  ["1.17", "ปุ่มตัวกรองเป็นรูปกรวย ติดสีเมื่อกรองอยู่"],
  ["1.16", "ปุ่มตัวกรองอยู่บรรทัดเดียวกับช่องค้นหา มีไอคอนกรวยเมื่อกรองอยู่ สีบอกชั้นที่กำลังเลือก และปุ่มปิดถอยทีละชั้น"],
  ["1.15", "ตั้งค่าสถานที่ย่อและเปิดตามลำดับชั้นได้ · หน้าแรกมีปุ่มเลือกตาม Area และรวมตัวกรองไว้ในปุ่มตัวกรอง · เลือกรูปแบบวันที่ ไทย พ.ศ. หรืออังกฤษ ค.ศ. ได้ · คู่มือไม่แสดงประวัติเวอร์ชัน"],
  ["1.14", "วันที่บนหัวแอปเป็นภาษาอังกฤษ"],
  ["1.13", "เอาปุ่มคู่มือออกจากหัวแอป เปิดคู่มือได้จากเมนูในหน้าตั้งค่า"],
  ["1.12", "เปลี่ยนปุ่มคู่มือเป็นรูปหนังสือ และแสดงวันที่วันนี้ที่หัวแอป"],
  ["1.11", "ปรับไฟล์ติดตั้งและไอคอนแอป เพื่อแก้ปัญหา Android บางเครื่องติดตั้งแล้วไอคอนไม่ขึ้น"],
  ["1.10", "แสดงชื่อผู้ใช้ที่แถบด้านบน และเพิ่มปุ่มตรวจเวอร์ชันในหน้าตั้งค่า"],
  ["1.9", "เพิ่มประเภทงาน (ผู้ดูแลเพิ่มและแก้เองได้) และแยกตัวกรองเป็น สถานที่ ประเภทงาน ส่วน/แผนก และผู้รับผิดชอบ ติ๊กได้หลายรายการ"],
  ["1.8", "ช่องเลือกเปิดรายการใต้ช่อง แตะครั้งเดียวค่าลงช่องทันที ไม่มีหน้าต่างเครื่องหมายถูกเด้ง"],
  ["1.7", "Staff เห็นงานข้ามแผนกได้ (งาน 🔒 ยังเห็นเฉพาะคนที่เลือกไว้)"],
  ["1.6", "สถานที่เป็นลำดับชั้น 5 ระดับ (Area สาขา อาคาร จุดย่อย ห้อง) เลือกกรองได้หลายที่ จำกัดคนเห็นสืบทอดลงรายการย่อย"],
  ["1.5", "ลบสถานที่ที่ไม่มีงานใช้ได้ และเรียงสถานที่ตามตัวอักษร"],
  ["1.4", "ใช้ไอคอนเมนูแบบเดิม (v1.1)"],
  ["1.3", "ไอคอนเมนูด้านล่างเป็นสีน้ำเงินชุดเดียวกับธีม"],
  ["1.2", "เปลี่ยนสีหลักและไอคอนเป็นสีน้ำเงิน BG"],
  ["1.1", "แก้ปัญหาขึ้นว่าไม่มีสิทธิ์หลังเพิ่งยืนยันอีเมล และเพิ่มปุ่มลองอีกครั้ง"],
  ["1.0", "เปิดใช้ติดตามงาน: สร้างและมอบงาน สถานะ รูปก่อน/หลัง ความเห็น หน้าประชุม แชร์ไป LINE บทบาท 4 แบบ ตั้งค่าสถานที่และแผนก Export"],
  ["0.1", "หน้าสมัคร ล็อกอิน ยืนยันอีเมล และลืมรหัสผ่าน"],
];
const HELP = [
  ["สมัครใช้งาน", `<ol><li>กด <b>สมัครใช้งาน</b> กรอกชื่อ อีเมล (แนะนำ Gmail) และตั้งรหัสผ่านใหม่อย่างน้อย 8 ตัว (อย่าใช้ซ้ำกับรหัสผ่านของอีเมล)</li>
    <li>เปิดอีเมล หาอีเมลจาก GA360 <b>ถ้าไม่เจอให้ดูใน Junk Email</b> แล้วกดลิงก์ยืนยัน</li>
    <li>กลับมาที่แอป กด <b>ยืนยันแล้ว ตรวจอีกครั้ง</b> แล้วรอผู้ดูแลอนุมัติ</li></ol>
    <p>ถ้าลิงก์บอกว่าหมดอายุหรือใช้แล้ว ให้ลองกดตรวจอีกครั้งก่อน ถ้ายังไม่ผ่านค่อยส่งอีเมลใหม่ · ถ้าขึ้นว่า <b>อีเมลนี้ยังสมัครไม่ได้</b> ให้แจ้งผู้ดูแล</p><p><b>ผู้ดูแล:</b> ตั้งค่า → อีเมลที่สมัครได้ → <b>เปิดรับ Gmail ทุกคน</b> กดครั้งเดียว ทุกคนที่สมัครยังต้องรอผู้ดูแลอนุมัติก่อนเห็นงาน</p>`],
  ["ชื่อผู้ใช้และเวอร์ชัน", `<ul><li>ชื่อของคุณอยู่แถบด้านบน แตะเพื่อไปหน้าตั้งค่า</li><li>วันที่วันนี้อยู่ใต้ชื่อแอป</li><li><b>รูปแบบวันที่:</b> หน้าตั้งค่า เลือก <b>ภาษาไทย พ.ศ.</b> (23 ธ.ค. 2569) หรือ <b>ภาษาอังกฤษ ค.ศ.</b> (23 Dec 2026) มีผลทุกหน้า ข้อความที่แชร์ และไฟล์ Export · จำแยกแต่ละเครื่อง · หน้าปฏิทินที่เด้งตอนเลือกวันใช้ภาษาตามมือถือ</li><li>เปิดคู่มือได้ที่ ตั้งค่า → คู่มือการใช้งาน</li><li>หน้าตั้งค่า กด <b>ตรวจเวอร์ชัน</b> ถ้ามีเวอร์ชันใหม่ กดปุ่มเดิมอีกครั้งเพื่ออัปเดต</li></ul>`],
  ["แจ้งเตือน 🔔", `<ul><li>กระดิ่งอยู่หลังชื่อคุณบนแถบด้านบน <b>ตัวเลข</b> = เรื่องที่ยังไม่ได้อ่าน</li><li>เตือนเมื่อ <b>มีคนมอบหมายงานให้</b> หรือ <b>มีคนเขียนความเห็น</b> ในงานที่คุณรับผิดชอบ (สิ่งที่คุณทำเองไม่เตือน)</li><li>แตะกระดิ่ง แล้วแตะรายการเพื่อเปิดงาน ถ้าเป็นความเห็น จอจะเลื่อนไปที่ความเห็นให้ และความเห็นใหม่จะมีพื้นสีฟ้า</li><li>เปิดงานแล้วถือว่าอ่านแล้ว · จำแยกแต่ละเครื่อง</li><li>ตัวเลขขึ้นเมื่อเปิดแอปอยู่หรือเปิดเข้ามา <b>ยังไม่เด้งเตือนบนหน้าจอมือถือตอนปิดแอป</b> · นับเฉพาะงานที่ยังไม่เสร็จ</li></ul>`],
  ["เปิดข้อมูลไม่ได้", `<p>กด <b>ลองอีกครั้ง</b> ถ้ายังไม่ได้ให้ออกจากระบบแล้วเข้าใหม่</p>`],
  ["ติดตั้งบนมือถือ", `<ul><li><b>Android:</b> เปิดด้วย Chrome กดจุด 3 จุด → เพิ่มลงในหน้าจอหลัก (บางเครื่องชื่อ Install and create shortcut) → Install ถ้าไอคอนไม่ขึ้น ให้เลือก Create shortcut แทน</li><li><b>iPhone:</b> เปิดด้วย Safari กดปุ่มแชร์ → เพิ่มไปยังหน้าจอโฮม</li></ul><p>ถ้าแอปเปลี่ยนสีแล้ว แต่แถบขอบจอล่างหรือไอคอนยังเป็นสีเดิม ให้ถอนแอปออกแล้วเพิ่มใหม่ ข้อมูลไม่หาย</p>`],
  ["บทบาท", `<ul><li><b>ผู้ดูแล:</b> ทำได้ทุกอย่าง อนุมัติคนเข้า ตั้งค่า ลบและกู้คืนงาน</li>
    <li><b>หัวหน้า:</b> สร้างและมอบงาน แก้ได้เฉพาะงานที่ตัวเองสร้าง สั่ง หรือรับผิดชอบ และงานที่ยังรอมอบหมาย</li>
    <li><b>ผู้บริหาร:</b> ดูและให้ความเห็น แต่แก้งานไม่ได้</li>
    <li><b>Staff:</b> สร้างงาน เห็นงานทุกแผนก แก้ได้เฉพาะงานที่ตัวเองรับผิดชอบ หรืองานที่สร้างแล้วยังไม่มีคนรับ</li></ul>
    <p>งานที่มี 🔒 เห็นเฉพาะคนที่ผู้ดูแลเลือกไว้ · ผู้ดูแลตั้งเพิ่มรายคนได้ว่าเห็นงานของสถานที่ไหน และแก้ได้ทุกงานที่ไหน ดูของตัวเองได้ที่หน้าตั้งค่า</p>`],
  ["สร้างและมอบงาน", `<p>แถบล่างซ้ายสุดคือ <b>＋ สร้างงาน</b> · กดปุ่ม <b>🏠</b> ตรงกลางเพื่อกลับหน้าหลักได้ทุกเมื่อ</p><p>กด <b>＋</b> กรอกชื่องานกับสถานที่ เลือกประเภทงาน (ไม่เลือกก็ได้) (แตะช่องแล้วแตะรายการ ค่าลงช่องทันที · เลือกทีละระดับ หยุดที่ระดับไหนก็ได้) แล้วเลือกผู้รับผิดชอบ ถ้าไม่เลือก งานจะไปอยู่ที่ <b>รอมอบหมาย</b> ให้หัวหน้ามอบต่อ แผนกของงานตามแผนกของผู้รับผิดชอบเสมอ</p>`],
  ["กรองงาน", `<ul><li><b>ปุ่มพื้นที่ (แถวบนสุด):</b> แตะชื่อ Area เพื่อดูเฉพาะพื้นที่นั้น แตะซ้ำหรือแตะ <b>ทุกพื้นที่</b> เพื่อกลับมาดูทั้งหมด · Area ที่เพิ่มในตั้งค่าจะขึ้นเอง</li>
    <li><b>แถวที่ 2:</b> เลือก Area แล้ว รายการย่อยของ Area นั้น (เช่น สาขา) จะโผล่ใต้แถวแรก แตะเพื่อดูเฉพาะที่นั้น แตะซ้ำหรือแตะ <b>ทั้งหมด</b> เพื่อกลับมาดูทั้ง Area</li>
    <li><b>ตัวกรอง:</b> ปุ่มรูปกรวยข้างช่องค้นหา (เป็นสีน้ำเงินเมื่อกรองอยู่) กดแล้วเลือกกลุ่ม <b>สถานที่</b> <b>ประเภทงาน</b> <b>ส่วน/แผนก</b> หรือ <b>ผู้รับผิดชอบ</b> ติ๊กได้หลายรายการ ใช้พร้อมกันได้</li>
    <li>ในแผง <b>สีน้ำเงิน</b> = ชั้นที่กำลังเปิดเลือกอยู่ · <b>รูปกรวย</b> หลังชื่อกลุ่ม = กลุ่มนั้นมีการกรองค้างอยู่</li>
    <li><b>ล้าง</b> = เลิกกรองกลุ่มที่เปิดอยู่ (ถ้าไม่ได้เปิดกลุ่มไหน ล้างทุกกลุ่ม) · <b>ปิด</b> = ถอยทีละชั้น เช่น รายการย่อยของสถานที่ → กลุ่ม → แผงตัวกรอง โดยยังกรองอยู่</li>
    <li><b>สถานที่:</b> ติ๊กตัวแม่ = รวมรายการย่อยทั้งหมด · กด ▸ เพื่อเปิดดูรายการย่อย · เครื่องจะจำที่เลือกไว้</li><li><b>ส่วน/แผนก:</b> ติ๊กส่วน = รวมทุกแผนกในส่วนนั้น</li><li>กด <b>เฉพาะงานด่วน</b> เพื่อดูแต่งานด่วน</li></ul>`],
  ["เลื่อนดูงานทีละงาน", `<ul><li>แตะงานจากรายการ แล้วกด <b>‹ ก่อนหน้า</b> หรือ <b>ถัดไป ›</b> ด้านบนเพื่อไปงานอื่นในรายการเดียวกัน ตามตัวกรองและลำดับที่เห็นตอนแตะ</li><li>ตัวเลขตรงกลาง เช่น <b>3 / 12</b> = งานที่ 3 จากทั้งหมด 12 งานในรายการนั้น</li><li>ใช้ได้กับหน้าหลัก งานของฉัน และประชุม · บนคอมพิวเตอร์กดลูกศร ← → ได้</li><li>กดย้อนกลับของเครื่องครั้งเดียว = กลับไปที่รายการ</li><li>ถ้าเปิดงานจากลิงก์หรือแจ้งเตือน จะไม่มีแถบนี้</li></ul>`],
  ["อัปเดตงาน", `<ul><li>เปิดงาน แล้วกดสถานะ ยังไม่เริ่ม / กำลังทำ / ติดปัญหา / เสร็จ</li><li>ติดปัญหาต้องบอกว่าติดอะไรอยู่ 1 บรรทัด</li>
    <li>แนบรูปก่อนและหลังรวมกันไม่เกิน 4 รูป แอปย่อให้เอง รูปต้นฉบับยังอยู่ในมือถือ</li><li>ใช้รูป JPG, PNG และ HEIC ได้ รูป HEIC ครั้งแรกใช้เวลานานกว่าปกติ เพราะต้องโหลดตัวแปลง</li><li>เลยกำหนด แอปคำนวณให้</li></ul>`],
  ["แก้ไข ลบ และกู้คืนงาน", `<ul><li>แตะงานเพื่อเปิดรายละเอียด ปุ่มอยู่มุมขวาบน: <b>✏️</b> แก้ไข (เห็นเฉพาะงานที่คุณมีสิทธิ์แก้) · <b>🗑️</b> ลบ (เฉพาะผู้ดูแล)</li>
    <li>ก่อนลบแอปถาม <b>2 ครั้ง</b> ปุ่มครั้งที่สองสลับที่กัน กันแตะซ้ำโดยไม่ตั้งใจ</li>
    <li>งานที่ลบไปอยู่ที่ <b>ตั้งค่า → 🗑️ ถังขยะ</b> พร้อมรูปและความเห็น กด <b>กู้คืน</b> เพื่อเอากลับมาได้ภายใน 30 วัน</li>
    <li>ครบ 30 วันแล้วลบถาวร โดยแอปลบให้ตอนที่ผู้ดูแลคนใดคนหนึ่งเปิดแอป</li>
    <li><b>ล้างถังขยะ</b> = ลบถาวรทุกงานในถังทันที ถาม 2 ครั้งเช่นกัน และกู้คืนไม่ได้</li></ul>`],
  ["แชร์แอปให้เพื่อน", `<p>ไปที่ <b>ตั้งค่า → 📲 แชร์แอปให้เพื่อน</b> ให้เพื่อนใช้กล้องมือถือสแกน <b>QR Code</b> หรือกด <b>คัดลอกลิงก์</b> / <b>ส่งไป LINE</b> · เพื่อนต้องสมัครและรอผู้ดูแลอนุมัติก่อนจึงเห็นงาน</p>`],
  ["ใช้คู่กับ LINE", `<p>คุยและส่งรูปใน LINE ได้ตามปกติ แต่ <b>งานที่ต้องตาม ต้องอยู่ในแอป</b> เปิดงานแล้วกด <b>แชร์ไป LINE</b> เพื่อส่งสรุปพร้อมลิงก์เข้ากลุ่ม งานที่มี 🔒 แชร์ไม่ได้</p>`],
  ["ส่งออกงาน: PDF, Excel, LINE", `<p>ใช้ส่งงานให้คนที่ไม่ได้อยู่ในระบบ เช่น เลขา</p><ol><li>หน้าหลัก กด <b>☑️ เลือกงานเพื่อส่งออก</b></li><li>แตะการ์ดทีละงาน หรือกด <b>ทั้งหมด</b> เพื่อเลือกทุกงานที่แสดงตามตัวกรอง (เปลี่ยนตัวกรองแล้วเลือกเพิ่มได้ ที่เลือกไว้ไม่หาย)</li><li>กด <b>ส่งออก</b> แล้วเลือก <b>PDF</b> <b>Excel</b> หรือ <b>ข้อความ LINE</b> แล้วกด <b>สร้าง</b></li></ol><ul><li><b>PDF:</b> ตารางสรุป รายละเอียด และรูปก่อน/หลัง ติ๊กใส่ความเห็นได้</li><li><b>Excel:</b> ตารางงาน ไม่มีรูป · ถ้าไม่มีปุ่มส่ง ให้กดบันทึกไฟล์แล้วแนบใน LINE</li><li><b>ส่งทีละงานพร้อมรูป:</b> เลือก ข้อความ LINE แล้วติ๊ก <b>ส่งทีละงาน พร้อมรูป</b> กด <b>① ส่งข้อความ</b> เลือกแชท แล้วกลับมากด <b>② ส่งรูป</b> จากนั้นกด <b>ถัดไป</b></li><li><b>ข้อความ LINE:</b> ถ้ายาวเกินแอปแบ่งเป็นส่วนให้ ส่งทีละส่วน · คนรับอาจต้องแตะ “อ่านทั้งหมด” ถ้าข้อความยาว · งานเยอะมากใช้ PDF หรือ Excel อ่านง่ายกว่า</li></ul><p>งานที่มี 🔒 ไม่ส่งออกจากหน้านี้ · ส่งออกไปแล้วเรียกคืนไม่ได้ ตรวจก่อนส่ง</p>`],
  ["ประชุม", `<p>เมนู <b>ประชุม</b> เลือกชื่อการประชุม จะเห็นงานติดปัญหาและเลยกำหนดก่อน ตามด้วยงานค้าง และงานที่เสร็จใน 7 วัน</p>`],
  ["เพิ่มประเภทงาน (ทุกคน)", `<p>ไปที่ <b>ตั้งค่า → ประเภทงาน → เพิ่มประเภทงาน</b> พิมพ์ชื่อแล้วบันทึก ทุกคนเลือกใช้ได้ทันที · แก้ชื่อ ซ่อน หรือลบ ให้แจ้งผู้ดูแล</p>`],
  ["ตั้งค่า (ผู้ดูแล)", `<ul><li>อนุมัติคน เลือกบทบาทและแผนก</li><li><b>สิทธิ์รายคนตามสถานที่:</b> (ใช้กับหัวหน้า ผู้บริหาร และ Staff ส่วนผู้ดูแลเห็นทุกที่เสมอ) ผู้ใช้ → แก้ไข เลือก <b>เห็นทุกสถานที่</b> หรือ <b>เฉพาะที่เลือก</b> แตะชื่อใน <b>เลือกทั้ง Area</b> เพื่อให้เห็นทุกที่ใน Area นั้น (แตะซ้ำ = เอาออก เลือกได้หลาย Area) หรือตั้งแต่ละที่เป็น <b>ไม่เห็น</b> / <b>ดู</b> (แก้ได้ตามบทบาทเดิม) / <b>แก้ได้ทุกงาน</b> (รวมงานของคนอื่น แต่ลบไม่ได้) · กด ▸ เพื่อตั้งชั้นย่อย ตั้งที่ตัวแม่แล้วรายการย่อยได้ตาม รวมถึงที่เพิ่มทีหลัง · งานที่คนนั้นสร้าง สั่ง หรือรับผิดชอบ ยังเห็นเสมอแม้อยู่นอกพื้นที่ · สถานที่ที่มี 🔒 ยังใช้รายชื่อของสถานที่นั้น</li><li>แก้สถานที่ ส่วน แผนก ประเภทงาน การประชุม และโดเมนอีเมล · รายการที่เลิกใช้ให้ <b>ซ่อน</b> งานเก่าจะไม่หาย</li><li><b>ลบประเภทงาน:</b> กด <b>ลบ</b> ท้ายรายการ งานใหม่จะเลือกประเภทนั้นไม่ได้ แต่งานเก่ายังแสดงชื่อเดิม · ลบผิด ให้เพิ่มชื่อเดิมกลับมา งานเก่าจะผูกกับประเภทนั้นเหมือนเดิม</li><li><b>สถานที่ 5 ระดับ:</b> Area › สาขา › อาคาร › จุดย่อย › ห้อง ข้ามระดับได้ เช่น Area › อาคาร · กด <b>＋</b> ท้ายรายการเพื่อเพิ่มข้างใต้ · กดแก้ไขเพื่อย้ายไปใต้ที่อื่น งานเดิมตามไปเอง</li>
    <li>เพิ่มหลายที่พร้อมกัน ใช้ - บอกความลึก เช่น บรรทัด "เหนือ" ตามด้วย "- สาขา 1" และ "-- อาคาร A"</li>
    <li>กด ▾ หน้าชื่อเพื่อย่อรายการย่อย ▸ เพื่อเปิด หรือกด <b>ย่อทั้งหมด</b> / <b>เปิดทั้งหมด</b></li>
    <li>สถานที่เรียงตามตัวอักษรให้เอง · <b>ซ่อน</b> ตัวแม่ = ซ่อนรายการย่อยทั้งหมด · <b>ลบ</b> ได้ถ้าไม่มีงานใช้และไม่มีรายการย่อย</li>
    <li><b>จำกัดคนเห็น:</b> เลือกคนที่เห็นงานของสถานที่หรือแผนกนั้น คนอื่นไม่เห็นเลย ยกเว้นผู้ดูแล · ตั้งที่สถานที่ไหน รายการย่อยข้างใต้ใช้รายชื่อเดียวกันหมด แก้ได้ที่ตัวแม่</li><li>Export เป็นไฟล์ CSV เปิดด้วย Excel ได้ (ไม่มีรูป และไม่รวมงานในถังขยะ) ควรทำเดือนละครั้งเพื่อสำรองข้อมูล</li></ul>`],
];
const ROLES = { admin: "ผู้ดูแล", head: "หัวหน้า", exec: "ผู้บริหาร", staff: "Staff" };
const ST = { new: "ยังไม่เริ่ม", doing: "กำลังทำ", stuck: "ติดปัญหา", done: "เสร็จ" };
const MAX_PH = 4;
// ประเภทงานตั้งต้น ใช้จนกว่าผู้ดูแลจะแก้รายการเอง
const TYPES = [{ id: "t_elec", name: "งานไฟฟ้า" }, { id: "t_water", name: "งานประปา" }, { id: "t_garden", name: "งานต้นไม้และสวน" }];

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
    <div class="links"><a href="#/signup">สมัครใช้งาน</a><a href="#/help">คู่มือ</a><a href="#/forgot">ลืมรหัสผ่าน</a></div></form>`;
  onForm((d) => signInWithEmailAndPassword(auth, d.email.trim(), d.pw));
}

function renderSignup() {
  view.innerHTML = `<form class="card auth"><h2>สมัครใช้งาน</h2>
    <label for="nm">ชื่อ-นามสกุล</label><input id="nm" name="name" autocomplete="name" maxlength="80" required>
    <label for="em">อีเมล (แนะนำ Gmail)</label><input id="em" name="email" type="email" autocomplete="username" required>
    <label for="pw">ตั้งรหัสผ่านใหม่ (อย่างน้อย 8 ตัว ห้ามซ้ำกับรหัสผ่านของอีเมล)</label><input id="pw" name="pw" type="password" autocomplete="new-password" minlength="8" required>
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
function savedLocs() { try { const v = JSON.parse(localStorage.getItem("ga360.loc")); return Array.isArray(v) ? v : []; } catch { return []; } }
const S = { sel: new Map(), picking: false, me: undefined, cfg: null, ppl: {}, qs: [], done: {}, pend: [], trash: [], err: "",
  f: { st: "open", loc: savedLocs(), type: [], dept: [], to: [], box: false, panel: "", open: new Set(), txt: "", urg: false }, mine: "to", meet: "" };
let starting = false, tried = false, unMe = null, unData = [], dataKey = "";
const D = (...p) => doc(db, ...p);
const uid = () => user.uid;
const isAdmin = () => S.me?.role === "admin";
const lower = (s) => String(s || "").trim().toLowerCase();

function stopData() { unMe?.(); unMe = null; unData.forEach((f) => f()); unData = []; dataKey = ""; Object.assign(S, { sel: new Map(), picking: false, me: undefined, cfg: null, ppl: {}, qs: [], done: {}, pend: [], trash: [], err: "" }); purged = ""; }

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
  // จำกัดสถานที่รายคน: งานที่เกี่ยวกับตัวเอง + งานของสถานที่ที่เห็นได้ (Firestore รับ in ได้ครั้งละ 30)
  const sl = S.me.sl;
  if (sl) return [mine, ...Array.from({ length: Math.ceil(sl.length / 30) }, (_, i) => query(T, where("lim", "==", false), where("loc", "in", sl.slice(i * 30, i * 30 + 30)), ...w))];
  return [query(T, where("lim", "==", false), ...w), query(T, where("lim", "==", true), where("see", "array-contains", uid()), ...w)];
}

function startData() {
  const key = JSON.stringify([S.me.role, S.me.dept, S.me.sl]);
  if (key === dataKey) return route();
  unData.forEach((f) => f()); unData = []; dataKey = key; S.qs = []; S.done = {};
  const bad = (e) => { S.err = errText(e); soft(); };
  unData.push(onSnapshot(D("meta", "config"), (s) => {
    const base = { locs: [], secs: [], depts: [], meets: [], types: TYPES, domains: [], lim: {} };
    if (!s.exists() && !s.metadata?.fromCache && isAdmin()) setDoc(D("meta", "config"), base).catch(bad);
    // ฐานข้อมูลเก่ายังไม่มี types: ผู้ดูแลเขียนรายการตั้งต้นให้ คนอื่นจึงเพิ่มต่อท้ายได้
    if (s.exists() && !s.data().types && !s.metadata?.fromCache && isAdmin()) saveCfg({ types: TYPES }).catch(bad);
    S.cfg = Object.assign(base, s.data());
    S.cfg.locs = treeSort(S.cfg.locs);
    // ประเภทที่ลบแล้วอยู่ท้ายเสมอ ลำดับของที่เหลือจึงไม่เพี้ยน
    S.cfg.types = [...S.cfg.types.filter((x) => !x.del), ...S.cfg.types.filter((x) => x.del)];
    if (s.exists()) S.f.loc = S.f.loc.filter((id) => byId("locs", id) && (isAdmin() || !S.me.sl || shownLocs().some((l) => l.id === id)));
    soft();
  }, bad));
  unData.push(onSnapshot(D("meta", "people"), (s) => { S.ppl = s.data()?.m || {};
    if (isAdmin() && !S.ppl[uid()] && !s.metadata?.fromCache) setDoc(D("meta", "people"), { m: { [uid()]: { n: S.me.name, r: "admin", d: S.me.dept || "" } } }, { merge: true }).catch(bad);
    soft(); }, bad));
  taskQueries(where("open", "==", true)).forEach((q, i) => {
    unData.push(onSnapshot(q, (s) => { if (s.docChanges().some((c) => c.type === "removed")) S.done = {}; S.qs[i] = new Map(s.docs.map((d) => [d.id, { id: d.id, ...d.data() }])); soft(); }, bad));
  });
  if (isAdmin()) unData.push(onSnapshot(query(collection(db, "users"), where("role", "==", "pending")), (s) => { S.pend = s.docs.map((d) => ({ id: d.id, ...d.data() })); soft(); }, bad));
  if (isAdmin()) {
    unData.push(onSnapshot(query(collection(db, "tasks"), where("delAt", ">", 0)), (s) => { S.trash = s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => b.delAt - a.delAt); S.done = {}; soft(); }, bad));
    purgeTrash();
  } else S.trash = [];
  route();
}

const openTasks = () => { const m = new Map(); S.qs.forEach((q) => q?.forEach((t, id) => m.set(id, t))); return [...m.values()].filter((t) => !t.delAt); };
const monKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
async function loadDone(mon, fresh) {
  if (S.done[mon] && !fresh) return S.done[mon];
  const m = new Map();
  for (const q of taskQueries(where("doneMon", "==", mon))) (await getDocs(q)).forEach((d) => m.set(d.id, { id: d.id, ...d.data() }));
  return (S.done[mon] = [...m.values()].filter((t) => !t.delAt).sort((a, b) => b.doneAt - a.doneAt));
}

// ---------- ตัวช่วย ----------
const today = () => { const d = new Date(); return `${monKey(d)}-${String(d.getDate()).padStart(2, "0")}`; };
// รูปแบบวันที่ (จำแยกเครื่อง): "en" = อังกฤษ ค.ศ. (ค่าเริ่มต้น) · "th" = ไทย พ.ศ. · ทุกวันที่ที่แสดงต้องผ่านฟังก์ชันชุดนี้
let dateLang = "en";
try { if (localStorage.getItem("ga360.date") === "th") dateLang = "th"; } catch {}
const dfmt = (d, o) => d.toLocaleString(dateLang === "th" ? "th-TH-u-ca-buddhist" : "en-GB", o);
const DMY = { day: "numeric", month: "short", year: "numeric" };
const fDay = (d) => dfmt(d, DMY);
const fDate = (s) => s ? fDay(new Date(s + "T00:00")) : "ไม่กำหนด";
const fTime = (ms) => dfmt(new Date(ms), { ...DMY, hour: "2-digit", minute: "2-digit" });
// ประวัติเก็บวันกำหนดเสร็จเป็น ปปปป-ดด-วว แล้วแปลงตอนแสดง · ประวัติเก่าเก็บเป็นข้อความ "5 ม.ค. 2026"
const TH_MON = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const DUE_RE = new RegExp(`(\\d{4}-\\d\\d-\\d\\d)|(\\d{1,2}) (${TH_MON.join("|").replace(/\./g, "\\.")}) (?:ค\\.ศ\\. )?(\\d{4})`, "g");
const logText = (x) => x.replace(/^กำหนดเสร็จ: .*$/m, (line) => line.replace(DUE_RE, (_, iso, d, m, y) => iso ? fDate(iso) : fDay(new Date(+y, TH_MON.indexOf(m), +d))));
const late = (t) => t.open && t.due && t.due < today();
const byId = (list, id) => (S.cfg?.[list] || []).find((x) => x.id === id);
const nm = (list, id) => byId(list, id)?.name || "";
const who = (u) => S.ppl[u]?.n || "ไม่ทราบชื่อ";
const deptName = (id) => nm("depts", id) || nm("secs", id);
const secOf = (id) => byId("depts", id)?.sec || id;
const live = (list) => (S.cfg?.[list] || []).filter((x) => list === "locs" ? !chain(x.id).some((y) => y.hide) : !x.hide);
// สถานที่เป็นลำดับชั้น: pa = id ตัวแม่ ("" = บนสุด) lv = 1–5 · ข้อมูลเก่าไม่มีสองช่องนี้
const LV = ["Area", "สาขา", "อาคาร", "จุดย่อย", "ห้อง"];
// เรียงเป็นต้นไม้ พี่น้องเรียง A–Z ก่อน แล้ว ก–ฮ (ข้ามสระหน้า)
function treeSort(locs) {
  const all = locs.map((l) => ({ ...l, pa: l.pa || "", lv: l.lv || 1 })).sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
  const ids = new Set(all.map((l) => l.id)), out = new Set();
  const walk = (pa) => all.forEach((l) => { if (!out.has(l) && (ids.has(l.pa) ? l.pa : "") === pa) { out.add(l); walk(l.id); } });
  walk(""); all.forEach((l) => out.add(l));
  return [...out];
}
// [บนสุด, …, ตัวเอง]
function chain(id) {
  const out = [];
  for (let l = byId("locs", id); l && !out.includes(l); l = byId("locs", l.pa)) out.unshift(l);
  return out;
}
const path = (id) => chain(id).map((l) => l.name).join(" › ");
const kids = (id) => S.cfg.locs.filter((l) => l.pa === id);
const desc = (id) => S.cfg.locs.filter((l) => l.id !== id && chain(l.id).some((x) => x.id === id));
// สิทธิ์รายคน (v1.28): users.sl = id ที่เห็น (ไม่มี = ทุกที่) users.el = id ที่แก้ได้ทุกงาน · ทั้งสองกางลูกหลานไว้ครบแล้ว
const seeLoc = (id) => isAdmin() || !S.me.sl || S.me.sl.includes(id);
const fullLoc = (id) => !!S.me.el?.includes(id);
// สถานที่ที่แสดงให้คนนี้เลือก: ที่เห็นได้ ตัวแม่ของที่นั้น และที่ของงานที่เกี่ยวกับตัวเอง
function shownLocs(tasks = true) {
  const all = live("locs"); if (isAdmin() || !S.me.sl) return all;
  const ids = new Set([...S.me.sl, ...(tasks ? openTasks().map((t) => t.loc) : [])].flatMap((id) => chain(id).map((l) => l.id)));
  return all.filter((l) => ids.has(l.id));
}
// กางสิทธิ์ที่ตั้งไว้ (pick = {id: "v" ดู | "e" แก้ได้ทุกงาน}) ลงรายการย่อยทุกตัว
function scopeOf(pick, all, locs) {
  const by = new Map(locs.map((l) => [l.id, l])), RK = { v: 1, e: 2 }, p = {}, sl = [], el = [];
  const top = (l, seen = new Set()) => { let n = all ? 1 : 0; for (; l && !seen.has(l.id); l = by.get(l.pa)) { seen.add(l.id); n = Math.max(n, RK[pick[l.id]] || 0); } return n; };
  locs.forEach((l) => { const n = top(l); if (n) sl.push(l.id); if (n === 2) el.push(l.id); if (pick[l.id] && RK[pick[l.id]] > top(by.get(l.pa))) p[l.id] = pick[l.id]; });
  return { pick: p, sl: all ? null : sl.sort(), el: el.sort() };
}
const scopeText = (p) => { const ps = Object.entries(p.pick || {}), t = (k) => ps.filter(([, v]) => v === k).map(([id]) => path(id)).filter(Boolean).join(", "), v = t("v"), e = t("e");
  return [p.sl ? `เห็นเฉพาะ: ${[v, e].filter(Boolean).join(", ") || "งานของตัวเอง"}` : "", e ? `แก้ได้ทุกงาน: ${e}` : ""].filter(Boolean); };
const limOf = (loc, dept) => S.cfg.lim[loc] || S.cfg.lim[dept] || null;
const newId = () => doc(collection(db, "tasks")).id;
const opts = (arr, sel, first) => (first !== undefined ? `<option value="">${esc(first)}</option>` : "") + arr.map(([v, t]) => `<option value="${esc(v)}"${v === sel ? " selected" : ""}>${esc(t)}</option>`).join("");
const deptOpts = (sel, first) => `<option value="">${esc(first)}</option>` + live("secs").map((s) => `<optgroup label="${esc(s.name)}"><option value="${s.id}"${s.id === sel ? " selected" : ""}>${esc(s.name)} (ทั้งส่วน)</option>${live("depts").filter((d) => d.sec === s.id).map((d) => `<option value="${d.id}"${d.id === sel ? " selected" : ""}>${esc(d.name)}</option>`).join("")}</optgroup>`).join("");
const people = (roles) => Object.entries(S.ppl).filter(([, p]) => roles.includes(p.r)).sort((a, b) => a[1].n.localeCompare(b[1].n, "th"));

const canEdit = (t) => !t.delAt && (isAdmin() || fullLoc(t.loc) || (S.me.role === "head" && ([t.by, t.to, t.cr].includes(uid()) || !t.to)) || (S.me.role === "staff" && (t.to === uid() || (t.cr === uid() && !t.to))));
const canFull = (t) => canEdit(t) && (S.me.role !== "staff" || t.by === uid() || fullLoc(t.loc));
const canComment = (t) => !t.delAt && (canEdit(t) || ["head", "exec"].includes(S.me.role));
const canTrash = (t) => !t.delAt && isAdmin();

// ข้อผิดพลาดจากปุ่ม: ปิดปุ่มระหว่างทำ แล้วแจ้งผล
async function run(btn, fn) {
  if (btn) btn.disabled = true;
  try { await fn(); } catch (e) { toast(e.say || errText(e)); } finally { if (btn) btn.disabled = false; }
}

function commit(b) {
  if (!navigator.onLine) throw { say: "ไม่มีอินเทอร์เน็ต ต่อเน็ตแล้วลองใหม่" };
  return b.commit();
}

// ---------- ช่องเลือก ----------
// มือถือเปิด <select> เป็นหน้าต่างเด้ง จึงวางปุ่มทับและเปิดรายการใต้ช่องเอง · <select> ยังเก็บค่าและยิง change ตามเดิม
function syncDrop(sel) {
  const b = sel.nextElementSibling, o = sel.selectedOptions[0], t = o?.textContent || "";
  if (b.textContent !== t) b.textContent = t;
  b.classList.toggle("none", !o?.value); b.disabled = sel.disabled;
  b.setAttribute("aria-label", `${sel.getAttribute("aria-label") || b.dataset.label || ""} ${t}`.trim());
}
function dropdowns() {
  document.querySelectorAll("select").forEach((sel) => {
    if (!sel.parentElement.classList.contains("dd")) {
      const w = document.createElement("div"), b = document.createElement("button"), lb = sel.labels[0];
      w.className = "dd" + (sel.classList.contains("sublv") ? " sublv" : ""); sel.classList.remove("sublv");
      b.type = "button"; b.className = "ddb"; b.setAttribute("aria-haspopup", "listbox"); b.setAttribute("aria-expanded", "false");
      if (lb) { b.dataset.label = lb.textContent; b.id = sel.id + "-b"; lb.htmlFor = b.id; }
      sel.before(w); w.append(sel, b); sel.tabIndex = -1; sel.setAttribute("aria-hidden", "true");
      sel.onfocus = () => b.focus();
      b.onclick = () => w.querySelector(".ddl") ? closeDrop() : openDrop(sel);
      sel.oninvalid = (e) => { e.preventDefault(); if (sel.form.querySelector("select:invalid,input:invalid,textarea:invalid") === sel) { openDrop(sel); const m = sel.form.querySelector(".msg"); if (m) m.textContent = "ยังไม่ได้เลือก" + (b.dataset.label || "สถานที่"); } };
    }
    syncDrop(sel);
  });
}
function closeDrop() {
  document.querySelectorAll(".ddl").forEach((l) => { l.previousElementSibling.setAttribute("aria-expanded", "false"); l.remove(); });
}
function openDrop(sel) {
  closeDrop();
  const b = sel.nextElementSibling, l = document.createElement("div"); l.className = "ddl"; l.setAttribute("role", "listbox");
  l.innerHTML = [...sel.querySelectorAll("optgroup,option")].map((o) => o.tagName === "OPTGROUP" ? `<div class="ddg">${esc(o.label)}</div>` : `<button type="button" role="option" tabindex="-1" data-n="${o.index}" aria-selected="${o.selected}"${o.value ? "" : ' class="none"'}>${esc(o.textContent)}</button>`).join("");
  b.after(l); b.setAttribute("aria-expanded", "true");
  const items = [...l.querySelectorAll("button")], cur = items[sel.selectedIndex];
  items.forEach((x) => x.onclick = () => {
    const n = +x.dataset.n, changed = n !== sel.selectedIndex;
    closeDrop(); b.focus();
    const m = sel.form?.querySelector(".msg"); if (m?.textContent.startsWith("ยังไม่ได้เลือก")) m.textContent = "";
    if (changed) { sel.selectedIndex = n; syncDrop(sel); sel.dispatchEvent(new Event("change", { bubbles: true })); }
  });
  l.parentElement.onkeydown = (e) => {
    if (!l.isConnected) return;
    const i = items.indexOf(document.activeElement);
    if (e.key === "Escape") { e.preventDefault(); closeDrop(); b.focus(); }
    else if (e.key === "Tab") closeDrop();
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); (items[i < 0 ? sel.selectedIndex : i + (e.key === "ArrowDown" ? 1 : -1)] || items[Math.max(i, 0)])?.focus(); }
  };
  if (cur) l.scrollTop = cur.offsetTop - 80;
  l.scrollIntoView({ block: "nearest" });
}
document.addEventListener("pointerdown", (e) => { if (!e.target.closest?.(".dd")) closeDrop(); });
document.addEventListener("change", (e) => { if (e.target.matches("select") && e.target.isConnected) syncDrop(e.target); }, true);
new MutationObserver(dropdowns).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled"] });

// ---------- รูป ----------
// เปิดรูปจากมือถือให้ได้มากที่สุด: อ่านไฟล์เข้าแอปก่อน แล้วลองทีละวิธี · HEIC (Samsung/iPhone) เบราว์เซอร์เปิดเองไม่ได้ จึงโหลดตัวแปลงเฉพาะตอนเจอ
const PH_MAX = 1280;
async function openPic(file) {
  let buf;
  try { buf = await file.arrayBuffer(); } catch { throw { say: "อ่านไฟล์รูปไม่ได้ ถ้ารูปอยู่ใน Google Photos ให้ดาวน์โหลดลงเครื่องก่อน" }; }
  if (!buf.byteLength) throw { say: "ไฟล์รูปว่างเปล่า ถ้ารูปอยู่ใน Google Photos ให้ดาวน์โหลดลงเครื่องก่อน" };
  const tag = String.fromCharCode(...new Uint8Array(buf, 0, Math.min(16, buf.byteLength)));
  const heic = tag.slice(4, 8) === "ftyp" && /^(hei|hev|mif1|msf1)/.test(tag.slice(8));
  // ชนิดไฟล์ที่มือถือบอกมาอาจผิด ไม่ส่งต่อให้เบราว์เซอร์ดูจากเนื้อไฟล์เอง
  const blob = new Blob([buf]), url = URL.createObjectURL(blob);
  try {
    const im = new Image(); im.src = url;
    try { await im.decode(); return im; } catch {}
    // รูปใหญ่เกินหน่วยความจำ: ให้เบราว์เซอร์ย่อระหว่างเปิด
    try { return await createImageBitmap(blob, { resizeWidth: PH_MAX, resizeQuality: "high" }); } catch {}
    if (heic) {
      toast("กำลังแปลงรูป HEIC รอสักครู่…");
      let m; try { m = await import("./vendor/heic-to-1.6.7.js"); } catch { throw { say: "โหลดตัวแปลงรูป HEIC ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่" }; }
      try { return await m.heicTo({ blob, type: "bitmap" }); } catch {}
    }
    const kind = heic ? "HEIC" : (file.type || "ไม่ทราบชนิด").replace("image/", "").toUpperCase();
    throw { say: `เปิดรูปนี้ไม่ได้ (${kind} ${(buf.byteLength / 1048576).toFixed(1)} MB) ลองรูปอื่นหรือถ่ายใหม่` };
  } finally { URL.revokeObjectURL(url); }
}
async function shrink(file) {
  const im = await openPic(file), w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
  const draw = (max, sq) => {
    const c = document.createElement("canvas"), x = c.getContext("2d");
    if (sq) { const m = Math.min(w, h); c.width = c.height = max; x.drawImage(im, (w - m) / 2, (h - m) / 2, m, m, 0, 0, max, max); }
    else { const k = Math.min(1, max / Math.max(w, h)); c.width = Math.round(w * k); c.height = Math.round(h * k); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); }
    return c;
  };
  const big = draw(PH_MAX), blob = (q) => new Promise((r) => big.toBlob(r, "image/jpeg", q));
  let b = await blob(0.72);
  if (b.size > 300000) b = await blob(0.55);
  if (b.size > 450000) b = await blob(0.35);
  const th = draw(112, true).toDataURL("image/jpeg", 0.5);
  im.close?.();
  return { bytes: new Uint8Array(await b.arrayBuffer()), url: URL.createObjectURL(b), th };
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

// ---------- แจ้งเตือน ----------
// อ่านจากงานค้างที่โหลดอยู่แล้ว (ไม่เสียโควต้าอ่านเพิ่ม) · อ่านแล้วหรือยังจำในเครื่อง: ga360.seen.{uid} = {taskId:{a,c}}
const NOTI_FROM = Date.UTC(2026, 11, 24); // ก่อนหน้านี้ยังไม่มีระบบแจ้งเตือน ไม่นับย้อนหลัง
function seenMap() { try { return JSON.parse(localStorage.getItem("ga360.seen." + uid())) || {}; } catch { return {}; } }
function markSeen(t) {
  const m = seenMap(), o = m[t.id] || {}, a = t.asAt || 0, c = t.lc?.at || 0;
  if ((o.a || 0) >= a && (o.c || 0) >= c) return;
  m[t.id] = { a, c };
  try { localStorage.setItem("ga360.seen." + uid(), JSON.stringify(m)); } catch {}
}
function notis() {
  const seen = seenMap(), out = [];
  openTasks().filter((t) => t.to === uid()).forEach((t) => {
    const s = seen[t.id] || {};
    if (t.asAt > NOTI_FROM && t.asBy !== uid()) out.push({ t, k: "a", at: t.asAt, by: t.asBy, read: s.a >= t.asAt });
    if (t.lc?.at > NOTI_FROM && t.lc.by !== uid()) out.push({ t, k: "c", at: t.lc.at, by: t.lc.by, read: s.c >= t.lc.at });
  });
  return out.sort((a, b) => b.at - a.at);
}
function drawBell() {
  const n = notis().filter((x) => !x.read).length;
  $("#nn").textContent = n ? (n > 99 ? "99+" : n) : "";
  $("#bell").setAttribute("aria-label", n ? `แจ้งเตือน ยังไม่อ่าน ${n}` : "แจ้งเตือน");
}
function renderNoti() {
  const L = notis();
  view.innerHTML = `<h2>แจ้งเตือน</h2><div class="rows">${L.length ? L.map(({ t, k, at, by, read }) => `<a class="row nt${read ? " read" : ""}" href="#/t/${t.id}"${k === "c" ? ` data-j="${t.id}"` : ""}><span class="th">${k === "c" ? "💬" : "📌"}</span><span class="rt">
    <span class="sub">${read ? "" : `<b class="bd urg">ใหม่</b> `}${esc(who(by))} ${k === "c" ? "แสดงความเห็น" : "มอบหมายงานให้คุณ"} · ${fTime(at)}</span><span class="tt">${esc(t.t)}</span>
    ${k === "c" ? `<span class="sub cl">${esc(t.lc.x)}</span>` : ""}</span></a>`).join("") : `<p class="muted center">ยังไม่มีแจ้งเตือน</p>`}</div>`;
  view.querySelectorAll("[data-j]").forEach((a) => a.onclick = () => { S.jump = a.dataset.j; });
}

// ---------- หน้าแอป ----------
const badge = (t) => `${t.urg && t.open ? `<b class="bd urg">ด่วน</b>` : ""}${late(t) ? `<b class="bd urg">เลยกำหนด</b>` : ""}<b class="bd ${t.st}">${ST[t.st]}</b>${t.lim ? `<b class="bd">🔒</b>` : ""}`;
function rowHtml(t, showLoc) {
  return `<a class="row" href="#/t/${t.id}"><span class="th">${t.th ? `<img src="${esc(t.th)}" alt="">` : "📋"}</span><span class="rt">
    <span class="bds">${badge(t)}</span><span class="tt">${esc(t.t)}</span>
    <span class="sub">${nm("types", t.type) ? esc(nm("types", t.type)) + " · " : ""}${showLoc && path(t.loc) ? esc(path(t.loc)) + " · " : ""}${t.to ? esc(who(t.to)) : "รอมอบหมาย"} · ${t.open ? fDate(t.due) : "เสร็จ " + fTime(t.doneAt)}</span>
    ${t.st === "stuck" && t.why ? `<span class="why">ติด: ${esc(t.why)}</span>` : ""}${t.lc ? `<span class="sub cl">💬 ${esc(who(t.lc.by))}: ${esc(t.lc.x)}</span>` : ""}</span></a>`;
}
const rank = (a, b) => (late(b) - late(a)) || (b.urg - a.urg) || (a.due || "9999").localeCompare(b.due || "9999") || a.at - b.at;
const rows = (ts, loc, empty = "ไม่มีงาน") => ts.length ? ts.map((t) => rowHtml(t, typeof loc === "function" ? loc(t) : loc)).join("") : `<p class="muted center">${empty}</p>`;
const chip = (on, data, label) => `<button class="chip${on ? " on" : ""}" ${data} aria-pressed="${!!on}">${label}</button>`;
const monOpts = (sel) => opts([...Array(12)].map((_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); return [monKey(d), dfmt(d, { month: "long", year: "numeric" })]; }), sel);

const TESTS = { open: () => true, late, stuck: (t) => t.st === "stuck", wait: (t) => !t.to };
function matchF(t) {
  const f = S.f, q = lower(f.txt);
  return (!f.loc.length || chain(t.loc).some((l) => f.loc.includes(l.id))) && (!f.type.length || f.type.includes(t.type || "none")) && (!f.dept.length || f.dept.includes(t.dept) || f.dept.includes(secOf(t.dept))) && (!f.to.length || f.to.includes(t.to)) && (!f.urg || t.urg)
    && (!q || lower([t.t, t.d, t.why, path(t.loc), nm("types", t.type), t.to && who(t.to)].join(" ")).includes(q));
}
// แผงเลือกสถานที่: f.loc เก็บเฉพาะตัวบนสุดที่ติ๊ก ลูกถือว่าติ๊กตาม
function treeHtml(pa, depth = 0) {
  const all = shownLocs();
  return all.filter((l) => depth ? l.pa === pa : !byId("locs", l.pa)).map((l) => {
    const sub = all.some((x) => x.pa === l.id), open = S.f.open.has(l.id);
    return `<div class="tn" style="padding-left:${depth * 16}px">${sub ? `<button class="tg" data-tg="${l.id}" aria-expanded="${open}" aria-label="เปิดหรือย่อ ${esc(l.name)}">${open ? "▾" : "▸"}</button>` : `<span class="tg"></span>`}<label class="ck"><span>${esc(l.name)}</span><input type="checkbox" data-l="${l.id}"></label></div>${sub && open ? treeHtml(l.id, depth + 1) : ""}`;
  }).join("");
}
function bindTree() {
  const f = S.f, on = (id) => chain(id).some((l) => f.loc.includes(l.id));
  view.querySelectorAll("[data-l]").forEach((c) => {
    const id = c.dataset.l;
    c.checked = on(id); c.indeterminate = !c.checked && desc(id).some((l) => f.loc.includes(l.id));
    c.onchange = () => { setLocs(pickLoc(f.loc, id, c.checked)); };
  });
  view.querySelectorAll("[data-tg]").forEach((b) => b.onclick = () => { const id = b.dataset.tg; f.open.has(id) ? f.open.delete(id) : f.open.add(id); renderList(); });
}
function pickLoc(sel, id, on) {
  const set = new Set(sel), line = chain(id), sibs = (l) => shownLocs().filter((x) => x.pa === l.pa);
  if (on) {
    desc(id).forEach((l) => set.delete(l.id)); set.add(id);
    // ติ๊กครบทุกลูก = ติ๊กตัวแม่
    for (let i = line.length - 1; i > 0 && sibs(line[i]).every((x) => set.has(x.id)); i--) { sibs(line[i]).forEach((x) => set.delete(x.id)); set.add(line[i - 1].id); }
  } else {
    // เอาลูกออกจากแม่ที่ติ๊กอยู่ = แตกแม่เป็นลูกที่เหลือ
    const top = line.findIndex((l) => set.has(l.id));
    if (top >= 0) for (let i = top; i < line.length - 1; i++) { set.delete(line[i].id); sibs(line[i + 1]).forEach((x) => x.id !== line[i + 1].id && set.add(x.id)); }
    set.delete(id); desc(id).forEach((l) => set.delete(l.id));
  }
  return [...set];
}
function setLocs(ids) {
  S.f.loc = ids; try { localStorage.setItem("ga360.loc", JSON.stringify(ids)); } catch {}
  renderList();
}
// ตัวกรองแบบติ๊กหลายรายการ: [ค่า, ชื่อ, เยื้อง, ติ๊กตามตัวแม่]
function filterRows(k) {
  const f = S.f;
  if (k === "type") return [...live("types").map((x) => [x.id, x.name]), ["none", "ไม่ระบุประเภท"]];
  if (k === "to") return people(["admin", "head", "staff"]).map(([u, p]) => [u, p.n]);
  return live("secs").flatMap((s) => [[s.id, s.name], ...live("depts").filter((d) => d.sec === s.id).map((d) => [d.id, d.name, 1, f.dept.includes(s.id)])]);
}
const FILTERS = [["loc", "สถานที่"], ["type", "ประเภทงาน"], ["dept", "ส่วน/แผนก"], ["to", "ผู้รับผิดชอบ"]];
function filterPanel(k) {
  if (k === "loc") return shownLocs().length ? `<div class="tree">${treeHtml("")}</div>` : `<p class="muted">ยังไม่มีสถานที่</p>`;
  const list = filterRows(k);
  return list.map(([v, t, dep, by]) => `<label class="ck${dep ? " ind" : ""}"><input type="checkbox" data-f="${v}"${by || S.f[k].includes(v) ? " checked" : ""}${by ? " disabled" : ""}> ${esc(t)}</label>`).join("") || `<p class="muted">ยังไม่มีรายการ</p>`;
}
// กรวย = มีการกรองค้างอยู่ · จองที่ไว้เสมอ ปุ่มจึงไม่เปลี่ยนขนาด (สีน้ำเงินใช้บอกชั้นที่กำลังเปิด)
const funnel = (on, label = "กรองอยู่") => `<svg class="fun${on ? " act" : ""}" viewBox="0 0 12 12" ${on && label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><path d="M0 1h12L7.5 6.2V11l-3-1.6V6.2z"/></svg>`;
// ปุ่มปิด: ถอยทีละชั้น ระดับลึกสุดของต้นไม้สถานที่ → กลุ่ม → แผง
function closeLevel() {
  const f = S.f, open = f.panel === "loc" ? [...view.querySelectorAll('[data-tg][aria-expanded="true"]')].map((b) => b.dataset.tg) : [];
  if (open.length) { const deep = Math.max(...open.map((id) => chain(id).length)); open.forEach((id) => chain(id).length === deep && f.open.delete(id)); }
  else if (f.panel) f.panel = "";
  else f.box = false;
  renderList();
}
// ปุ่มเลือกพื้นที่แบบเร็ว: ติดสีเมื่อกำลังกรองอะไรก็ตามที่อยู่ใต้ Area นั้น
function areaRow() {
  const areas = shownLocs().filter((l) => !byId("locs", l.pa)), f = S.f;
  if (!areas.length) return "";
  return `<div class="chips areas">${chip(!f.loc.length, 'data-a=""', "ทุกพื้นที่")}${areas.map((a) => chip(f.loc.some((id) => chain(id)[0]?.id === a.id), `data-a="${a.id}"`, esc(a.name))).join("")}</div>${subRow()}`;
}
// แถวที่ 2: รายการย่อยชั้นถัดไปของ Area ที่เลือก (แสดงเมื่อเลือกอยู่ Area เดียวและมีรายการย่อย)
function subRow() {
  const f = S.f, tops = [...new Set(f.loc.map((id) => chain(id)[0]?.id).filter(Boolean))], subs = tops.length === 1 ? shownLocs().filter((l) => l.pa === tops[0]) : [];
  if (!subs.length) return "";
  return `<div class="chips areas subs" data-of="${tops[0]}">${chip(f.loc.includes(tops[0]), `data-b="${tops[0]}"`, "ทั้งหมด")}${subs.map((l) => chip(f.loc.some((id) => chain(id).some((x) => x.id === l.id)), `data-b="${l.id}"`, esc(l.name))).join("")}</div>`;
}
// ปุ่มหลักเป็นรูปกรวยอย่างเดียว ติดสีเมื่อกรองอยู่หรือแผงเปิดอยู่
const filterBtn = () => { const used = FILTERS.some(([key]) => S.f[key].length); return chip(used || S.f.box, `id="fm" aria-expanded="${S.f.box}" aria-label="ตัวกรอง${used ? " (กรองอยู่)" : ""}"`, funnel(true, "")); };
function filterBox() {
  const f = S.f, k = f.panel;
  if (!f.box) return "";
  return `<div class="panel">
    <div class="seg four filters">${FILTERS.map(([key, t]) => chip(k === key, `data-p="${key}"${key === "loc" ? ' id="lb"' : ""} aria-expanded="${k === key}"`, `${t}${f[key].length ? " " + f[key].length : ""}${funnel(f[key].length)}`)).join("")}</div>
    ${k ? filterPanel(k) : ""}
    <div class="seg fbtns"><button class="btn" id="fc">ล้าง</button><button class="btn" id="fx">ปิด</button></div></div>`;
}
function renderList() {
  const f = S.f, base = openTasks().filter(matchF), n = (k) => base.filter(TESTS[k]).length, k = f.box ? f.panel : "";
  const x = view.querySelector(".areas")?.scrollLeft || 0, sub = view.querySelector(".subs"), sx = sub?.scrollLeft || 0, of = sub?.dataset.of;
  view.innerHTML = `<div class="tools">${areaRow()}<div class="srow"><input type="search" id="q" placeholder="ค้นหางาน สถานที่ ชื่อคน" aria-label="ค้นหา" value="${esc(f.txt)}">${filterBtn()}</div>
    ${filterBox()}
    <div class="chips">${[["open", "ค้าง"], ["late", "เลยกำหนด"], ["stuck", "ติดปัญหา"], ["wait", "รอมอบหมาย"]].map(([k, t]) => chip(f.st === k, `data-st="${k}"`, `${t} ${n(k)}`)).join("")}${chip(f.st === "done", 'data-st="done"', "เสร็จ")}${chip(f.urg, 'id="fu"', "เฉพาะงานด่วน")}</div></div><button class="btn sm replink" id="pk">${S.picking ? "✕ เลิกเลือก" : "☑️ เลือกงานเพื่อส่งออก"}</button><div id="list"${S.picking ? ' class="picking"' : ""}></div>${S.picking ? `<div class="selbar"><b id="seln"></b><button class="btn sm" id="selall"></button><button class="btn sm" id="selno">ล้าง</button><button class="btn sm pri" id="selgo">ส่งออก</button></div>` : ""}`;
  if (x) view.querySelector(".areas").scrollLeft = x;
  const sub2 = view.querySelector(".subs"); if (sx && sub2?.dataset.of === of) sub2.scrollLeft = sx;
  view.querySelectorAll("[data-a]").forEach((b) => b.onclick = () => { const id = b.dataset.a; setLocs(!id || (f.loc.length === 1 && f.loc[0] === id) ? [] : [id]); });
  // แตะซ้ำที่รายการย่อย = กลับไปดูทั้ง Area
  view.querySelectorAll("[data-b]").forEach((b) => b.onclick = () => { const id = b.dataset.b; setLocs([f.loc.length === 1 && f.loc[0] === id ? sub2.dataset.of : id]); });
  $("#fm").onclick = () => { f.box = !f.box; renderList(); };
  if ($("#fx")) $("#fx").onclick = closeLevel;
  if ($("#fc")) $("#fc").onclick = () => { (k ? [k] : FILTERS.map(([key]) => key)).forEach((key) => { if (key !== "loc") f[key] = []; }); !k || k === "loc" ? setLocs([]) : renderList(); };
  $("#q").oninput = (e) => { f.txt = e.target.value; drawList(); };
  view.querySelectorAll("[data-p]").forEach((b) => b.onclick = () => { f.panel = k === b.dataset.p ? "" : b.dataset.p; renderList(); });
  if (k === "loc") bindTree();
  view.querySelectorAll("[data-f]").forEach((c) => c.onchange = () => {
    const v = c.dataset.f, set = new Set(f[k]);
    c.checked ? set.add(v) : set.delete(v);
    // ติ๊กส่วน = รวมแผนกข้างใต้ ไม่ต้องเก็บแผนกซ้ำ
    if (k === "dept" && c.checked) S.cfg.depts.filter((d) => d.sec === v).forEach((d) => set.delete(d.id));
    f[k] = [...set]; renderList();
  });
  view.querySelectorAll("[data-st]").forEach((b) => b.onclick = () => { f.st = b.dataset.st; renderList(); });
  $("#fu").onclick = () => { f.urg = !f.urg; renderList(); };
  $("#pk").onclick = () => { S.picking = !S.picking; if (!S.picking) S.sel.clear(); renderList(); };
  if (S.picking) {
    // โหมดเลือก: แตะการ์ด = เลือก ไม่เปิดงาน · ที่เลือกไว้คงอยู่แม้เปลี่ยนตัวกรอง
    $("#list").onclick = (e) => { const a = e.target.closest("a.row"); if (!a) return; e.preventDefault(); const id = rowId(a); S.sel.has(id) ? S.sel.delete(id) : S.sel.set(id, findTask(id)); markPicked(); };
    $("#selall").onclick = () => { $("#list").querySelectorAll("a.row").forEach((a) => S.sel.set(rowId(a), findTask(rowId(a)))); markPicked(); };
    $("#selno").onclick = () => { S.sel.clear(); markPicked(); };
    $("#selgo").onclick = () => { location.hash = "#/report"; };
  }
  drawList();
}
let doneMon = monKey();
const rowId = (a) => a.getAttribute("href").slice(4);
const findTask = (id) => openTasks().find((t) => t.id === id) || Object.values(S.done).flat().find((t) => t.id === id);
function markPicked() {
  if (!S.picking || !$("#seln")) return;
  const shown = [...$("#list").querySelectorAll("a.row")];
  shown.forEach((a) => { const on = S.sel.has(rowId(a)); a.classList.toggle("sel", on); a.setAttribute("role", "checkbox"); a.setAttribute("aria-checked", on); });
  $("#seln").textContent = `เลือก ${S.sel.size}`;
  $("#selall").textContent = `ทั้งหมด (${shown.length})`;
  $("#selall").disabled = !shown.length; $("#selno").disabled = $("#selgo").disabled = !S.sel.size;
}
async function drawList() {
  const box = $("#list"); if (!box) return;
  if (S.f.st === "done") {
    box.innerHTML = `<label for="mon">เดือนที่เสร็จ</label><select id="mon">${monOpts(doneMon)}</select><div id="dl"><p class="muted center">กำลังโหลด…</p></div>`;
    $("#mon").onchange = (e) => { doneMon = e.target.value; drawList(); };
    try { const ts = (await loadDone(doneMon)).filter(matchF); if ($("#dl")) $("#dl").innerHTML = rows(ts, true, "ไม่มีงานที่เสร็จในเดือนนี้"); markPicked(); }
    catch (e) { if ($("#dl")) $("#dl").innerHTML = `<p class="msg">${esc(errText(e))}</p>`; }
    markPicked();
    return;
  }
  const ts = openTasks().filter(matchF).filter(TESTS[S.f.st]).sort(rank);
  const top = (t) => chain(t.loc)[0]?.id || "", order = S.cfg.locs.map((l) => l.id), ids = [...new Set(ts.map(top))].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  box.innerHTML = ids.length ? ids.map((l) => { const g = ts.filter((t) => top(t) === l); return `<section class="grp"><h3>${esc(nm("locs", l) || "ไม่ระบุสถานที่")} <span class="muted">${g.length}</span></h3><div class="rows">${rows(g, (t) => t.loc !== l)}</div></section>`; }).join("")
    : `<p class="muted center">${openTasks().length ? "ไม่มีงานตามที่เลือก" : S.me.role === "exec" ? "ยังไม่มีงานค้าง" : "ยังไม่มีงานค้าง กด ＋ เพื่อสร้างงาน"}</p>`;
  markPicked();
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
// ลำดับงานของรายการที่กดเข้ามา จำไว้ตอนแตะ ตัวเลขจึงไม่ขยับเมื่อเปลี่ยนสถานะงาน
let seq = [];
try { const v = JSON.parse(sessionStorage.getItem("ga360.seq")); if (Array.isArray(v)) seq = v; } catch { /* ไม่มีก็ได้ */ }
view.addEventListener("click", (e) => {
  const a = e.target.closest("a.row[href^='#/t/']"); if (!a) return;
  const h = location.hash || "#/";
  seq = ["#/", "#/mine", "#/meet"].includes(h) ? [...new Set([...view.querySelectorAll("a.row[href^='#/t/']")].map((x) => x.getAttribute("href").slice(4)))] : [];
  try { sessionStorage.setItem("ga360.seq", JSON.stringify(seq)); } catch { /* ไม่จำก็ใช้ได้ */ }
});
function stepBar() {
  const i = seq.indexOf(cur.id); if (i < 0) return "";
  const b = (d, l) => `<button class="btn sm" data-go="${d}"${seq[i + d] ? "" : " disabled"}>${l}</button>`;
  return `<nav class="step" aria-label="เลื่อนดูงานในรายการ">${b(-1, "‹ ก่อนหน้า")}<span aria-label="งานที่ ${i + 1} จาก ${seq.length}"><b>${i + 1}</b> / ${seq.length}</span>${b(1, "ถัดไป ›")}</nav>`;
}
function stepBind() {
  const n = view.querySelector(".step"); if (!n) return;
  n.style.top = $(".topbar").offsetHeight + "px";
  n.querySelectorAll("[data-go]").forEach((b) => b.onclick = () => stepTo(+b.dataset.go));
}
function stepTo(d) {
  const i = seq.indexOf(cur?.id), id = i < 0 ? "" : seq[i + d]; if (!id) return;
  if ($("#cx")?.value.trim() && !confirm("ความเห็นที่พิมพ์ไว้ยังไม่ได้ส่ง ไปงานอื่นเลยไหม?")) return;
  location.replace("#/t/" + id); // ไม่เพิ่มประวัติ กดย้อนกลับครั้งเดียวถึงรายการ
}
addEventListener("keydown", (e) => {
  const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (!d || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !cur || document.querySelector("dialog[open]") || e.target.closest?.("input,textarea,select,[contenteditable]")) return;
  stepTo(d);
});
function closeTask() { cur?.un.forEach((f) => f()); cur = null; }
function openTask(id) {
  if (cur?.id === id) return drawTask();
  closeTask(); cur = { id, t: undefined, cs: [], un: [], jump: S.jump === id, from: Math.max(seenMap()[id]?.c || 0, NOTI_FROM) };
  S.jump = null;
  view.innerHTML = `${stepBar()}<p class="center muted">กำลังโหลด…</p>`; stepBind();
  const c = cur;
  c.un.push(onSnapshot(D("tasks", id), (s) => {
    c.t = s.exists() ? { id, ...s.data() } : null;
    if (c.t && c.un.length === 1) c.un.push(onSnapshot(collection(db, "tasks", id, "c"), (q) => { c.cs = q.docs.map((d) => d.data()).sort((a, b) => b.at - a.at); if (cur === c) drawTask(); }, () => {}));
    if (cur === c) drawTask();
  }, () => { c.t = null; if (cur === c) drawTask(); }));
}
function shareText(t) {
  return `📋 ${t.t}${nm("types", t.type) ? `\nประเภทงาน: ${nm("types", t.type)}` : ""}\nสถานที่: ${path(t.loc)}\nผู้รับผิดชอบ: ${t.to ? who(t.to) : "รอมอบหมาย"}\nกำหนดเสร็จ: ${fDate(t.due)}\nสถานะ: ${ST[t.st]}${t.why ? ` (${t.why})` : ""}\n${location.origin}${location.pathname}?openExternalBrowser=1#/t/${t.id}`;
}
function drawTask() {
  if (!location.hash.startsWith("#/t/") || !S.cfg) return;
  const t = cur.t;
  if (t === undefined) return;
  if (!t) { view.innerHTML = `${stepBar()}<div class="card auth"><h2>เปิดงานนี้ไม่ได้</h2><p>งานถูกลบแล้ว หรือคุณไม่มีสิทธิ์เห็นงานนี้</p><a href="#/">กลับไปรายการงาน</a></div>`; stepBind(); return; }
  if (t.delAt && !isAdmin()) { view.innerHTML = `${stepBar()}<div class="card auth"><h2>งานนี้ถูกลบแล้ว</h2><p>ถ้าต้องการใช้งานนี้อีก ให้ผู้ดูแลกู้คืนจากถังขยะ</p><a href="#/">กลับไปรายการงาน</a></div>`; stepBind(); return; }
  const ed = canEdit(t), old = $("#cx")?.value || "", foc = document.activeElement?.id === "cx";
  const ph = (k, h) => { const l = t.ph.filter((p) => p.k === k); return l.length || ed ? `<h3>${h}</h3><div class="phs">${l.map((p) => `<span class="phw"><button class="ph" data-ph="${p.id}" aria-label="ดู${h}">…</button>${ed ? `<button class="px" data-del="${p.id}" aria-label="ลบรูป">✕</button>` : ""}</span>`).join("")}${ed && t.ph.length < MAX_PH ? `<button class="ph add" data-add="${k}">＋ รูป</button>` : ""}</div>` : ""; };
  view.innerHTML = `${stepBar()}<article class="card">${t.delAt ? `<p class="note"><b>อยู่ในถังขยะ</b> · ${trashLeft(t)}<br>${esc(who(t.delBy))} ลบเมื่อ ${fTime(t.delAt)}</p>` : ""}<div class="dtop"><div class="bds">${badge(t)}</div>${canFull(t) ? `<a class="ib" href="#/edit/${t.id}" aria-label="แก้ไขงาน">✏️</a>` : ""}${canTrash(t) ? `<button class="ib" id="rm" aria-label="ลบงาน">🗑️</button>` : ""}</div><h2>${esc(t.t)}</h2>${t.d ? `<p class="pre">${esc(t.d)}</p>` : ""}
    ${t.st === "stuck" ? `<p class="note"><b>ติดอะไรอยู่:</b> ${esc(t.why)}</p>` : ""}
    <dl><dt>ประเภทงาน</dt><dd>${esc(nm("types", t.type) || "ไม่ระบุ")}</dd><dt>สถานที่</dt><dd>${esc(path(t.loc))}</dd><dt>ผู้รับผิดชอบ</dt><dd>${t.to ? esc(who(t.to)) : "รอมอบหมาย"}</dd><dt>แผนก</dt><dd>${esc(deptName(t.dept) || "-")}</dd>
      <dt>ผู้สั่งงาน</dt><dd>${esc(who(t.by))}</dd><dt>กำหนดเสร็จ</dt><dd>${fDate(t.due)}</dd>${t.meets.length ? `<dt>ประชุม</dt><dd>${t.meets.map((m) => esc(nm("meets", m))).join(", ")}</dd>` : ""}
      <dt>สร้างโดย</dt><dd>${esc(who(t.cr))} · ${fTime(t.at)}</dd></dl>
    ${ed ? `<h3>เปลี่ยนสถานะ</h3><div class="seg four">${Object.entries(ST).map(([k, v]) => chip(t.st === k, `data-s="${k}"`, v)).join("")}</div>
      <form id="wf" hidden><label for="wy">ติดอะไรอยู่ (1 บรรทัด)</label><input id="wy" maxlength="200" value="${esc(t.why)}" required><button class="btn pri">บันทึกว่าติดปัญหา</button></form>` : ""}
    ${ph("b", "รูปก่อน")}${ph("a", "รูปหลัง")}
    <div class="acts">${t.delAt ? `<button class="btn pri" id="rs">กู้คืนงาน</button><a class="btn" href="#/trash">ไปที่ถังขยะ</a>` : t.lim ? "" : `<button class="btn" id="ln">แชร์ไป LINE</button><button class="btn" id="cp">คัดลอกข้อความ</button>`}</div></article>
    <section class="card"><h3 class="top">ความเห็นและประวัติ</h3>${canComment(t) ? `<form id="cf"><label for="cx">เพิ่มความเห็น</label><textarea id="cx" maxlength="2000" required></textarea><button class="btn pri">ส่งความเห็น</button></form>` : ""}
    <ul class="tl">${cur.cs.map((c) => `<li class="${c.k}${c.k === "c" && t.to === uid() && c.by !== uid() && c.at > cur.from ? " new" : ""}"><span class="sub">${esc(who(c.by))} · ${fTime(c.at)}</span><br><span class="pre">${esc(c.k === "s" ? logText(c.x) : c.x)}</span></li>`).join("")}</ul></section>`;
  stepBind();
  if ($("#cx")) { $("#cx").value = old; if (foc) $("#cx").focus(); }
  if (!document.hidden) { markSeen(t); drawBell(); }
  // มาจากแจ้งเตือนความเห็น: รอให้ความเห็นล่าสุดโหลดก่อนแล้วเลื่อนไปหา
  if (cur.jump && cur.cs.some((c) => c.k === "c" && c.at >= (t.lc?.at || 0))) { cur.jump = false; view.querySelector(".tl .c")?.scrollIntoView({ block: "center" }); }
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
  if ($("#rm")) $("#rm").onclick = (e) => askTrash(t, e.target);
  if ($("#rs")) $("#rs").onclick = (e) => run(e.target, () => restoreTask(t));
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

// ---------- ถังขยะ ----------
// งานในถังขยะ = มี delAt (ms) กับ delBy · งานปกติไม่มีสอง field นี้ · กู้คืน = ลบสอง field ออก
const TRASH_DAYS = 30, TRASH_LOG = "ย้ายลงถังขยะ";
const trashCut = () => Date.now() - TRASH_DAYS * 864e5;
const trashLeft = (t) => { const n = Math.ceil((t.delAt - trashCut()) / 864e5); return n > 0 ? `ลบถาวรในอีก ${n} วัน` : "ครบกำหนดลบถาวรแล้ว"; };
// ถาม 2 ครั้ง ครั้งที่สองสลับตำแหน่งปุ่ม แตะซ้ำที่เดิมจึงโดนยกเลิก ไม่โดนลบ
function askTwice(first, second) {
  return new Promise((done) => {
    const m = document.createElement("dialog"); m.className = "dlg";
    const end = (v) => { m.close(); m.remove(); done(v); };
    const step = ([h, body, ok], n) => {
      const no = `<button class="btn" data-no>ยกเลิก</button>`, yes = `<button class="btn bad" data-yes>${ok}</button>`;
      m.innerHTML = `<span class="sub">ยืนยันครั้งที่ ${n} จาก 2</span><h2>${h}</h2><p>${body}</p><div class="seg">${n === 1 ? no + yes : yes + no}</div>`;
      m.querySelector("[data-no]").onclick = () => end(false);
      m.querySelector("[data-yes]").onclick = () => n === 1 ? step(second, 2) : end(true);
      m.querySelector("[data-no]").focus();
    };
    m.oncancel = (e) => { e.preventDefault(); end(false); };
    document.body.append(m); m.showModal(); step(first, 1);
  });
}
async function askTrash(t, btn) {
  if (await askTwice(["ลบงานนี้?", `<b>${esc(t.t)}</b><br>งานจะย้ายไปถังขยะ`, "ลบงาน"], ["ยืนยันลบงาน", `<b>${esc(t.t)}</b><br>กู้คืนได้ภายใน ${TRASH_DAYS} วัน หลังจากนั้นลบถาวร`, "ยืนยันลบ"])) run(btn, () => trashTask(t));
}
async function trashTask(t) {
  const now = Date.now(), b = writeBatch(db);
  b.update(D("tasks", t.id), { delAt: now, delBy: uid(), up: now, upBy: uid() });
  b.set(doc(collection(db, "tasks", t.id, "c")), { k: "s", by: uid(), at: now, x: TRASH_LOG });
  await commit(b); S.done = {};
  if (location.hash === "#/t/" + t.id) location.hash = "#/"; else soft();
  toast(`ย้ายลงถังขยะแล้ว กู้คืนได้ภายใน ${TRASH_DAYS} วัน`);
}
async function restoreTask(t) {
  const b = writeBatch(db);
  b.update(D("tasks", t.id), { delAt: deleteField(), delBy: deleteField(), up: Date.now(), upBy: uid() });
  logTo(b, t.id, "กู้คืนจากถังขยะ");
  await commit(b); S.done = {}; toast("กู้คืนงานแล้ว");
}
// ลบถาวร: ตัวงานอยู่ใน batch สุดท้าย ถ้าหลุดกลางทางงานยังอยู่ในถังขยะให้ลบใหม่ได้
async function wipeTask(t, logs) {
  const c = logs || await getDocs(collection(db, "tasks", t.id, "c"));
  const refs = [...c.docs.map((d) => d.ref), ...t.ph.map((p) => D("tasks", t.id, "p", p.id)), D("tasks", t.id)];
  for (let i = 0; i < refs.length; i += 400) { const b = writeBatch(db); refs.slice(i, i + 400).forEach((r) => b.delete(r)); await commit(b); }
}
// แผนฟรีไม่มีเซิร์ฟเวอร์ตั้งเวลา จึงลบงานที่ครบ 30 วันตอนผู้ดูแลเปิดแอป วันละครั้ง
// ลบเฉพาะงานที่ประวัติยืนยันว่าผู้ดูแลเป็นคนลบจริง (rules บังคับว่า by ในประวัติเป็นคนเขียนจริง แต่ไม่ได้คุม delAt)
let purged = "";
async function purgeTrash() {
  if (!S.me || !isAdmin() || purged === today() || !navigator.onLine) return;
  purged = today();
  try {
    const people = (await getDoc(D("meta", "people"))).data()?.m || {};
    for (const d of (await getDocs(query(collection(db, "tasks"), where("delAt", ">", 0), where("delAt", "<=", trashCut())))).docs) {
      const t = { id: d.id, ...d.data() }, logs = await getDocs(collection(db, "tasks", t.id, "c"));
      if (logs.docs.some((x) => { const c = x.data(); return c.k === "s" && c.x === TRASH_LOG && c.at === t.delAt && people[c.by]?.r === "admin"; })) await wipeTask(t, logs);
    }
  } catch { purged = ""; }
}
function renderTrash() {
  const L = S.trash;
  view.innerHTML = `<h2>🗑️ ถังขยะ</h2><p class="muted">งานที่ลบอยู่ที่นี่ ${TRASH_DAYS} วัน แล้วลบถาวร</p>
    <div class="rows">${L.map((t) => `<div class="row tr"><a class="rt" href="#/t/${t.id}"><span class="tt">${esc(t.t)}</span><span class="sub">${path(t.loc) ? esc(path(t.loc)) + " · " : ""}${esc(who(t.delBy))} ลบเมื่อ ${fTime(t.delAt)}</span><span class="why">${trashLeft(t)}</span></a><button class="btn sm" data-rs="${t.id}">กู้คืน</button></div>`).join("") || `<p class="muted center">ถังขยะว่าง</p>`}</div>
    ${L.length ? `<button class="btn bad" id="ct">ล้างถังขยะ (${L.length} งาน)</button>` : ""}<a class="btn" href="#/settings">กลับไปตั้งค่า</a>`;
  view.querySelectorAll("[data-rs]").forEach((b) => b.onclick = () => run(b, () => restoreTask(L.find((t) => t.id === b.dataset.rs))));
  if ($("#ct")) $("#ct").onclick = async (e) => {
    const btn = e.target;
    if (!await askTwice(["ล้างถังขยะ?", `ลบถาวร ${L.length} งาน พร้อมรูปและความเห็น`, "ล้างถังขยะ"], ["ยืนยันลบถาวร", `${L.length} งานจะหายไปเลย <b>กู้คืนไม่ได้</b>`, "ลบถาวร"])) return;
    run(btn, async () => { for (const t of L) await wipeTask(t); toast(`ลบถาวร ${L.length} งานแล้ว`); });
  };
}
// ---------- สร้าง / แก้ไขงาน ----------
async function renderForm(id) {
  let t = { t: "", d: "", type: S.f.type.length === 1 && S.f.type[0] !== "none" ? S.f.type[0] : "", loc: S.f.loc.length === 1 ? S.f.loc[0] : "", to: S.me.role === "staff" ? uid() : "", by: uid(), cr: uid(), due: "", urg: false, meets: [], ph: [], dept: "" };
  if (id) {
    const s = await getDoc(D("tasks", id)).catch(() => null);
    if (location.hash !== "#/edit/" + id) return;
    if (!s?.exists() || !canFull((t = { id, ...s.data() }))) { view.innerHTML = `<div class="card auth"><h2>แก้ไขงานนี้ไม่ได้</h2><a href="#/">กลับไปรายการงาน</a></div>`; return; }
  }
  const staff = S.me.role === "staff" && !(id && fullLoc(t.loc)), locs = shownLocs(false).filter((l) => isAdmin() || !S.cfg.lim[l.id] || S.cfg.lim[l.id].includes(uid()));
  if (t.loc && !locs.some((l) => l.id === t.loc)) { id && byId("locs", t.loc) ? chain(t.loc).forEach((l) => locs.includes(l) || locs.push(l)) : (t.loc = ""); }
  const tos = staff ? [[uid(), "ฉันรับผิดชอบเอง"]] : people(["admin", "head", "staff"]).map(([u, p]) => [u, `${p.n}${deptName(p.d) ? " · " + deptName(p.d) : ""}`]);
  if (t.to && !tos.some(([u]) => u === t.to)) tos.push([t.to, who(t.to)]);
  const bys = people(["admin", "head", "exec", "staff"]).map(([u, p]) => [u, p.n]);
  const pend = [];
  view.innerHTML = `<form class="card"><h2>${id ? "แก้ไขงาน" : "งานใหม่"}</h2>
    <label for="t">ชื่องาน</label><input id="t" name="t" maxlength="200" value="${esc(t.t)}" required>
    <label for="type">ประเภทงาน</label><select id="type" name="type">${opts(S.cfg.types.filter((x) => !x.hide || x.id === t.type).map((x) => [x.id, x.name]), t.type, "ไม่ระบุ")}</select>
    <label for="loc">สถานที่</label><div id="locbox"></div>
    <label for="to">ผู้รับผิดชอบ</label><select id="to" name="to">${opts(tos, t.to, staff ? "ส่งให้หัวหน้าพิจารณา" : "ยังไม่มอบหมาย")}</select>
    <div class="two"><div><label for="due">กำหนดเสร็จ</label><div class="dt"><span class="ddb" id="duev" aria-hidden="true"></span><input id="due" name="due" type="date" value="${esc(t.due)}"></div></div>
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
  // ช่องวันที่ของเครื่องแสดงตามภาษามือถือ จึงวางข้อความตามรูปแบบที่ตั้งไว้ทับ
  const due = $("#due"), drawDue = () => { $("#duev").textContent = fDate(due.value); $("#duev").classList.toggle("none", !due.value); };
  due.oninput = due.onchange = drawDue; due.onclick = () => { try { due.showPicker(); } catch {} }; drawDue();
  let loc = t.loc;
  const drawLoc = () => {
    const line = chain(loc).map((l) => l.id), box = $("#locbox");
    let html = "";
    for (let i = 0; ; i++) {
      const pa = i ? line[i - 1] : "", list = locs.filter((l) => pa ? l.pa === pa : !byId("locs", l.pa));
      if (i && (!pa || !list.length)) break;
      html += `<select id="loc${i || ""}" data-i="${i}" aria-label="สถานที่ระดับ ${i + 1}"${i ? ' class="sublv"' : " required"}>${opts(list.map((l) => [l.id, l.name]), line[i], i ? "ไม่ระบุละเอียดกว่านี้" : "เลือกสถานที่")}</select>`;
      if (!line[i]) break;
    }
    box.innerHTML = html;
    box.querySelectorAll("select").forEach((x) => x.onchange = () => { const i = +x.dataset.i; loc = x.value || (i ? line[i - 1] : ""); drawLoc(); dropdowns(); $("#loc" + (i || "")).focus(); });
  };
  drawLoc();
  const f = view.querySelector("form");
  onForm(async (v) => {
    const now = Date.now(), n = { t: v.t.trim(), d: v.d.trim(), type: v.type || "", loc, to: v.to, by: staff ? t.by : v.by, due: v.due, urg: !!v.urg, meets: [...f.querySelectorAll("[name=meets]:checked")].map((x) => x.value).concat(t.meets.filter((m) => byId("meets", m)?.hide)), cr: t.cr };
    if (!n.t) throw { say: "กรอกชื่องาน" };
    if (!(id && n.loc === t.loc) && !seeLoc(n.loc)) throw { say: `คุณไม่มีสิทธิ์ใช้ "${path(n.loc)}" ทั้งหมด ให้เลือกสถานที่ย่อยต่อ` };
    // หัวหน้ารับงานที่ Staff ส่งมาแล้วมอบต่อ = หัวหน้าเป็นผู้สั่งงาน
    if (id && !staff && !t.to && n.to && n.by === t.by && S.ppl[t.by]?.r === "staff") n.by = uid();
    n.dept = staff ? S.me.dept : n.to ? (S.ppl[n.to]?.d || "") : (t.dept || S.me.dept || "");
    Object.assign(n, audience(n), { up: now, upBy: uid() });
    if (n.to && (!id || n.to !== t.to)) Object.assign(n, { asAt: now, asBy: uid() });
    const b = writeBatch(db), nid = id || newId();
    if (id) {
      const ch = [];
      if (n.t !== t.t) ch.push(`ชื่องาน: ${n.t}`); if (n.type !== (t.type || "")) ch.push(`ประเภทงาน: ${nm("types", n.type) || "ไม่ระบุ"}`); if (n.loc !== t.loc) ch.push(`สถานที่: ${path(n.loc)}`);
      if (n.to !== t.to) ch.push(`ผู้รับผิดชอบ: ${n.to ? who(n.to) : "รอมอบหมาย"}`); if (n.due !== t.due) ch.push(`กำหนดเสร็จ: ${t.due || "ไม่กำหนด"} → ${n.due || "ไม่กำหนด"}`);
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
const LISTS = { locs: "สถานที่", secs: "ส่วน", depts: "แผนก", types: "ประเภทงาน", meets: "การประชุม" };
let setOpen = "", users = null, shutLocs = new Set();
const gmailOn = () => S.cfg.domains.includes("gmail.com");
function renderSettings() {
  const sec = (k, h, body) => `<details class="card" data-k="${k}"${setOpen === k ? " open" : ""}><summary>${h}</summary>${body}</details>`;
  const item = (l, x) => `<div class="it${x.hide ? " off" : ""}"><span class="rt">${l === "depts" ? `<span class="sub">${esc(nm("secs", x.sec))}</span>` : ""}<b>${esc(x.name)}</b>${S.cfg.lim[x.id] ? `<span class="sub">🔒 เห็นได้ ${S.cfg.lim[x.id].length} คน</span>` : ""}${x.hide ? `<span class="sub">ซ่อนอยู่</span>` : ""}</span>${isAdmin() ? `<button class="btn sm" data-ed="${l}|${x.id}">แก้ไข</button>` : ""}${isAdmin() && l === "types" ? `<button class="btn sm bad" data-rt="${x.id}" aria-label="ลบ ${esc(x.name)}">ลบ</button>` : ""}</div>`;
  const locItem = (x) => { const dep = chain(x.id).length - 1, off = chain(x.id).some((y) => y.hide);
    const sub = kids(x.id).length, shut = shutLocs.has(x.id);
    if (chain(x.id).slice(0, -1).some((y) => shutLocs.has(y.id))) return "";
    return `<div class="it${off ? " off" : ""}" style="padding-left:${dep * 12}px">${sub ? `<button class="tg" data-fold="${x.id}" aria-expanded="${!shut}" aria-label="เปิดหรือย่อ ${esc(x.name)}">${shut ? "▸" : "▾"}</button>` : `<span class="tg"></span>`}<span class="rt"><b>${esc(x.name)}</b><span class="sub">${LV[x.lv - 1]}${S.cfg.lim[x.id] ? ` · 🔒 ${S.cfg.lim[x.id].length} คน` : ""}${off ? " · ซ่อนอยู่" : ""}${shut ? ` · ย่อไว้ ${desc(x.id).length}` : ""}</span></span>${x.lv < LV.length ? `<button class="btn sm" data-add-under="${x.id}" aria-label="เพิ่มใต้ ${esc(x.name)}">＋</button>` : `<span></span>`}<button class="btn sm" data-ed="locs|${x.id}">แก้ไข</button><button class="btn sm bad" data-rm="${x.id}">ลบ</button></div>`; };
  const folds = () => S.cfg.locs.some((x) => kids(x.id).length) ? `<div class="seg"><button class="chip" data-all="0">ย่อทั้งหมด</button><button class="chip" data-all="1">เปิดทั้งหมด</button></div>` : "";
  const listSec = (l) => sec(l, LISTS[l], (l === "locs" ? folds() : "") + (l === "depts" ? S.cfg.secs.flatMap((s) => S.cfg.depts.filter((d) => d.sec === s.id)) : S.cfg[l].filter((x) => !x.del)).map((x) => l === "locs" ? locItem(x) : item(l, x)).join("") + `<button class="btn" data-ed="${l}|">เพิ่ม${LISTS[l]}</button>`);
  view.innerHTML = `<h2>ตั้งค่า</h2><section class="card"><b>${esc(S.me.name)}</b><br><span class="muted">${esc(S.me.email)}<br>${ROLES[S.me.role]}${deptName(S.me.dept) ? " · " + esc(deptName(S.me.dept)) : ""}${isAdmin() ? "" : scopeText(S.me).map((x) => "<br>📍 " + esc(x)).join("")}</span><label>รูปแบบวันที่</label><div class="seg">${chip(dateLang === "th", 'data-df="th"', "ภาษาไทย พ.ศ.")}${chip(dateLang === "en", 'data-df="en"', "ภาษาอังกฤษ ค.ศ.")}</div><span class="sub">วันนี้: ${fDay(new Date())}</span><button class="btn" id="chk">ตรวจเวอร์ชัน</button><button class="btn" id="out">ออกจากระบบ</button></section>
    ${isAdmin() ? `${S.pend.length ? `<section class="card"><h3 class="top">รออนุมัติ ${S.pend.length} คน</h3>${S.pend.map((p) => userRow(p)).join("")}</section>` : ""}
      ${sec("users", "ผู้ใช้", `<div id="us"><p class="muted">กำลังโหลด…</p></div>`)}${listSec("locs")}${listSec("secs")}${listSec("depts")}${listSec("types")}${listSec("meets")}
      ${sec("bulk", "เพิ่มหลายรายการพร้อมกัน", `<form id="bk"><label for="bl">เพิ่มเข้า</label><select id="bl"><option value="locs">สถานที่</option><option value="depts">ส่วนและแผนก</option><option value="types">ประเภทงาน</option><option value="meets">การประชุม</option></select>
        <label for="bx">พิมพ์บรรทัดละ 1 รายการ · แผนกให้ขึ้นต้นด้วย - ใต้ชื่อส่วน · สถานที่ย่อยใช้ - บอกความลึก (- สาขา, -- อาคาร)</label><textarea id="bx" rows="6" required></textarea><button class="btn pri">เพิ่มรายการ</button></form>`)}
      ${sec("mail", "อีเมลที่สมัครได้", `<p class="note">${gmailOn() ? "✅ เปิดรับ Gmail ทุกคนอยู่" : "ยังไม่เปิดรับ Gmail ทั่วไป"}<br><span class="small">ทุกคนที่สมัครต้องรอผู้ดูแลอนุมัติก่อนเห็นงาน</span></p><button class="btn${gmailOn() ? "" : " pri"}" id="gm">${gmailOn() ? "ปิดรับ Gmail" : "เปิดรับ Gmail ทุกคน"}</button>
        <form id="dm"><label for="dx">โดเมนอีเมลที่สมัครได้ (บรรทัดละ 1 โดเมน ไม่ต้องใส่ @)</label><textarea id="dx" rows="3">${esc(S.cfg.domains.join("\n"))}</textarea><button class="btn pri">บันทึกโดเมน</button></form>
        <form id="iv"><label for="ie">เพิ่มอีเมลรายคน (ถ้าโดเมนไม่อยู่ในรายการข้างบน)</label><input id="ie" type="email" required><button class="btn">เพิ่มอีเมล</button></form><div id="il"></div>`)}
      ${sec("exp", "Export ข้อมูล", `<p>งานทั้งหมดเป็นไฟล์ CSV เปิดด้วย Excel ได้ ไม่รวมรูป</p><button class="btn pri" id="ex">Export งานทั้งหมด</button>`)}` : listSec("types")}
    ${isAdmin() ? `<a class="card menulink" href="#/trash">🗑️ ถังขยะ${S.trash.length ? ` (${S.trash.length})` : ""}</a>` : ""}<a class="card menulink" href="#/share">📲 แชร์แอปให้เพื่อน</a><a class="card menulink" href="#/help">คู่มือการใช้งาน</a>`;
  $("#out").onclick = logout;
  $("#chk").onclick = (e) => checkNow(e.target);
  view.querySelectorAll("[data-df]").forEach((b) => b.onclick = () => {
    dateLang = b.dataset.df; try { localStorage.setItem("ga360.date", dateLang); } catch {}
    showDate(); renderSettings();
  });
  view.querySelectorAll("[data-ed]").forEach((b) => b.onclick = () => editItem(...b.dataset.ed.split("|")));
  view.querySelectorAll("details").forEach((d) => d.ontoggle = () => { if (d.open) { setOpen = d.dataset.k; if (setOpen === "users") loadUsers(); if (setOpen === "mail") loadInvites(); } else if (setOpen === d.dataset.k) setOpen = ""; });
  if (!isAdmin()) return;
  bindUsers(view);
  const redraw = () => { const y = scrollY; renderSettings(); scrollTo(0, y); };
  view.querySelectorAll("[data-fold]").forEach((b) => b.onclick = () => { const id = b.dataset.fold; shutLocs.has(id) ? shutLocs.delete(id) : shutLocs.add(id); redraw(); });
  view.querySelectorAll("[data-all]").forEach((b) => b.onclick = () => { shutLocs = new Set(b.dataset.all === "1" ? [] : S.cfg.locs.filter((x) => kids(x.id).length).map((x) => x.id)); redraw(); });
  view.querySelectorAll("[data-add-under]").forEach((b) => b.onclick = () => { shutLocs.delete(b.dataset.addUnder); editItem("locs", "", b.dataset.addUnder); });
  view.querySelectorAll("[data-rm]").forEach((b) => b.onclick = () => run(b, () => delLoc(b.dataset.rm)));
  view.querySelectorAll("[data-rt]").forEach((b) => b.onclick = () => run(b, () => delType(b.dataset.rt)));
  $("#bk").onsubmit = (e) => { e.preventDefault(); run(e.submitter, () => bulkAdd($("#bl").value, $("#bx").value)); };
  $("#gm").onclick = (e) => run(e.target, async () => { const on = gmailOn(), ds = S.cfg.domains.filter((x) => x !== "gmail.com");
    if (!on) ds.push("gmail.com");
    await saveCfg({ domains: ds }); S.cfg.domains = ds; if (location.hash === "#/settings") redraw(); toast(on ? "ปิดรับ Gmail แล้ว" : "เปิดรับ Gmail แล้ว"); });
  $("#dm").onsubmit = (e) => { e.preventDefault(); run(e.submitter, async () => {
    const ds = [...new Set($("#dx").value.split(/\s+/).map((x) => lower(x).replace(/^@/, "")).filter(Boolean))];
    if (ds.some((d) => !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d))) throw { say: "มีโดเมนที่รูปแบบไม่ถูกต้อง" };
    await saveCfg({ domains: ds }); S.cfg.domains = ds; if (location.hash === "#/settings") redraw(); toast("บันทึกโดเมนแล้ว"); }); };
  $("#iv").onsubmit = (e) => { e.preventDefault(); run(e.submitter, async () => { await setDoc(D("invites", lower($("#ie").value)), { by: uid(), at: Date.now() }); $("#ie").value = ""; toast("เพิ่มแล้ว ให้เขาสมัครด้วยอีเมลนี้ได้เลย"); loadInvites(); }); };
  $("#ex").onclick = (e) => run(e.target, exportCsv);
}
// เปลี่ยนรายการสถานที่ = กางสิทธิ์รายคนใหม่ใน batch เดียวกัน ที่เพิ่มหรือย้ายจึงตามตัวแม่ทันที
async function saveCfg(o) {
  if (!o.locs) return setDoc(D("meta", "config"), o, { merge: true });
  const b = writeBatch(db); b.set(D("meta", "config"), o, { merge: true });
  (await getDocs(collection(db, "users"))).forEach((d) => {
    const p = d.data(); if (!p.pick) return;
    const n = scopeOf(p.pick, !p.sl, o.locs);
    if (JSON.stringify([n.sl, n.el]) !== JSON.stringify([p.sl || null, p.el || []]) || Object.keys(n.pick).length !== Object.keys(p.pick).length) b.update(d.ref, scopeDoc(n));
  });
  return commit(b);
}
const scopeDoc = (n) => ({ pick: n.pick, sl: n.sl || deleteField(), el: n.el });
const userRow = (p) => `<div class="it"><span class="rt"><b>${esc(p.name)}</b><span class="sub">${esc(p.email)}</span><span class="sub">${ROLES[p.role] || (p.role === "off" ? "ปิดการใช้งาน" : "รออนุมัติ")}${deptName(p.dept) ? " · " + esc(deptName(p.dept)) : ""}</span>${p.role in ROLES && p.role !== "admin" ? scopeText(p).map((x) => `<span class="sub">📍 ${esc(x)}</span>`).join("") : ""}</span><button class="btn sm" data-u="${p.id}">${p.role === "pending" ? "อนุมัติ" : "แก้ไข"}</button></div>`;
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
  const pick = { ...p.pick }, open = new Set(Object.keys(pick).flatMap((id) => chain(id).slice(0, -1).map((l) => l.id))); let all = !p.sl;
  const m = dialog(`<h2>${esc(p.email)}</h2><label for="un">ชื่อที่แสดง</label><input id="un" name="name" maxlength="80" value="${esc(p.name)}" required>
    <label for="ur">บทบาท</label><select id="ur" name="role" required>${opts([...Object.entries(ROLES), ["off", "ปิดการใช้งาน"]], p.role, p.role === "pending" ? "เลือกบทบาท" : undefined)}</select>
    <label for="ud">แผนก (หัวหน้าส่วนเลือกทั้งส่วนได้)</label><select id="ud" name="dept">${deptOpts(p.dept, "ไม่ระบุ")}</select>
    <h3>สิทธิ์ตามสถานที่</h3><p class="sub" id="sn"></p><div id="sc"><div class="seg" id="sa"></div><div id="sr"></div><div id="st"></div><p class="sub">ดู = แก้ได้ตามบทบาทเดิม · แก้ได้ทุกงาน = แก้งานของคนอื่นได้ด้วย แต่ลบไม่ได้ · งานที่คนนี้สร้าง สั่ง หรือรับผิดชอบ เห็นเสมอ · สถานที่ที่มี 🔒 ใช้รายชื่อของสถานที่นั้น</p></div>`, async (v) => {
    const name = v.get("name").trim(), role = v.get("role"), dept = v.get("dept") || "";
    if (!name || !role) throw { say: "กรอกชื่อและเลือกบทบาท" };
    if (role === "staff" && !dept) throw { say: "Staff ต้องเลือกแผนก" };
    if (p.id === uid() && role !== "admin") throw { say: "เปลี่ยนบทบาทตัวเองไม่ได้ ให้ผู้ดูแลอีกคนทำ" };
    const lim = ["head", "exec", "staff"].includes(role), n = lim ? scopeOf(pick, all, S.cfg.locs) : { pick: {}, sl: null, el: [] };
    if (lim && !all && !n.sl.length) throw { say: "ยังไม่ได้เลือกสถานที่ที่ให้เห็น" };
    const b = writeBatch(db);
    b.update(D("users", p.id), { name, role, dept, ...(p.pick || p.sl || !all || Object.keys(n.pick).length ? scopeDoc(n) : {}) });
    b.set(D("meta", "people"), { m: { [p.id]: { n: name, r: role, d: dept } } }, { merge: true });
    await commit(b);
    if (dept !== p.dept) await syncTasks(where("to", "==", p.id), (t) => ({ dept }), true);
  });
  const q = (s) => m.querySelector(s), RK = { v: 1, e: 2 };
  const eff = (id) => chain(id).reduce((a, l) => Math.max(a, RK[pick[l.id]] || 0), all ? 1 : 0);
  const draw = () => {
    q("#sa").innerHTML = chip(all, 'type="button" data-all="1"', "เห็นทุกสถานที่") + chip(!all, 'type="button" data-all="0"', "เฉพาะที่เลือก");
    const tops = S.cfg.locs.filter((l) => !byId("locs", l.pa));
    q("#sr").innerHTML = all || !tops.length ? "" : `<p class="lb">เลือกทั้ง Area (แตะได้หลายอัน)</p><div class="wrap">${tops.map((l) => chip(pick[l.id], `type="button" data-ar="${l.id}"`, esc(l.name))).join("")}</div><p class="lb">ตั้งละเอียดรายที่</p>`;
    q("#st").innerHTML = S.cfg.locs.filter((l) => chain(l.id).slice(0, -1).every((x) => open.has(x.id))).map((l) => {
      const line = chain(l.id), min = line.length > 1 ? eff(line.at(-2).id) : all ? 1 : 0, sub = kids(l.id).length, op = open.has(l.id), n = desc(l.id).length, some = desc(l.id).filter((x) => pick[x.id]).length;
      const note = !n ? "" : eff(l.id) ? `รวม ${n} ที่ย่อย` : some ? "เลือกไว้บางที่" : "";
      return `<div class="tn sc" style="padding-left:${(line.length - 1) * 12}px">${sub ? `<button type="button" class="tg" data-op="${l.id}" aria-expanded="${op}" aria-label="เปิดหรือย่อ ${esc(l.name)}">${op ? "▾" : "▸"}</button>` : `<span class="tg"></span>`}<span class="rt">${esc(l.name)}${S.cfg.lim[l.id] ? " 🔒" : ""}${note ? `<span class="sub">${note}</span>` : ""}</span><select data-s="${l.id}" aria-label="${esc(l.name)}"${min === 2 ? " disabled" : ""}>${opts([["0", "ไม่เห็น"], ["1", "ดู"], ["2", "แก้ได้ทุกงาน"]].slice(min), String(eff(l.id)))}</select></div>`;
    }).join("") || `<p class="muted">ยังไม่มีสถานที่</p>`;
    m.querySelectorAll("[data-all]").forEach((b) => b.onclick = () => { all = b.dataset.all === "1"; draw(); });
    m.querySelectorAll("[data-ar]").forEach((b) => b.onclick = () => { const id = b.dataset.ar; pick[id] ? delete pick[id] : (pick[id] = "v"); draw(); q(`[data-ar="${id}"]`).focus(); });
    m.querySelectorAll("[data-op]").forEach((b) => b.onclick = () => { const id = b.dataset.op; open.has(id) ? open.delete(id) : open.add(id); draw(); });
    m.querySelectorAll("[data-s]").forEach((x) => x.onchange = () => { const id = x.dataset.s; delete pick[id]; if (+x.value > eff(id)) pick[id] = x.value === "2" ? "e" : "v"; draw(); dropdowns(); q(`[data-s="${id}"]`).focus(); });
  };
  const roleOn = () => { const r = q("#ur").value, on = ["head", "exec", "staff"].includes(r);
    q("#sc").hidden = !on; q("#sn").hidden = on;
    q("#sn").textContent = r === "admin" ? "ผู้ดูแลเห็นและแก้ได้ทุกสถานที่ จึงจำกัดไม่ได้ ถ้าต้องการจำกัด ให้เปลี่ยนบทบาทเป็น หัวหน้า ผู้บริหาร หรือ Staff ก่อน" : r === "off" ? "ปิดการใช้งานอยู่ จึงไม่เห็นงานเลย" : "เลือกบทบาทก่อน แล้วจึงตั้งสิทธิ์ได้"; };
  q("#ur").onchange = roleOn; roleOn(); draw();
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
// รายชื่อจำกัดคนเห็นของสถานที่สืบทอดลงลูกทุกตัว คืนค่า lim ที่ต้องเขียน { id: รายชื่อ | null }
function locLim(id, own, before) {
  const out = {}, same = (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null);
  if (!same(own, S.cfg.lim[id])) out[id] = own;
  if (own || before) (id ? desc(id) : []).forEach((c) => { if (!same(own, S.cfg.lim[c.id])) out[c.id] = own; });
  return out;
}
const limPatch = (o) => Object.keys(o).length ? { lim: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v || deleteField()])) } : {};
function editItem(l, id, under = "") {
  const up = byId("locs", under), x = byId(l, id) || { name: "", pa: under, lv: up ? up.lv + 1 : 1 }, canLim = l === "locs" || l === "depts", L = S.cfg.lim[id];
  const inside = id && l === "locs" ? [id, ...desc(id).map((y) => y.id)] : [];
  const parents = l === "locs" ? S.cfg.locs.filter((y) => y.lv < LV.length && !inside.includes(y.id)).map((y) => [y.id, path(y.id)]) : [];
  const m = dialog(`<h2>${id ? "แก้ไข" : "เพิ่ม"}${LISTS[l]}</h2><label for="xn">ชื่อ</label><input id="xn" name="name" maxlength="80" value="${esc(x.name)}" required>
    ${l === "depts" ? `<label for="xs">อยู่ในส่วน</label><select id="xs" name="sec" required>${opts(live("secs").map((s) => [s.id, s.name]), x.sec, "เลือกส่วน")}</select>` : ""}
    ${l === "locs" ? `<label for="xa">อยู่ใต้</label><select id="xa" name="pa">${opts(parents, x.pa, "ไม่มี (บนสุด)")}</select><label for="xv">ระดับ</label><select id="xv" name="lv"></select>` : ""}
    ${id && l !== "locs" ? `<label for="xp">ลำดับที่</label><input id="xp" name="pos" type="number" min="1" max="${S.cfg[l].filter((y) => !y.del).length}" value="${S.cfg[l].indexOf(x) + 1}">` : ""}${id ? `<label class="ck"><input type="checkbox" name="hide"${x.hide ? " checked" : ""}> ซ่อน (เลิกใช้ แต่เก็บงานเก่าไว้)</label>` : ""}
    ${canLim ? `<label class="ck"><input type="checkbox" name="lim"${L ? " checked" : ""}> จำกัดคนเห็น</label><p class="sub" id="li" hidden></p><fieldset id="lm"${L ? "" : " hidden"}><legend>คนที่เห็นงานได้ (ผู้ดูแลเห็นเสมอ)</legend>${people(["head", "exec", "staff"]).map(([u, p]) => `<label class="ck"><input type="checkbox" name="u" value="${u}"${L?.includes(u) ? " checked" : ""}> ${esc(p.n)}</label>`).join("") || `<p class="muted">ยังไม่มีผู้ใช้อื่น</p>`}</fieldset>` : ""}`, async (v) => {
    const name = v.get("name").trim(); if (!name) throw { say: "กรอกชื่อ" };
    const loc = l === "locs", pa = loc ? v.get("pa") || "" : "", lv = loc ? +v.get("lv") : 0;
    if (S.cfg[l].some((y) => !y.del && y.id !== id && y.name === name && (l !== "depts" || y.sec === v.get("sec")) && (!loc || y.pa === pa))) throw { say: "มีชื่อนี้แล้ว" };
    if (loc) {
      const top = byId("locs", pa), low = id ? Math.min(...kids(id).map((y) => y.lv)) : Infinity;
      if (inside.includes(pa)) throw { say: "ย้ายไปอยู่ใต้ตัวเองไม่ได้" };
      if (!lv || (top && lv <= top.lv)) throw { say: "ระดับต้องต่ำกว่าตัวแม่" };
      if (lv >= low) throw { say: `มีรายการลูกระดับ ${LV[low - 1]} อยู่ ต้องเลือกระดับที่สูงกว่านั้น` };
    }
    // เพิ่มชื่อเดียวกับประเภทที่เคยลบ = เอาตัวเดิมกลับมา งานเก่าจึงผูกกันเหมือนเดิม
    const old = !id && l === "types" && S.cfg.types.find((y) => y.del && y.name === name);
    const n = { id: id || old?.id || l[0] + newId().slice(0, 7), name, ...(l === "depts" ? { sec: v.get("sec") } : {}), ...(loc ? { pa, lv } : {}), ...(v.get("hide") ? { hide: true } : {}) };
    // เพิ่มประเภทงานใหม่: ต่อท้ายอย่างเดียว (rules ให้คนที่ไม่ใช่ผู้ดูแลทำได้แค่นี้) เพิ่มพร้อมกันหลายคนไม่ทับกัน
    if (l === "types" && !id && !(old && isAdmin())) return saveCfg({ types: arrayUnion({ id: old ? l[0] + newId().slice(0, 7) : n.id, name }) });
    const arr = S.cfg[l].filter((y) => y.id !== n.id), pos = id && !loc ? Math.min(Math.max(+v.get("pos") || 1, 1), arr.length + 1) - 1 : arr.length;
    arr.splice(pos, 0, n);
    const inh = loc && S.cfg.lim[pa], nl = inh || (canLim && v.get("lim") ? v.getAll("u").sort() : null);
    let set = {};
    if (loc) {
      set = locLim(id, nl, L);
      if (!id) set = nl ? { [n.id]: nl } : {};
      const other = Object.keys(set).filter((k) => k !== id && S.cfg.lim[k] && JSON.stringify(S.cfg.lim[k]) !== JSON.stringify(L || null)).length;
      if (inh && L && JSON.stringify(L) !== JSON.stringify(inh) && !confirm(`"${name}" จะใช้รายชื่อคนเห็นของตัวแม่แทนรายชื่อเดิม ทำต่อไหม`)) throw { say: "ยังไม่ได้บันทึก" };
      if (!nl && L && desc(id).some((c) => S.cfg.lim[c.id]) && !confirm("ปลดจำกัดคนเห็นของรายการย่อยทั้งหมดด้วย ทำต่อไหม")) throw { say: "ยังไม่ได้บันทึก" };
      if (nl && other && !confirm(`รายการย่อย ${other} รายการมีรายชื่อของตัวเอง จะเปลี่ยนตามตัวแม่ ทำต่อไหม`)) throw { say: "ยังไม่ได้บันทึก" };
    } else if (canLim && JSON.stringify(nl) !== JSON.stringify(L || null)) set = { [n.id]: nl };
    await saveCfg({ [l]: arr, ...limPatch(set) });
    for (const k of Object.keys(set)) if (k !== n.id || id) await syncTasks(where(loc ? "loc" : "dept", "==", k));
  });
  const q = (s) => m.querySelector(s), box = q("[name=lim]");
  // ตัวแม่จำกัดคนเห็นอยู่ ลูกแก้เองไม่ได้
  let own = L ? [...L] : null;
  const lock = () => {
    if (!box) return;
    const pa = q("#xa")?.value, inh = pa && S.cfg.lim[pa];
    const show = inh || (box.disabled ? own : box.checked ? [...m.querySelectorAll("[name=u]:checked")].map((c) => c.value) : null);
    if (inh && !box.disabled) own = box.checked ? [...m.querySelectorAll("[name=u]:checked")].map((c) => c.value) : null;
    box.disabled = !!inh; box.checked = !!show;
    m.querySelectorAll("[name=u]").forEach((c) => { c.checked = !!show?.includes(c.value); c.disabled = !!inh; });
    q("#li").hidden = !inh; q("#li").textContent = inh ? `🔒 จำกัดคนเห็นตาม "${path(pa)}" แก้ได้ที่ตัวแม่` : "";
    q("#lm").hidden = !box.checked;
  };
  const levels = () => {
    const top = byId("locs", q("#xa").value), min = top ? top.lv + 1 : 1, cur = +q("#xv").value || x.lv;
    q("#xv").innerHTML = opts(LV.map((n, i) => [String(i + 1), `${i + 1} ${n}`]).slice(min - 1), String(Math.max(cur, min)));
  };
  if (box) box.onchange = () => (q("#lm").hidden = !box.checked);
  if (l === "locs") { levels(); q("#xa").onchange = () => { levels(); lock(); }; }
  lock();
}
// ลบได้เฉพาะสถานที่ที่ไม่มีงานเลย (รวมงานที่เสร็จแล้ว) ไม่อย่างนั้นงานเก่าจะไม่รู้ว่าอยู่ที่ไหน
async function delLoc(id) {
  const x = byId("locs", id); if (!x) return;
  if (kids(id).length) throw { say: `ลบ "${x.name}" ไม่ได้ เพราะมีรายการย่อยอยู่ ให้ลบหรือย้ายรายการย่อยก่อน` };
  if ((await getDocs(query(collection(db, "tasks"), where("loc", "==", id), limit(1)))).docs.length)
    throw { say: `ลบ "${x.name}" ไม่ได้ เพราะมีงานใช้อยู่ (รวมงานในถังขยะ) ให้กดแก้ไขแล้วเลือกซ่อนแทน` };
  if (!confirm(`ลบสถานที่ "${x.name}"?`)) return;
  await saveCfg({ locs: S.cfg.locs.filter((y) => y.id !== id), ...(S.cfg.lim[id] ? { lim: { [id]: deleteField() } } : {}) });
  toast("ลบแล้ว"); setTimeout(renderSettings, 50);
}
// ลบประเภทงาน = ติดป้าย del (และ hide ให้แอปรุ่นเก่าซ่อนด้วย) ชื่อยังอยู่ งานเก่าจึงแสดงได้ครบ
async function delType(id) {
  const x = byId("types", id); if (!x || !isAdmin()) return;
  if (!confirm(`ลบประเภทงาน "${x.name}"?\nงานเก่ายังแสดงชื่อนี้ แต่งานใหม่จะเลือกไม่ได้`)) return;
  await saveCfg({ types: S.cfg.types.map((y) => y.id === id ? { ...y, hide: true, del: true } : y) });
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
  } else if (l === "locs") {
    const line = [], lim = {};
    for (const x of lines) {
      const d = x.match(/^[-\s]*/)[0].replace(/\s/g, "").length, name = x.replace(/^[-\s]+/, "").slice(0, 80);
      if (!name) continue;
      while (line.length && line.at(-1).d >= d) line.pop();
      if (d && !line.length) throw { say: `"${name}" ต้องมีรายการแม่อยู่บรรทัดก่อนหน้า` };
      const up = line.at(-1)?.it;
      let it = out.locs.find((y) => y.name === name && y.pa === (up?.id || ""));
      if (!it) {
        const lv = Math.max(d + 1, up ? up.lv + 1 : 1);
        if (lv > LV.length) throw { say: `"${name}" ลึกเกิน ${LV.length} ระดับ` };
        out.locs.push((it = { id: mk("locs"), name, pa: up?.id || "", lv })); n++;
        const inh = up && (lim[up.id] || S.cfg.lim[up.id]); if (inh) lim[it.id] = inh;
      }
      line.push({ d, it });
    }
    Object.assign(out, limPatch(lim));
  } else for (const x of lines) {
    const name = x.slice(0, 80), old = out[l].find((y) => y.name === name);
    if (old && !old.del) continue;
    if (old) out[l] = out[l].filter((y) => y !== old);
    out[l].push({ id: old?.id || mk(l), name }); n++;
  }
  await saveCfg(out); toast(`เพิ่ม ${n} รายการ`); setOpen = l; setTimeout(renderSettings, 0);
}
async function exportCsv() {
  const ds = (await getDocs(collection(db, "tasks"))).docs.map((d) => ({ id: d.id, ...d.data() })).filter((t) => !t.delAt).sort((a, b) => a.at - b.at);
  const cell = (v) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const day = (ms) => ms ? fTime(ms) : "";
  const R = [["ชื่องาน", "รายละเอียด", "ประเภทงาน", "สถานที่", "ส่วน", "แผนก", "ผู้รับผิดชอบ", "ผู้สั่งงาน", "สร้างโดย", "สร้างเมื่อ", "กำหนดเสร็จ", "สถานะ", "ติดอะไรอยู่", "ด่วน", "ประชุม", "เสร็จเมื่อ", "จำนวนรูป", "จำนวนความเห็น", "ความเห็นล่าสุด", "ลิงก์"],
    ...ds.map((t) => [t.t, t.d, nm("types", t.type), path(t.loc), nm("secs", secOf(t.dept)), nm("depts", t.dept), t.to && who(t.to), who(t.by), who(t.cr), day(t.at), t.due ? fDate(t.due) : "", ST[t.st], t.why, t.urg ? "ด่วน" : "", t.meets.map((m) => nm("meets", m)).join(", "), day(t.doneAt), t.ph.length, t.cm, t.lc?.x, `${location.origin}${location.pathname}#/t/${t.id}`])];
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + R.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
  a.download = `GA360_${today()}.csv`; a.click(); toast(`Export ${ds.length} งาน`);
}

// ---------- หน้ารอ ----------
function renderWait() {
  const off = S.me?.role === "off", no = S.me === null;
  view.innerHTML = `<section class="card auth"><h2>${no ? "อีเมลนี้ยังสมัครไม่ได้" : off ? "บัญชีถูกปิดการใช้งาน" : "รอผู้ดูแลอนุมัติ"}</h2>
    <p class="note"><b>${esc(S.me?.name || user.displayName || "")}</b><br>${esc(user.email)}</p>
    <p>${no ? "แจ้งผู้ดูแลให้เปิดรับอีเมลนี้ แล้วกดลองอีกครั้ง" : off ? "ติดต่อผู้ดูแลถ้าต้องการใช้งานอีก" : "ยืนยันอีเมลแล้ว เมื่อผู้ดูแลอนุมัติ หน้านี้จะเปิดแอปให้เอง"}</p>
    ${no ? `<button class="btn pri" id="re">ลองอีกครั้ง</button>` : ""}<button class="btn" id="out">ออกจากระบบ</button></section>`;
  $("#out").onclick = logout; if (no) $("#re").onclick = () => { tried = false; stopData(); startMe(); };
}

// ---------- รายงาน PDF ----------
// วาดแต่ละหน้าลง canvas (เบราว์เซอร์จัดสระวรรณยุกต์ไทยให้ถูก) แล้วใส่เป็นรูป JPEG ในไฟล์ PDF จึงไม่ต้องใช้ไลบรารีหรือฝังฟอนต์
const PW = 1240, PH = 1754, PM = 70, PCW = PW - PM * 2;
const graphemes = (s) => s.match(/[^\p{M}]\p{M}*|\p{M}+/gu) || [];
const words = (s) => window.Intl?.Segmenter ? [...new Intl.Segmenter("th", { granularity: "word" }).segment(s)].map((x) => x.segment) : s.split(/(\s+)/);
function wrap(g, text, w) {
  const out = [];
  for (const para of String(text ?? "").split("\n")) {
    let line = "";
    for (const word of words(para)) {
      for (const bit of g.measureText(word).width > w ? graphemes(word) : [word]) {
        if (line && g.measureText(line + bit).width > w) { out.push(line.trimEnd()); line = bit.trimStart(); }
        else line += bit;
      }
    }
    out.push(line.trimEnd());
  }
  return out;
}
function pager() {
  const c = document.createElement("canvas"); c.width = PW; c.height = PH;
  const g = c.getContext("2d"), pages = [];
  const P = { g, pages, y: PM, font(size, bold, color = "#1F1C27") { g.font = `${bold ? 700 : 400} ${size}px system-ui, -apple-system, "Noto Sans Thai", sans-serif`; g.fillStyle = color; g.textBaseline = "top"; } };
  const clear = () => { g.fillStyle = "#fff"; g.fillRect(0, 0, PW, PH); P.y = PM; };
  P.flush = async () => {
    P.font(20, false, "#6E625A"); g.fillText(`GA360 · หน้า ${pages.length + 1}`, PM, PH - 50);
    pages.push(await new Promise((ok, no) => c.toBlob((b) => b ? ok(b) : no({ say: "สร้างหน้ารายงานไม่ได้ ลองเลือกงานให้น้อยลง" }), "image/jpeg", 0.85)));
    clear();
  };
  // ที่เหลือไม่พอ ขึ้นหน้าใหม่
  P.room = async (h) => { if (P.y + h <= PH - 80) return false; await P.flush(); return true; };
  P.text = async (text, { size = 26, bold = false, color, x = PM, w = PCW, gap = 6 } = {}) => {
    P.font(size, bold, color);
    for (const line of wrap(g, text, w)) { await P.room(size * 1.5); P.font(size, bold, color); g.fillText(line, x, P.y); P.y += size * 1.5; }
    P.y += gap;
  };
  clear();
  return P;
}
// ไฟล์ PDF ขนาด A4 หน้าละ 1 รูป
async function makePdf(jpgs) {
  const enc = new TextEncoder(), parts = [], at = [];
  let len = 0;
  const put = (x) => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, head, data) => { at[n] = len; put(`${n} 0 obj\n${head}\n`); if (data) { put("stream\n"); put(data); put("\nendstream\n"); } put("endobj\n"); };
  put("%PDF-1.4\n");
  obj(1, "<</Type/Catalog/Pages 2 0 R>>");
  obj(2, `<</Type/Pages/Count ${jpgs.length}/Kids[${jpgs.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}]>>`);
  for (let i = 0; i < jpgs.length; i++) {
    const n = 3 + i * 3, img = new Uint8Array(await jpgs[i].arrayBuffer()), draw = enc.encode("q 595 0 0 842 0 0 cm /I Do Q");
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`);
    obj(n + 1, `<</Length ${draw.length}>>`, draw);
    obj(n + 2, `<</Type/XObject/Subtype/Image/Width ${PW}/Height ${PH}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${img.length}>>`, img);
  }
  const x = len;
  put(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<</Size ${at.length}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}
const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function buildReport(ts, label, withCm, step) {
  const P = pager(), g = P.g;
  let missing = 0;
  await P.text("รายงานงาน GA", { size: 46, bold: true, color: "#1A46BA" });
  await P.text(`${label} · ${ts.length} งาน\nจัดทำโดย ${S.me.name} · ${fTime(Date.now())}`, { size: 24, color: "#6E625A", gap: 24 });
  const stat = (t) => `${ST[t.st]}${late(t) ? " · เลยกำหนด" : ""}${t.urg && t.open ? " · ด่วน" : ""}`;
  const cols = [["#", 60], ["งาน", 330], ["สถานที่", 270], ["ผู้รับผิดชอบ", 170], ["กำหนดเสร็จ", 150], ["สถานะ", 120]];
  const row = async (cells, head) => {
    P.font(21, head);
    const lines = cells.map((c, i) => wrap(g, c, cols[i][1] - 14)), h = Math.max(...lines.map((l) => l.length)) * 31 + 14;
    if (await P.room(h) && !head) await row(cols.map((c) => c[0]), true);
    if (head) { g.fillStyle = "#E3EAF8"; g.fillRect(PM, P.y, PCW, h); }
    P.font(21, head);
    let x = PM;
    lines.forEach((l, i) => { l.forEach((s, j) => g.fillText(s, x + 7, P.y + 7 + j * 31)); x += cols[i][1]; });
    P.y += h; g.fillStyle = "#CFC6BA"; g.fillRect(PM, P.y - 1, PCW, 1);
  };
  await row(cols.map((c) => c[0]), true);
  for (const [i, t] of ts.entries()) await row([String(i + 1), t.t, path(t.loc), t.to ? who(t.to) : "รอมอบหมาย", t.due ? fDate(t.due) : "-", stat(t)]);
  await P.flush();
  for (const [i, t] of ts.entries()) {
    step(i + 1);
    P.y += P.y > PM ? 30 : 0;
    await P.room(420);
    P.font(30, true);
    const head = wrap(g, `${i + 1}. ${t.t}`, PCW - 32), h = head.length * 45 + 24;
    g.fillStyle = "#1A46BA"; g.fillRect(PM, P.y, PCW, h);
    P.font(30, true, "#fff"); head.forEach((s, j) => g.fillText(s, PM + 16, P.y + 12 + j * 45));
    P.y += h + 14;
    const info = [["สถานะ", stat(t)], ["ประเภทงาน", nm("types", t.type) || "ไม่ระบุ"], ["สถานที่", path(t.loc) || "-"], ["ผู้รับผิดชอบ", t.to ? who(t.to) : "รอมอบหมาย"], ["แผนก", deptName(t.dept) || "-"], ["ผู้สั่งงาน", who(t.by)], ["สร้างเมื่อ", fTime(t.at)], ["กำหนดเสร็จ", fDate(t.due)]];
    if (!t.open && t.doneAt) info.push(["เสร็จเมื่อ", fTime(t.doneAt)]);
    for (const [k, v] of info) {
      await P.room(39); P.font(24, false, "#6E625A"); g.fillText(k, PM, P.y);
      await P.text(v, { size: 24, x: PM + 220, w: PCW - 220, gap: 0 });
    }
    P.y += 8;
    if (t.st === "stuck" && t.why) await P.text(`ติดอะไรอยู่: ${t.why}`, { size: 24, bold: true, color: "#7A2616" });
    if (t.d) { await P.text("รายละเอียด", { size: 24, bold: true, gap: 0 }); await P.text(t.d, { size: 24 }); }
    for (const [k, title] of [["b", "รูปก่อน"], ["a", "รูปหลัง"]]) {
      const list = t.ph.filter((p) => p.k === k);
      for (let n = 0; n < list.length; n += 2) {
        const imgs = await Promise.all(list.slice(n, n + 2).map(async (p) => { try { return await loadImg(await photoUrl(t.id, p.id)); } catch { missing++; return null; } }));
        const bw = (PCW - 20) / 2, h = Math.max(60, ...imgs.map((m) => m ? m.height * Math.min(bw / m.width, 540 / m.height) : 0));
        // ขึ้นหน้าใหม่ต้องบอกว่ารูปเป็นของงานข้อไหน
        const moved = await P.room(h + (n ? 20 : 60));
        if (!n || moved) await P.text(moved ? `${title} · ข้อ ${i + 1}. ${t.t}` : title, { size: 24, bold: true, gap: 4 });
        imgs.forEach((m, j) => {
          const x = PM + j * (bw + 20);
          if (!m) { P.font(22, false, "#7A2616"); g.fillText("โหลดรูปนี้ไม่ได้", x, P.y); return; }
          const s = Math.min(bw / m.width, 540 / m.height);
          g.drawImage(m, x, P.y, m.width * s, m.height * s);
        });
        P.y += h + 20;
      }
    }
    if (withCm && t.cm) {
      const cs = (await getDocs(collection(db, "tasks", t.id, "c"))).docs.map((d) => d.data()).filter((c) => c.k === "c").sort((a, b) => a.at - b.at);
      if (cs.length) await P.text("ความเห็น", { size: 24, bold: true, gap: 0 });
      for (const c of cs) await P.text(`${who(c.by)} (${fTime(c.at)}): ${c.x}`, { size: 22, gap: 2 });
    }
  }
  if (P.y > PM) await P.flush();
  return { pages: P.pages, pdf: await makePdf(P.pages), missing };
}
const FMTS = [["pdf", "PDF"], ["xls", "Excel"], ["line", "ข้อความ LINE"]];
let repUrls = [], repFmt = "pdf";
const repClear = () => { repUrls.forEach((u) => URL.revokeObjectURL(u)); repUrls = []; const o = $("#rout"); if (o) o.innerHTML = ""; };
async function renderReport() {
  repClear();
  const st = S.f.st, chosen = S.picking && S.sel.size > 0;
  view.innerHTML = `<section class="card" id="rep"><h2>ส่งออกงาน</h2><p class="muted">กำลังโหลด…</p></section>`;
  let all;
  try { all = chosen ? [] : st === "done" ? await loadDone(doneMon) : openTasks().filter(TESTS[st]).sort(rank); }
  catch (e) { view.innerHTML = `<section class="card"><p class="msg">${esc(errText(e))}</p><a href="#/">กลับ</a></section>`; return; }
  if (location.hash !== "#/report") return;
  // ที่เลือกจากหน้าหลัก ใช้ข้อมูลล่าสุด และตัดงานที่ถูกลบออก
  all = chosen ? [...S.sel].map(([id, t]) => findTask(id) || t).filter((t) => t && !t.delAt).sort(rank) : all.filter(matchF);
  const ts = all.filter((t) => !t.lim), locked = all.length - ts.length;
  const label = chosen ? "งานที่เลือก" : { open: "งานค้าง", late: "งานเลยกำหนด", stuck: "งานติดปัญหา", wait: "งานรอมอบหมาย", done: `งานที่เสร็จ ${dfmt(new Date(doneMon + "-01T00:00"), { month: "long", year: "numeric" })}` }[st];
  view.innerHTML = `<section class="card" id="rep"><h2>ส่งออกงาน</h2><p>${esc(label)}${chosen ? "" : " ตามตัวกรองหน้าหลัก"} · เอาเครื่องหมายออกจากงานที่ไม่ต้องการส่ง</p>
    ${locked ? `<p class="note">ไม่รวมงาน 🔒 ${locked} งาน</p>` : ""}
    ${ts.length ? `<label class="ck"><span><b>เลือกทั้งหมด</b></span><input type="checkbox" id="rall" checked></label>
    <div class="replist">${ts.map((t) => `<label class="ck"><span>${esc(t.t)}<br><span class="sub">${esc(path(t.loc))} · ${ST[t.st]}${t.ph.length ? ` · รูป ${t.ph.length}` : ""}</span></span><input type="checkbox" data-r="${t.id}" checked></label>`).join("")}</div>
    <div class="chips" id="fmts">${FMTS.map(([k, v]) => chip(repFmt === k, `data-fmt="${k}"`, v)).join("")}</div>
    <div id="ropt"></div><button class="btn pri" id="rgo"></button>` : `<p class="muted">ไม่มีงานตามที่เลือก ลองเลือกงานหรือเปลี่ยนตัวกรองที่หน้าหลัก</p>`}
    <div id="rout"></div><a href="#/">กลับหน้าหลัก</a></section>`;
  if (!ts.length) return;
  const boxes = [...view.querySelectorAll("[data-r]")], picked = () => ts.filter((t, i) => boxes[i].checked);
  const count = () => { const n = picked().length; $("#rgo").textContent = `สร้าง ${{ pdf: "PDF", xls: "ไฟล์ Excel", line: "ข้อความ" }[repFmt]} (${n} งาน)`; $("#rgo").disabled = !n; $("#rall").checked = n === ts.length; repClear(); };
  const opt = () => {
    $("#ropt").innerHTML = repFmt === "pdf" ? `<label class="ck"><span>ใส่ความเห็นในงานด้วย</span><input type="checkbox" id="rcm"></label>`
      : repFmt === "line" ? `<label class="ck"><span>ส่งทีละงาน พร้อมรูป</span><input type="checkbox" id="rone"></label><label class="ck"><span>ใส่รายละเอียดแต่ละงาน (ข้อความยาวขึ้น)</span><input type="checkbox" id="rfull"></label>` : `<p class="sub">ไฟล์ .xlsx เป็นตาราง ไม่มีรูป</p>`;
    view.querySelectorAll("#ropt input").forEach((c) => c.onchange = repClear);
    count();
  };
  $("#rall").onchange = (e) => { boxes.forEach((b) => b.checked = e.target.checked); count(); };
  boxes.forEach((b) => b.onchange = count);
  view.querySelectorAll("[data-fmt]").forEach((b) => b.onclick = () => { repFmt = b.dataset.fmt; view.querySelectorAll("[data-fmt]").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); opt(); });
  opt();
  $("#rgo").onclick = (e) => run(e.target, async () => {
    repClear();
    const sel = picked(), out = $("#rout");
    if (repFmt === "line") return $("#rone").checked ? lineSteps(out, sel, $("#rfull").checked) : lineOut(out, sel, label, $("#rfull").checked);
    if (repFmt === "xls") return fileOut(out, new File([makeXlsx(xlsRows(sel))], `GA360-${today()}.xlsx`, { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), "Excel", `<p><b>เสร็จแล้ว ${sel.length} งาน</b></p>`);
    out.innerHTML = `<p class="muted" role="status">กำลังสร้าง…</p>`;
    let r;
    try { r = await buildReport(sel, label, $("#rcm").checked, (i) => { out.firstChild.textContent = `กำลังสร้าง ${i}/${sel.length}`; }); }
    catch (er) { out.innerHTML = ""; throw er; }
    if (!out.isConnected) return;
    repUrls = r.pages.map((p) => URL.createObjectURL(p));
    fileOut(out, new File([r.pdf], `GA360-report-${today()}.pdf`, { type: "application/pdf" }), "PDF",
      `${r.missing ? `<p class="msg">มีรูป ${r.missing} รูปโหลดไม่ได้ ต่อเน็ตแล้วสร้างใหม่</p>` : ""}<p><b>เสร็จแล้ว ${r.pages.length} หน้า</b></p>`,
      `<div class="reppv">${repUrls.map((u, i) => `<img src="${u}" alt="หน้า ${i + 1}">`).join("")}</div>`);
  });
}
// ปุ่มส่ง/บันทึกไฟล์ (บางชนิดไฟล์ เช่น Excel มือถือ Android ไม่ให้แอปเว็บส่งตรง จึงเหลือปุ่มบันทึก)
function fileOut(out, file, kind, head, tail = "") {
  const url = URL.createObjectURL(file), can = !!navigator.canShare?.({ files: [file] });
  repUrls.push(url);
  out.innerHTML = `${head}${can ? `<button class="btn pri" id="rsh">ส่งไฟล์ (เลือก LINE)</button>` : `<p class="note">เครื่องนี้ส่งไฟล์ ${kind} จากแอปตรงๆ ไม่ได้ ให้กดบันทึกไฟล์ แล้วแนบในแชท LINE</p>`}
    <a class="btn${can ? "" : " pri"}" id="rdl" href="${url}" download="${file.name}">บันทึกไฟล์ ${kind}</a>${tail}`;
  if (can) $("#rsh").onclick = () => navigator.share({ files: [file] }).catch((er) => { if (er.name !== "AbortError") toast("ส่งไม่ได้ กดบันทึกไฟล์แล้วแนบใน LINE แทน"); });
  out.scrollIntoView({ behavior: "smooth" });
}

// ---------- ข้อความ LINE ----------
// แบ่งเป็นส่วนๆ ไม่ให้ยาวเกิน 1 ข้อความ โดยไม่ตัดกลางงาน
const LINE_MAX = 4500;
function lineBlock(t, i, full) {
  const info = [path(t.loc), ST[t.st] + (late(t) ? " เลยกำหนด" : ""), t.to ? who(t.to) : "รอมอบหมาย", t.due ? "กำหนด " + fDate(t.due) : ""].filter(Boolean).join(" · ");
  const more = [t.st === "stuck" && t.why ? `ติด: ${t.why}` : "", full && t.d ? t.d : ""].filter(Boolean).join("\n");
  return `${i + 1}. ${t.urg && t.open ? "[ด่วน] " : ""}${t.t}\n${info}${more ? "\n" + more : ""}`.slice(0, LINE_MAX - 200);
}
function lineParts(ts, label, full) {
  const blocks = ts.map((t, i) => lineBlock(t, i, full));
  const parts = [];
  let cur = `📋 ${label} ${ts.length} งาน (${fDay(new Date())})`;
  for (const b of blocks) {
    if (cur.length + b.length + 2 > LINE_MAX - 20) { parts.push(cur); cur = b; }
    else cur += "\n\n" + b;
  }
  parts.push(cur);
  return parts.length > 1 ? parts.map((p, i) => `(${i + 1}/${parts.length})\n${p}`) : parts;
}
function lineOut(out, ts, label, full) {
  const parts = lineParts(ts, label, full), n = parts.length;
  out.innerHTML = `<p><b>${n > 1 ? `ข้อความยาว แบ่งเป็น ${n} ส่วน ส่งทีละส่วนตามลำดับ` : "ข้อความพร้อมส่ง"}</b></p>` + parts.map((p, i) => `<div class="lpart"><p class="sub">${n > 1 ? `ส่วนที่ ${i + 1} · ` : ""}${p.length.toLocaleString("en-US")} ตัวอักษร</p><pre>${esc(p)}</pre>
    <div class="acts"><button class="btn pri" data-send="${i}">ส่ง (เลือก LINE)</button><button class="btn" data-copy="${i}">คัดลอก</button></div></div>`).join("");
  out.querySelectorAll("[data-copy]").forEach((x) => x.onclick = () => copyText(parts[+x.dataset.copy]));
  out.querySelectorAll("[data-send]").forEach((x) => x.onclick = () => sendText(x, parts[+x.dataset.send]));
  out.scrollIntoView({ behavior: "smooth" });
}

const copyText = (text) => navigator.clipboard.writeText(text).then(() => toast("คัดลอกแล้ว วางใน LINE ได้เลย"), () => toast("คัดลอกไม่ได้ กดค้างที่ข้อความแล้วคัดลอกเอง"));
function sendText(btn, text) {
  const url = "https://line.me/R/share?text=" + encodeURIComponent(text);
  const done = () => { btn.textContent = "ส่งแล้ว ✓ (ส่งอีกครั้ง)"; };
  if (navigator.share) return navigator.share({ text }).then(done, (er) => { if (er.name !== "AbortError") copyText(text); });
  // ลิงก์ยาวเกินไป LINE จะตัดข้อความ จึงให้คัดลอกแทน
  if (url.length > 4000) return copyText(text);
  window.open(url, "_blank", "noopener"); done();
}
// ส่งทีละงาน: ข้อความกับรูปแยกปุ่ม เพราะบางแอปรับรูปแล้วทิ้งข้อความ · โหลดรูปให้เสร็จก่อนกด (เมนูแชร์ต้องเปิดจากการแตะโดยตรง)
function lineSteps(out, ts, full) {
  const n = ts.length, sent = new Set();
  const show = async (i) => {
    const t = ts[i], text = `(${i + 1}/${n}) ${lineBlock(t, i, full).replace(/^\d+\. /, "")}`, ph = [...t.ph].sort((a, b) => (a.k === "a") - (b.k === "a"));
    out.innerHTML = `<div class="lpart" id="lstep"><div class="lnav"><button class="btn sm" id="lprev"${i ? "" : " disabled"}>‹ ก่อนหน้า</button><b>งาน ${i + 1}/${n}</b><button class="btn sm" id="lnext"${i < n - 1 ? "" : " disabled"}>ถัดไป ›</button></div>
      <pre>${esc(text)}</pre><div class="acts"><button class="btn pri" id="ltx">${sent.has("t" + i) ? "ส่งแล้ว ✓ (ส่งอีกครั้ง)" : "① ส่งข้อความ"}</button><button class="btn" id="lcp">คัดลอก</button></div>
      <div id="lph">${ph.length ? `<p class="muted" role="status">กำลังโหลดรูป…</p>` : `<p class="sub">งานนี้ไม่มีรูป</p>`}</div></div>`;
    const box = $("#lstep");
    $("#lprev").onclick = () => show(i - 1); $("#lnext").onclick = () => show(i + 1);
    $("#lcp").onclick = () => copyText(text);
    $("#ltx").onclick = (e) => { sent.add("t" + i); sendText(e.target, text); };
    if (!ph.length) return;
    const got = (await Promise.all(ph.map(async (p, j) => {
      try { const url = await photoUrl(t.id, p.id); return { url, k: p.k, file: new File([await (await fetch(url)).blob()], `GA360-${i + 1}-${j + 1}.jpg`, { type: "image/jpeg" }) }; }
      catch { return null; }
    }))).filter(Boolean);
    if (!box.isConnected) return;
    const files = got.map((g) => g.file), can = files.length > 0 && !!navigator.canShare?.({ files });
    const label = () => sent.has("p" + i) ? "ส่งรูปแล้ว ✓ (ส่งอีกครั้ง)" : `② ส่งรูป (${files.length})`;
    $("#lph").innerHTML = `${got.length < ph.length ? `<p class="msg">มีรูป ${ph.length - got.length} รูปโหลดไม่ได้ ต่อเน็ตแล้วลองใหม่</p>` : ""}
      <div class="phs">${got.map((g) => `<a class="ph" href="${g.url}" download="${g.file.name}" aria-label="บันทึกรูป${g.k === "a" ? "หลัง" : "ก่อน"}"><img src="${g.url}" alt=""></a>`).join("")}</div>
      ${can ? `<button class="btn pri" id="lsp">${label()}</button>` : got.length ? `<p class="note">เครื่องนี้ส่งรูปจากแอปตรงๆ ไม่ได้ แตะรูปเพื่อบันทึก แล้วแนบในแชท LINE</p>` : ""}`;
    if (!can) return;
    $("#lph").querySelectorAll("a.ph").forEach((a) => { a.removeAttribute("download"); a.onclick = (e) => { e.preventDefault(); zoom(a.getAttribute("href")); }; });
    $("#lsp").onclick = () => navigator.share({ files }).then(() => { sent.add("p" + i); if ($("#lsp")) $("#lsp").textContent = label(); }, (er) => { if (er.name !== "AbortError") toast("ส่งรูปไม่ได้ ลองอีกครั้ง"); });
  };
  show(0);
  out.scrollIntoView({ behavior: "smooth" });
}

// ---------- ไฟล์ Excel ----------
function xlsRows(ts) {
  const day = (ms) => ms ? fTime(ms) : "";
  return [["ลำดับ", "ชื่องาน", "รายละเอียด", "ประเภทงาน", "สถานที่", "แผนก", "ผู้รับผิดชอบ", "ผู้สั่งงาน", "สร้างเมื่อ", "กำหนดเสร็จ", "สถานะ", "ติดอะไรอยู่", "ด่วน", "เสร็จเมื่อ", "จำนวนรูป"],
    ...ts.map((t, i) => [i + 1, t.t, t.d, nm("types", t.type), path(t.loc), deptName(t.dept), t.to ? who(t.to) : "รอมอบหมาย", who(t.by), day(t.at), t.due ? fDate(t.due) : "", ST[t.st] + (late(t) ? " (เลยกำหนด)" : ""), t.why, t.urg ? "ด่วน" : "", day(t.doneAt), t.ph.length])];
}
// .xlsx คือไฟล์ zip ของ XML · เก็บแบบไม่บีบอัด จึงไม่ต้องใช้ไลบรารี
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
function zip(files) {
  const enc = new TextEncoder(), body = [], dir = [];
  let at = 0, dirLen = 0;
  const head = (sig, size, set) => { const v = new DataView(new ArrayBuffer(size)); v.setUint32(0, sig, true); set((o, x) => v.setUint16(o, x, true), (o, x) => v.setUint32(o, x, true)); return new Uint8Array(v.buffer); };
  for (const [name, text] of files) {
    const n = enc.encode(name), d = enc.encode(text);
    let c = -1; for (const x of d) c = CRC[(c ^ x) & 255] ^ (c >>> 8); c = ~c >>> 0;
    const local = head(0x04034b50, 30, (w, l) => { w(4, 20); w(6, 0x800); w(12, 33); l(14, c); l(18, d.length); l(22, d.length); w(26, n.length); });
    const cen = head(0x02014b50, 46, (w, l) => { w(4, 20); w(6, 20); w(8, 0x800); w(14, 33); l(16, c); l(20, d.length); l(24, d.length); w(28, n.length); l(42, at); });
    body.push(local, n, d); dir.push(cen, n);
    at += 30 + n.length + d.length; dirLen += 46 + n.length;
  }
  const end = head(0x06054b50, 22, (w, l) => { w(8, files.length); w(10, files.length); l(12, dirLen); l(16, at); });
  return new Blob([...body, ...dir, end]);
}
function makeXlsx(rows) {
  const x = (v) => String(v ?? "").replace(/[\u0000-\u0008\u000B-\u001F\uFFFE\uFFFF]/g, "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const cell = (v, head) => typeof v === "number" ? `<c s="1"><v>${v}</v></c>` : `<c t="inlineStr" s="${head ? 2 : 1}"><is><t xml:space="preserve">${x(v)}</t></is></c>`;
  const W = [7, 32, 40, 16, 28, 16, 18, 18, 18, 14, 18, 24, 8, 18, 10];
  const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', NS = "http://schemas.openxmlformats.org", DOC = `${NS}/officeDocument/2006/relationships`, CT = "application/vnd.openxmlformats-officedocument.spreadsheetml";
  return zip([
    ["[Content_Types].xml", `${XML}<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${CT}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${CT}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${CT}.styles+xml"/></Types>`],
    ["_rels/.rels", `${XML}<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${DOC}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${XML}<workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${DOC}"><sheets><sheet name="GA360" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${XML}<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${DOC}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${DOC}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", `${XML}<styleSheet xmlns="${NS}/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf fontId="1" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs></styleSheet>`],
    ["xl/worksheets/sheet1.xml", `${XML}<worksheet xmlns="${NS}/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${W.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${rows.map((r, i) => `<row>${r.map((v) => cell(v, !i)).join("")}</row>`).join("")}</sheetData></worksheet>`],
  ]);
}

// ---------- แชร์แอป ----------
// ลิงก์ตายตัว จึงเก็บ QR เป็นเส้นสำเร็จรูป ไม่ต้องโหลดตัวสร้าง QR · ถ้าเปลี่ยนลิงก์ต้องสร้าง APP_QR ใหม่
const APP_URL = "https://bg-ga360.github.io/?openExternalBrowser=1"; // พารามิเตอร์นี้ให้ LINE เปิดด้วยเบราว์เซอร์ของเครื่อง จะได้ติดตั้งแอปได้
const APP_QR = "M0 0h7v1h-7zM8 0h3v1h-3zM12 0h1v1h-1zM15 0h3v1h-3zM22 0h3v1h-3zM26 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM10 1h1v1h-1zM12 1h1v1h-1zM16 1h2v1h-2zM19 1h3v1h-3zM26 1h1v1h-1zM32 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM13 2h1v1h-1zM21 2h1v1h-1zM23 2h1v1h-1zM26 2h1v1h-1zM28 2h3v1h-3zM32 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM8 3h5v1h-5zM14 3h1v1h-1zM17 3h4v1h-4zM23 3h2v1h-2zM26 3h1v1h-1zM28 3h3v1h-3zM32 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM8 4h1v1h-1zM13 4h2v1h-2zM18 4h3v1h-3zM23 4h1v1h-1zM26 4h1v1h-1zM28 4h3v1h-3zM32 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1zM10 5h2v1h-2zM13 5h2v1h-2zM16 5h1v1h-1zM19 5h1v1h-1zM21 5h1v1h-1zM26 5h1v1h-1zM32 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM22 6h1v1h-1zM24 6h1v1h-1zM26 6h7v1h-7zM8 7h3v1h-3zM15 7h4v1h-4zM21 7h1v1h-1zM24 7h1v1h-1zM0 8h1v1h-1zM4 8h1v1h-1zM6 8h7v1h-7zM17 8h1v1h-1zM19 8h3v1h-3zM24 8h6v1h-6zM32 8h1v1h-1zM2 9h2v1h-2zM8 9h1v1h-1zM11 9h1v1h-1zM13 9h4v1h-4zM18 9h1v1h-1zM22 9h2v1h-2zM25 9h1v1h-1zM29 9h2v1h-2zM2 10h5v1h-5zM9 10h1v1h-1zM15 10h1v1h-1zM17 10h1v1h-1zM21 10h1v1h-1zM23 10h2v1h-2zM29 10h1v1h-1zM31 10h1v1h-1zM4 11h1v1h-1zM7 11h1v1h-1zM14 11h1v1h-1zM17 11h2v1h-2zM20 11h2v1h-2zM24 11h2v1h-2zM31 11h1v1h-1zM2 12h1v1h-1zM4 12h4v1h-4zM9 12h2v1h-2zM12 12h4v1h-4zM18 12h5v1h-5zM26 12h1v1h-1zM28 12h2v1h-2zM32 12h1v1h-1zM3 13h1v1h-1zM9 13h1v1h-1zM11 13h1v1h-1zM13 13h1v1h-1zM16 13h1v1h-1zM19 13h1v1h-1zM22 13h2v1h-2zM25 13h1v1h-1zM27 13h1v1h-1zM2 14h3v1h-3zM6 14h2v1h-2zM11 14h1v1h-1zM13 14h1v1h-1zM16 14h1v1h-1zM19 14h1v1h-1zM23 14h5v1h-5zM29 14h1v1h-1zM31 14h1v1h-1zM1 15h1v1h-1zM3 15h1v1h-1zM7 15h2v1h-2zM10 15h2v1h-2zM17 15h1v1h-1zM19 15h4v1h-4zM24 15h3v1h-3zM0 16h1v1h-1zM3 16h5v1h-5zM9 16h1v1h-1zM11 16h1v1h-1zM13 16h1v1h-1zM15 16h4v1h-4zM21 16h1v1h-1zM23 16h2v1h-2zM26 16h1v1h-1zM28 16h2v1h-2zM31 16h1v1h-1zM7 17h1v1h-1zM9 17h1v1h-1zM15 17h1v1h-1zM17 17h2v1h-2zM22 17h2v1h-2zM25 17h1v1h-1zM29 17h4v1h-4zM0 18h2v1h-2zM5 18h2v1h-2zM9 18h2v1h-2zM12 18h1v1h-1zM14 18h2v1h-2zM18 18h1v1h-1zM20 18h1v1h-1zM22 18h6v1h-6zM29 18h1v1h-1zM31 18h1v1h-1zM2 19h1v1h-1zM4 19h2v1h-2zM7 19h2v1h-2zM11 19h4v1h-4zM21 19h4v1h-4zM27 19h1v1h-1zM32 19h1v1h-1zM2 20h1v1h-1zM6 20h1v1h-1zM10 20h1v1h-1zM13 20h1v1h-1zM15 20h2v1h-2zM20 20h2v1h-2zM23 20h2v1h-2zM26 20h1v1h-1zM28 20h2v1h-2zM0 21h3v1h-3zM4 21h2v1h-2zM7 21h1v1h-1zM9 21h1v1h-1zM12 21h1v1h-1zM17 21h4v1h-4zM22 21h2v1h-2zM25 21h3v1h-3zM29 21h3v1h-3zM6 22h2v1h-2zM11 22h1v1h-1zM14 22h2v1h-2zM18 22h1v1h-1zM21 22h3v1h-3zM27 22h1v1h-1zM29 22h1v1h-1zM31 22h1v1h-1zM4 23h2v1h-2zM7 23h3v1h-3zM11 23h2v1h-2zM14 23h4v1h-4zM21 23h2v1h-2zM26 23h3v1h-3zM31 23h1v1h-1zM0 24h9v1h-9zM14 24h1v1h-1zM17 24h1v1h-1zM19 24h3v1h-3zM24 24h5v1h-5zM31 24h2v1h-2zM8 25h2v1h-2zM11 25h1v1h-1zM14 25h2v1h-2zM18 25h1v1h-1zM21 25h1v1h-1zM24 25h1v1h-1zM28 25h1v1h-1zM30 25h2v1h-2zM0 26h7v1h-7zM8 26h1v1h-1zM12 26h1v1h-1zM15 26h1v1h-1zM17 26h1v1h-1zM20 26h2v1h-2zM24 26h1v1h-1zM26 26h1v1h-1zM28 26h2v1h-2zM31 26h1v1h-1zM0 27h1v1h-1zM6 27h1v1h-1zM9 27h2v1h-2zM17 27h5v1h-5zM23 27h2v1h-2zM28 27h1v1h-1zM31 27h1v1h-1zM0 28h1v1h-1zM2 28h3v1h-3zM6 28h1v1h-1zM8 28h1v1h-1zM13 28h1v1h-1zM15 28h1v1h-1zM18 28h4v1h-4zM24 28h6v1h-6zM32 28h1v1h-1zM0 29h1v1h-1zM2 29h3v1h-3zM6 29h1v1h-1zM10 29h5v1h-5zM16 29h2v1h-2zM19 29h5v1h-5zM26 29h5v1h-5zM0 30h1v1h-1zM2 30h3v1h-3zM6 30h1v1h-1zM11 30h2v1h-2zM14 30h1v1h-1zM16 30h2v1h-2zM20 30h1v1h-1zM26 30h3v1h-3zM0 31h1v1h-1zM6 31h1v1h-1zM9 31h1v1h-1zM14 31h1v1h-1zM17 31h2v1h-2zM21 31h2v1h-2zM24 31h1v1h-1zM0 32h7v1h-7zM8 32h2v1h-2zM12 32h4v1h-4zM17 32h1v1h-1zM19 32h7v1h-7zM29 32h1v1h-1zM32 32h1v1h-1z";
function renderShare() {
  view.innerHTML = `<section class="card auth share"><h2>แชร์แอปให้เพื่อน</h2>
    <svg class="qr" viewBox="-4 -4 41 41" role="img" aria-label="QR Code ลิงก์แอป GA360" shape-rendering="crispEdges"><path fill="#fff" d="M-4-4h41v41h-41z"/><path d="${APP_QR}"/></svg>
    <p>สแกนด้วยกล้องมือถือ</p><p class="sub">${APP_URL}</p>
    <button class="btn pri" id="scp">คัดลอกลิงก์</button><button class="btn" id="sln">ส่งไป LINE</button>
    <p class="note">เพื่อนสมัครด้วย Gmail ได้ แล้วรอผู้ดูแลอนุมัติ</p><a href="#/settings">กลับ</a></section>`;
  $("#scp").onclick = () => navigator.clipboard.writeText(APP_URL).then(() => toast("คัดลอกลิงก์แล้ว"), () => toast("คัดลอกไม่ได้ในเบราว์เซอร์นี้"));
  $("#sln").onclick = () => window.open("https://line.me/R/share?text=" + encodeURIComponent(`GA360 ติดตามงาน\n${APP_URL}`), "_blank", "noopener");
}

function renderHelp() {
  view.innerHTML = `<section class="card"><h2>คู่มือ</h2>${HELP.map(([t, h]) => `<h3>${t}</h3>${h}`).join("")}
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
  $("#nav").hidden = !on; $("#me").hidden = !on; $("#bell").hidden = !on; if (!on) return;
  drawBell();
  $("#me").textContent = S.me.name;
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
  if (h === "#/share") return renderShare();
  if (h === "#/report") return renderReport();
  if (h.startsWith("#/t/")) return openTask(h.slice(4));
  if (h.startsWith("#/edit/")) return renderForm(h.slice(7));
  if (h === "#/new" && S.me.role !== "exec") return renderForm();
  if (h === "#/trash" && isAdmin()) return renderTrash();
  return ({ "#/mine": renderMine, "#/meet": renderMeet, "#/settings": renderSettings, "#/noti": renderNoti }[h] || renderList)();
}
// ข้อมูลเปลี่ยน: วาดใหม่เฉพาะหน้าที่ไม่ได้กำลังพิมพ์
let softT, drawn = "";
function soft() {
  clearTimeout(softT);
  softT = setTimeout(() => {
    const h = location.hash || "#/"; nav(h);
    const typing = h === "#/report" || h === "#/new" || h.startsWith("#/edit/") || h === "#/help" || (h === "#/settings" && (setOpen || document.querySelector("dialog")));
    if (view.querySelector(".center") && !view.querySelector(".tools,.stats,form")) return route();
    if (typing) return;
    if (document.activeElement?.id === "q") return drawList();
    if (h === "#/" && document.activeElement?.closest?.(".panel")) return drawList();
    const y = scrollY; route(); scrollTo(0, y);
  }, 60);
}

const latest = async () => (await (await fetch("version.json?t=" + Date.now(), { cache: "no-store" })).json()).v;
const update = async () => { await fetch("./", { cache: "reload" }).catch(() => {}); location.reload(); };
async function checkUpdate() {
  try {
    if ((await latest()) === APP_VERSION || $(".updbar")) return;
    const b = document.createElement("button");
    b.className = "updbar"; b.textContent = "มีเวอร์ชันใหม่ แตะเพื่ออัปเดต";
    b.onclick = update;
    document.body.prepend(b);
  } catch {}
}
async function checkNow(b) {
  b.disabled = true;
  try {
    const v = await latest();
    if (v === APP_VERSION) toast(`ใช้เวอร์ชันล่าสุดแล้ว (v${v})`);
    else { b.textContent = `อัปเดตเป็น v${v}`; b.onclick = update; }
  } catch { toast("ตรวจไม่ได้ ลองใหม่เมื่อมีอินเทอร์เน็ต"); }
  b.disabled = false;
}

$("#ver").textContent = "v" + APP_VERSION;
const showDate = () => { $("#date").textContent = fDay(new Date()); };
showDate();
addEventListener("hashchange", showDate);
addEventListener("hashchange", route);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { showDate(); check(false); checkUpdate(); purgeTrash(); } });
onAuthStateChanged(auth, (u) => { ready = true; user = u; if (!u) { mailNote = ""; stopData(); } if (!signingUp) route(); if (u) check(false); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
route(); checkUpdate();
