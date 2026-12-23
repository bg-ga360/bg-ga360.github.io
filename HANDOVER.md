# GA360 — เอกสารส่งต่อ (ณ v1.14)

เว็บแอป (PWA) ติดตามงานของฝ่าย General Affairs · https://bg-ga360.github.io · Firebase project `bg-ga360` (Spark, Firestore ที่ asia-southeast3)

## ไฟล์
- `app.js` แอปทั้งหมด · `styles.css` · `index.html` · `sw.js` · `version.json`
- `firestore.rules` กฎสิทธิ์ (เจ้าของ Publish ฉบับ v1.7 แล้ว)
- `tests/` ทดสอบด้วย Playwright กับ Firebase จำลองที่บังคับใช้ `firestore.rules` จริง (`rules.js` คือตัวตีความ rules, `fs.js` คือ Firestore จำลอง) · ต้องมี python playwright + chromium + pillow

- สิทธิ์ดู (v1.7): งานที่ไม่จำกัด (`lim:false`) สมาชิกทุกบทบาทเห็นหมด รวม Staff ข้ามแผนก (เจ้าของเลือก "ตอนนี้") · สิทธิ์แก้เหมือนเดิม · แก้ rules เมื่อไรต้อง Publish ก่อน push แอป

## ข้อมูล (Firestore) เวลาเป็น ms
- `users/{uid}` = `{name,email,role,dept,at}` · role: admin / head / exec / staff / pending / off · dept เป็น id ของแผนกหรือของส่วน
- `meta/people` = `{m:{uid:{n,r,d}}}` รายชื่อย่อที่ทุกคนอ่านครั้งเดียว ต้องเขียนคู่กับ `users` เสมอ
- `meta/config` = `{locs[],secs[],depts[],types[],meets[],domains[],lim{}}` (`types` = ประเภทงาน ถ้ายังไม่มีในฐานข้อมูลใช้ `TYPES` ในแอป) · รายการ = `{id,name,hide?}` แผนกมี `sec` · `lim[id]` = uid ที่เห็นงานของสถานที่/แผนกนั้น
- `invites/{email}` อีเมลส่วนตัวที่ผู้ดูแลอนุญาตให้สมัคร
- `tasks/{id}` = `t` ชื่อ `d` รายละเอียด `type loc dept urg due` (`type` ว่างหรือไม่มี = ไม่ระบุ) · `cr` คนสร้าง `by` ผู้สั่ง `to` ผู้รับผิดชอบ ("" = รอมอบหมาย) · `st` new/doing/stuck/done `why` · `open doneAt doneMon` · `meets[]` · `lim see[]` · `ph[{id,k:b|a}]` `th` รูปจิ๋ว · `cm lc` ความเห็น · `at up upBy`
- `tasks/{id}/c` ความเห็น (`k:"c"`) และประวัติ (`k:"s"`) · `tasks/{id}/p` รูปเป็น Bytes (ด้านยาว 1280 px สูงสุด 4 รูป)

## กลไกสำคัญ
- งานค้างฟังแบบ realtime (`open==true`) งานเสร็จโหลดเป็นรายเดือนด้วย `doneMon` เพื่อประหยัดโควต้าอ่าน และไม่ต้องสร้าง composite index
- query แยกตามบทบาทใน `taskQueries()` ต้องสอดคล้องกับ `canRead` ใน rules
- แผนกของงาน = แผนกของผู้รับผิดชอบ · ถ้า `loc` หรือ `dept` อยู่ใน `lim` งานต้องมี `lim:true` และ `see` เท่ากับ `lim[id]` เป๊ะ (rules ตรวจ) เปลี่ยน lim ต้องบันทึก config ก่อน แล้วเรียก `syncTasks()`
- `lim` เป็น map: ห้ามบันทึก `lim:{}` ทับ ลบรายตัวด้วย `deleteField()`
- token ที่ออกก่อนยืนยันอีเมลใช้อ่านข้อมูลไม่ได้ `startMe()` ขอใหม่ให้
- สถานที่พี่น้องเรียงด้วย `localeCompare(..., "en", {numeric:true})` ตอนโหลด config
- ช่องเลือก (v1.8): เขียน `<select>` ตามปกติ `dropdowns()` ครอบด้วยปุ่ม+รายการใต้ช่องให้เองผ่าน MutationObserver ค่าและ `change` ยังอยู่ที่ `<select>` · เปลี่ยนค่าด้วยโค้ดต้องเรียก `syncDrop()`
- แถบล่างของ Android และไอคอนใช้สีจาก manifest ตอนติดตั้ง เปลี่ยนสีแล้วต้องติดตั้งใหม่ · v1.11 ปรับ manifest และไอคอน (RGBA ไม่มี `?v=`) ให้เหมือน ToyDex เพราะ Android บางเครื่องกด Install แล้วไอคอนไม่ขึ้น ยังไม่ยืนยันสาเหตุ

## สถานที่แบบลำดับชั้น (v1.6)
- 5 ระดับ: Area · สาขา · อาคาร · จุดย่อย · ห้อง · `locs[]` มี `pa` (id ตัวแม่, "" = บนสุด) และ `lv` 1–5 · ข้อมูลเก่าไม่มีถือเป็น `pa:"" lv:1` (`treeSort` เติมให้ตอนโหลด)
- ลูกต้อง `lv` มากกว่าแม่ (ข้ามระดับได้) · ชื่อซ้ำได้ถ้าคนละแม่ · ลบได้เมื่อไม่มีงานและไม่มีลูก · ซ่อนแม่ = ซ่อนลูก (`live("locs")`)
- `task.loc` = id ที่ลึกสุดที่เลือก แสดงด้วย `path()` หน้ารายการจัดกลุ่มตาม Area
- ตัวกรอง (v1.9) `S.f.type/dept/to` เป็น array ไม่จำข้ามการเปิดแอป · `S.f.loc` = รายการ id ตัวบนสุดที่ติ๊ก (ลูกนับตาม) เก็บใน localStorage `ga360.loc`
- จำกัดคนเห็น: เขียน `lim` ชุดเดียวกันลงลูกหลานทุกตัวใน setDoc เดียว แล้ว `syncTasks` · ย้ายออกจากแม่ที่จำกัด ยังจำกัดจนกว่าผู้ดูแลปลด · ปลดที่แม่ = ปลดลูกทั้งหมด (rules ไม่ต้องแก้)

## งานค้างอื่น
- ลองกับผู้ใช้จริงทุกบทบาท (ทดสอบกับฐานข้อมูลจริงแล้วเฉพาะผู้ดูแล) · อีเมลยืนยันเข้า Junk
- รอบ 2: Web Push ผ่าน FCM + Apps Script และเตือนงานใกล้/เลยกำหนดทุกเช้า · ย้ายรูปของงานที่ปิดเกิน 6 เดือนไป Google Drive ผ่าน Apps Script (ไม่แชร์สาธารณะ)
- รอบ 3: เมนูแจ้งซ่อม
- แผนฟรีไม่มี backup อัตโนมัติ ใช้ Export CSV
