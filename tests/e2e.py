from playwright.sync_api import sync_playwright
import subprocess,time,json,os,tempfile
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
OUT=os.environ.get("OUT") or tempfile.mkdtemp(prefix="ga360-"); os.chdir(OUT); print("ภาพหน้าจออยู่ที่",OUT)
from PIL import Image
im=Image.effect_noise((3000,2250),60).convert("RGB"); im.save("pic.jpg",quality=90)
import pillow_heif; pillow_heif.register_heif_opener(); Image.new("RGB",(1600,1200),(200,30,30)).save("pic.heic"); open("bad.jpg","wb").write(b"not a picture")
srv=subprocess.Popen(["python3","-m","http.server","8123","-d",ROOT],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL); time.sleep(1)
def ck(n,c): print(("PASS " if c else "FAIL ")+n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={"width":390,"height":844},service_workers="block",accept_downloads=True); g=c.new_page()
    errs=[]; g.on("pageerror",lambda e:errs.append(str(e))); g.on("dialog",lambda d:d.accept()); J="text/javascript"
    g.set_default_timeout(6000)
    g.route("**/firebase-app.js",lambda r:r.fulfill(content_type=J,body="export const initializeApp=()=>({})"))
    g.route("**/firebase-auth.js",lambda r:r.fulfill(content_type=J,path=HERE+"/auth.js"))
    g.route("**/firebase-firestore.js",lambda r:r.fulfill(content_type=J,path=HERE+"/fs.js"))
    g.route("**/__rules.js",lambda r:r.fulfill(content_type=J,path=HERE+"/rules.js"))
    U="http://localhost:8123/"
    def go(h): g.evaluate("h=>{location.hash=h}",h); g.wait_for_timeout(200)
    def login(e):
        g.goto(U+"#/"); g.evaluate("localStorage.removeItem('__c')"); g.reload(); g.fill("#em",e+"@co.th"); g.fill("#pw","password1"); g.click("button.pri"); g.wait_for_selector("#nav:not([hidden]),#out"); g.wait_for_timeout(250)
    def signup(e,n,dom="co.th"):
        g.goto(U+"#/"); g.evaluate("localStorage.removeItem('__c')"); g.reload(); g.wait_for_selector("text=ลืมรหัสผ่าน"); go("#/signup")
        for k,v in (("#nm",n),("#em",f"{e}@{dom}"),("#pw","password1"),("#pw2","password1")): g.fill(k,v)
        g.click("button.pri"); g.wait_for_selector("#out"); g.wait_for_timeout(250)
    g.goto(U+"#/"); g.wait_for_selector("text=ลืมรหัสผ่าน"); g.click("text=คู่มือ"); g.wait_for_timeout(200); ck("คู่มือจากหน้าเข้าสู่ระบบ","สมัครใช้งาน" in g.inner_text("#view h3 >> nth=0"))
    g.goto(U)
    g.evaluate("""()=>{localStorage.setItem('__users',JSON.stringify({'boss@co.th':{uid:'u_boss',n:'บอส'}}));localStorage.setItem('__db',JSON.stringify({'users/u_boss':{name:'บอส',email:'boss@co.th',role:'admin',dept:'',at:1}}))}""")
    login("boss"); go("#/settings")
    g.click("[data-k=bulk] summary"); 
    for l,t in (("locs","HO\nโรงงาน\nบ้านลับ"),("depts","ส่วนเทคนิค\n- ไฟฟ้า\n- PM\nส่วนธุรการ\n- รถ"),("meets","GA รายสัปดาห์")):
        if not g.is_visible("#bx"): g.click("[data-k=bulk] summary")
        g.select_option("#bl",l); g.fill("#bx",t); g.click("#bk button.btn"); g.wait_for_timeout(300)
    g.click("[data-k=mail] summary"); g.fill("#dx","@co.th"); g.click("#dm button"); g.wait_for_timeout(200)
    cfg=g.evaluate("__fs.load()['meta/config']"); ck("ตั้งค่าหลายรายการ",len(cfg["depts"])==3 and len(cfg["locs"])==3 and cfg["domains"]==["co.th"])
    P=[("ha","หัวหน้า เอ","head","ไฟฟ้า"),("hb","หัวหน้า บี","head","PM"),("ex","ผู้บริหาร","exec",""),("s1","ช่าง หนึ่ง","staff","ไฟฟ้า"),("s2","ช่าง สอง","staff","ไฟฟ้า"),("s3","ช่าง สาม","staff","PM")]
    for e,n,_,_ in P: signup(e,n)
    ck("รออนุมัติ","รอผู้ดูแลอนุมัติ" in g.inner_text("#view"))
    signup("bad","คนนอก","gmail.com"); ck("โดเมนนอกสมัครไม่ได้","ยังสมัครไม่ได้" in g.inner_text("#view"))
    login("boss"); go("#/settings"); ck("ป้ายจำนวนรออนุมัติ",g.inner_text("#np0")=="6")
    dep={d["name"]:d["id"] for d in cfg["depts"]}; loc={d["name"]:d["id"] for d in cfg["locs"]}
    for e,n,r,d in P:
        g.click(f"[data-u=u_{e}]"); g.select_option("#ur",r); 
        if d: g.select_option("#ud",dep[d])
        g.click("dialog .pri"); g.wait_for_selector("dialog",state="detached"); g.wait_for_timeout(150)
    ck("อนุมัติครบ",len(g.evaluate("__fs.load()['meta/people'].m"))==7)
    # limited location: only ha + ex
    g.click("[data-k=locs] summary"); g.click(f"[data-ed='locs|{loc['บ้านลับ']}']"); g.check("dialog [name=lim]"); g.check("dialog [value=u_ha]"); g.check("dialog [value=u_ex]"); g.screenshot(path="s1.png"); g.click("dialog .pri"); g.wait_for_selector("dialog",state="detached")
    # staff creates and sends to head
    login("s1"); go("#/new"); g.fill("#t","ท่อรั่ว <script>"); g.select_option("#loc",loc["HO"]); g.select_option("#to","")
    ck("staff ไม่เห็นสถานที่ลับ","บ้านลับ" not in g.inner_text("#loc"))
    with g.expect_file_chooser() as fc: g.click("#na")
    fc.value.set_files("pic.jpg"); g.wait_for_selector("#np img"); g.screenshot(path="s2.png",full_page=True)
    g.click("form .pri"); g.wait_for_selector("article"); g.wait_for_selector(".ph img"); T=g.evaluate("location.hash").split("/")[-1]
    ph=[v for k,v in g.evaluate("__fs.load()").items() if f"tasks/{T}/p/" in k][0]; print("photo KB",ph["b"]["_n"]//1024)
    ck("staff แก้งานรอมอบหมายของตัวเอง",g.is_visible("a[href^='#/edit']"))
    login("s3"); go("#/t/"+T); g.wait_for_selector("article"); ck("staff ต่างแผนกดูได้ แก้ไม่ได้",not g.is_visible("[data-s=done]") and not g.is_visible("#cx") and not g.is_visible("a[href^='#/edit']"))
    login("s2"); ck("staff แผนกเดียวกันเห็นในรายการ","ท่อรั่ว" in g.inner_text("#view")); go("#/t/"+T); g.wait_for_selector("article"); ck("แต่แก้ไม่ได้",not g.is_visible("[data-s=done]") and not g.is_visible("#cx"))
    login("ha"); go("#/edit/"+T); g.wait_for_selector("form"); g.select_option("#to","u_s3"); g.fill("#due","2026-01-05"); g.check("[name=meets]"); g.check("[name=urg]"); g.click("form .pri"); g.wait_for_selector("article")
    t=g.evaluate(f"__fs.load()['tasks/{T}']"); ck("หัวหน้ามอบข้ามแผนก",t["by"]=="u_ha" and t["dept"]==dep["PM"] and set(t["see"])=={"u_s1","u_ha","u_s3"})
    login("s1"); go("#/t/"+T); g.wait_for_selector("article"); ck("คนสร้างดูได้อย่างเดียว",not g.is_visible("[data-s=done]") and not g.is_visible("a[href^='#/edit']"))
    login("s3"); go("#/t/"+T); g.wait_for_selector("article"); g.click("[data-s=stuck]"); g.fill("#wy","รออะไหล่ 3 วัน"); g.click("#wf button"); g.wait_for_timeout(300)
    ck("ผู้รับผิดชอบเปลี่ยนสถานะ",g.evaluate(f"__fs.load()['tasks/{T}'].st")=="stuck"); ck("แต่แก้รายละเอียดไม่ได้",not g.is_visible("a[href^='#/edit']"))
    with g.expect_file_chooser() as fc: g.click("[data-add=a]")
    fc.value.set_files("pic.jpg"); g.wait_for_timeout(1500); ck("รูปหลัง",len(g.evaluate(f"__fs.load()['tasks/{T}'].ph"))==2)
    login("ex"); go("#/t/"+T); g.wait_for_selector("article"); g.fill("#cx","เร่งด้วยครับ"); g.click("#cf button"); g.wait_for_timeout(300); ck("ผู้บริหารให้ความเห็น","เร่งด้วยครับ" in g.inner_text(".tl")); ck("ผู้บริหารแก้ไม่ได้",not g.is_visible("[data-s=done]") and not g.is_visible(".addb")); g.screenshot(path="s3.png",full_page=True)
    ck("ลิงก์ LINE",g.evaluate("(()=>{let u;const o=window.open;window.open=x=>{u=x};document.querySelector('#ln').click();window.open=o;return decodeURIComponent(u)})()").count("openExternalBrowser=1#/t/"+T)==1)
    login("hb"); go("#/t/"+T); g.wait_for_selector("article"); ck("หัวหน้าอื่นดูได้ แก้ไม่ได้",not g.is_visible("[data-s=done]")); go("#/new"); ck("หัวหน้านอกรายชื่อไม่เห็นสถานที่ลับ","บ้านลับ" not in g.inner_text("#loc"))
    # limited task, on behalf of exec
    login("ha"); go("#/new"); g.fill("#t","ล้างแอร์ในบ้าน"); g.select_option("#loc",loc["บ้านลับ"]); g.select_option("#to","u_s1"); g.click("form .pri"); g.wait_for_timeout(200); ck("เตือนผู้รับนอกรายชื่อ","ไม่ได้อยู่ในรายชื่อ" in g.inner_text(".msg"))
    g.select_option("#to","u_ha"); g.select_option("#by","u_ex"); g.click("form .pri"); g.wait_for_selector("article"); T2=g.evaluate("location.hash").split("/")[-1]; ck("งานลับไม่มีปุ่ม LINE",not g.is_visible("#ln"))
    go("#/new"); g.fill("#t","แทนผู้บริหาร มอบ PM"); g.select_option("#loc",loc["โรงงาน"]); g.select_option("#to","u_s3"); g.select_option("#by","u_ex"); g.click("form .pri"); g.wait_for_selector("article"); ck("หัวหน้าสร้างแทนผู้บริหาร",True)
    for e,want in (("ex",1),("boss",1),("hb",0),("s1",0),("s3",0)):
        login(e); ck(f"งานลับ {e}",("ล้างแอร์" in g.inner_text("#view"))==bool(want))
    # raw attacks
    A="async([a,T,T2,dep,loc])=>{const f=__fs,D=p=>f.doc({},...p.split('/'));const t=f.load()['tasks/'+T];const X={role:()=>f.updateDoc(D('users/u_s2'),{role:'admin'}),status:()=>f.updateDoc(D('tasks/'+T),{st:'done',open:false}),read2:()=>f.getDoc(D('tasks/'+T2)),cfg:()=>f.setDoc(D('meta/config'),{lim:{}}),del:()=>f.deleteDoc(D('tasks/'+T)),fakecr:()=>f.setDoc(D('tasks/zz'),{...t,cr:'u_ha'}),hide:()=>f.setDoc(D('tasks/zz'),{...t,cr:'u_s2',by:'u_s2',to:'u_s2',dept:dep,loc,lim:false,see:['u_s2']}),spoof:()=>f.setDoc(D('tasks/'+T+'/c/q'),{k:'c',by:'u_ha',at:1,x:'x'}),users:()=>f.getDocs(f.collection({},'users')),log:()=>f.setDoc(D('tasks/'+T+'/c/q'),{k:'s',by:'u_s2',at:1,x:'x'})};try{await X[a]();return false}catch(e){return e.code==='permission-denied'}}"
    login("s2")
    for a in ("role","status","read2","cfg","del","fakecr","hide","spoof","users","log"): ck("staff โจมตี "+a,g.evaluate(A,[a,T,T2,dep["ไฟฟ้า"],loc["บ้านลับ"]]))
    login("hb")
    for a in ("role","status","read2","cfg","del","users"): ck("หัวหน้า โจมตี "+a,g.evaluate(A,[a,T,T2,dep["PM"],loc["บ้านลับ"]]))
    # removing the limit syncs tasks
    # ---------- v1.18 แจ้งเตือน ----------
    nn=lambda: g.inner_text("#nn")
    login("s3"); ck("มอบหมายงานขึ้นตัวเลข",int(nn() or 0)>=1); g.click("#bell"); g.wait_for_selector("h2:has-text('แจ้งเตือน')"); ck("รายการบอกว่าใครมอบหมาย","มอบหมายงานให้คุณ" in g.inner_text("#view"))
    n0=int(nn()); g.screenshot(path="s20.png")
    g.click("#view .row >> text=แทนผู้บริหาร"); g.wait_for_selector("article"); g.wait_for_timeout(200); ck("เปิดงานแล้วตัวเลขลด",int(nn() or 0)==n0-1); T9=g.evaluate("location.hash").split("/")[-1]
    login("ex"); ck("ไม่ใช่งานของตัวเองไม่เตือน",nn()=="")
    go("#/t/"+T9); g.wait_for_selector("#cx")
    for i in range(12): g.fill("#cx",f"ความเห็นที่ {i}"); g.click("#cf button"); g.wait_for_timeout(120)
    login("s3"); ck("ความเห็นใหม่ขึ้นตัวเลข",int(nn())==n0); g.set_viewport_size({"width":390,"height":520}); g.click("#bell"); g.wait_for_selector("[data-j]"); g.click(f"[data-j='{T9}']"); g.wait_for_selector(".tl li.new"); g.wait_for_timeout(300)
    ck("เลื่อนไปที่ความเห็น",g.evaluate("(()=>{const r=document.querySelector('.tl .c').getBoundingClientRect();return scrollY>0&&r.top>0&&r.bottom<innerHeight})()") and "ความเห็นที่ 11" in g.inner_text(".tl .c >> nth=0")); g.screenshot(path="s21.png")
    ck("อ่านแล้วตัวเลขลด",int(nn() or 0)==n0-1); g.set_viewport_size({"width":390,"height":844})
    login("boss"); go("#/settings"); g.click("[data-k=locs] summary"); g.click(f"[data-ed='locs|{loc['บ้านลับ']}']"); g.uncheck("dialog [name=lim]"); g.click("dialog .pri"); g.wait_for_selector("dialog",state="detached"); ck("ยกเลิกจำกัดแล้วงานเดิมเปลี่ยนตาม",g.evaluate(f"__fs.load()['tasks/{T2}'].lim")==False)
    g.wait_for_timeout(300)
    for n in ("อาคาร 10","อาคาร 2","คลังสินค้า"):
        g.click("[data-ed='locs|']"); g.fill("#xn",n); g.click("dialog .pri"); g.wait_for_selector("dialog",state="detached"); g.wait_for_timeout(200)
    L=lambda: g.eval_on_selector_all("[data-k=locs] .it b","e=>e.map(x=>x.textContent)")
    print(L()); ck("เรียงตามตัวอักษร",L()==["HO","คลังสินค้า","บ้านลับ","โรงงาน","อาคาร 2","อาคาร 10"])
    g.screenshot(path="s8.png")
    g.click("[data-k=locs] .it:has-text('คลังสินค้า') [data-rm]"); g.wait_for_timeout(400); ck("ลบสถานที่ว่าง","คลังสินค้า" not in L())
    g.click(f"[data-rm='{loc['HO']}']"); g.wait_for_timeout(400); ck("ลบสถานที่ที่มีงานไม่ได้","HO" in L() and "ซ่อนแทน" in g.inner_text("#toast"))
    # ---------- v1.6 ลำดับชั้น (ข้อมูลเดิมไม่มี pa/lv) ----------
    g.evaluate("()=>{const d=JSON.parse(localStorage.getItem('__db'));d['meta/config'].locs.forEach(l=>{delete l.pa;delete l.lv});localStorage.setItem('__db',JSON.stringify(d))}"); g.reload(); g.wait_for_selector("#nav:not([hidden])"); go("#/settings"); g.click("[data-k=locs] summary")
    db=lambda: g.evaluate("__fs.load()['meta/config']")
    ids=lambda: {l["name"]:l["id"] for l in db()["locs"]}
    def closed(): g.wait_for_selector("dialog",state="detached"); g.wait_for_timeout(250)
    def add(parent,name,lv=None):
        g.click(f"[data-add-under='{parent}']"); g.fill("#xn",name)
        if lv: g.select_option("#xv",str(lv))
        g.click("dialog .pri"); closed(); return ids()[name]
    ho=ids()["HO"]
    br=add(ho,"สาขา ก"); bd=add(br,"อาคาร ก",3); room=add(bd,"ห้อง ก",5)
    d={l["id"]:l for l in db()["locs"]}; ck("สร้างลำดับชั้น",d[br]["pa"]==ho and d[br]["lv"]==2 and d[room]["lv"]==5 and d[ho]["lv"]==1)
    ck("ระดับห้องไม่มีปุ่มเพิ่มลูก",not g.is_visible(f"[data-add-under='{room}']"))
    g.screenshot(path="s9.png",full_page=True)
    g.click(f"[data-rm='{br}']"); g.wait_for_timeout(300); ck("ลบแม่ที่มีลูกไม่ได้",br in [l["id"] for l in db()["locs"]] and "รายการย่อย" in g.inner_text("#toast"))
    go("#/new"); g.fill("#t","เปลี่ยนหลอดไฟ"); g.select_option("#loc",ho); g.select_option("#loc1",br); g.select_option("#loc2",bd); g.screenshot(path="s10.png"); g.click("form .pri"); g.wait_for_selector("article"); T3=g.evaluate("location.hash").split("/")[-1]
    ck("งานเก็บระดับลึกสุดและแสดงเส้นทางเต็ม",g.evaluate(f"__fs.load()['tasks/{T3}'].loc")==bd and "HO › สาขา ก › อาคาร ก" in g.inner_text("dl"))
    go("#/"); g.wait_for_timeout(200); g.click("#fm"); g.click("#lb"); g.check(f"[data-l='{ho}']"); g.wait_for_timeout(200)
    ck("กรองแม่เห็นงานลูก","เปลี่ยนหลอดไฟ" in g.inner_text("#list") and "แทนผู้บริหาร" not in g.inner_text("#list") and "สถานที่ 1" in g.inner_text("#lb"))
    g.check(f"[data-l='{ids()['โรงงาน']}']"); g.wait_for_timeout(200); ck("ติ๊กข้ามกลุ่ม","เปลี่ยนหลอดไฟ" in g.inner_text("#list") and "แทนผู้บริหาร" in g.inner_text("#list"))
    g.click(f"[data-tg='{ho}']"); g.click(f"[data-tg='{br}']"); g.uncheck(f"[data-l='{bd}']"); g.wait_for_timeout(200)
    ck("เอาลูกออก งานหาย","เปลี่ยนหลอดไฟ" not in g.inner_text("#list"))
    g.check(f"[data-l='{bd}']"); g.uncheck(f"[data-l='{ho}']"); g.check(f"[data-l='{room}']") if g.is_visible(f"[data-l='{room}']") else (g.click(f"[data-tg='{bd}']"),g.check(f"[data-l='{room}']")); g.wait_for_timeout(200)
    ck("ลูกเดียวติ๊กครบ = ติ๊กแม่",g.is_checked(f"[data-l='{ho}']"))
    g.screenshot(path="s11.png"); g.click("#fc"); g.wait_for_timeout(200); ck("ล้างตัวกรอง","แทนผู้บริหาร" in g.inner_text("#list"))
    # ---------- v1.15 ปุ่มพื้นที่และปุ่มตัวกรองรวม ----------
    cls=lambda s: g.get_attribute(s,"class")
    fun=lambda s: g.locator(s+" .fun.act").count()==1
    on=lambda s: "on" in cls(s).split()
    g.click(f"[data-tg='{ho}']") if g.get_attribute(f"[data-tg='{ho}']","aria-expanded")!="true" else None
    g.click(f"[data-tg='{br}']") if g.get_attribute(f"[data-tg='{br}']","aria-expanded")!="true" else None
    op=lambda i: g.get_attribute(f"[data-tg='{i}']","aria-expanded") if g.locator(f"[data-tg='{i}']").count() else None
    ck("ไฮไลท์ตามชั้นที่เปิด",on("#fm") and on("#lb") and not on("[data-p=type]") and g.eval_on_selector(f"[data-tg='{ho}']","e=>getComputedStyle(e).backgroundColor")=="rgb(26, 70, 186)")
    for _ in range(6):
        if op(br)!="true": break
        g.click("#fx")
    ck("ปิดชั้นลึกก่อน",op(br)=="false" and op(ho)=="true" and on("#lb"))
    g.click("#fx"); ck("ปิดชั้นถัดมา",op(ho)=="false" and on("#lb"))
    g.click("#fx"); ck("ปิดกลุ่ม แผงยังอยู่",g.locator(".panel").count()==1 and not on("#lb"))
    g.click("#fx"); ck("ปิดแผงตัวกรอง",g.locator(".panel").count()==0 and not on("#fm") and g.inner_text("#fm").strip()=="")
    bx=g.locator("#q").bounding_box(); by=g.locator("#fm").bounding_box(); ck("ค้นหากับตัวกรองอยู่บรรทัดเดียว",abs(bx["y"]-by["y"])<2 and by["x"]>bx["x"]+bx["width"])
    w0=by["width"]
    ck("ปุ่มพื้นที่ครบทุก Area",g.locator("[data-a]").count()==1+len([l for l in db()["locs"] if not l.get("pa") and not l.get("hide")]))
    g.click(f"[data-a='{ho}']"); g.wait_for_timeout(150)
    ck("แตะ Area กรองทันทีและไฮไลท์",g.locator("[data-p]").count()==0 and "เปลี่ยนหลอดไฟ" in g.inner_text("#list") and "แทนผู้บริหาร" not in g.inner_text("#list") and on(f"[data-a='{ho}']"))
    ck("กรองค้างไว้ ปุ่มกรวยติดสี ขนาดคงเดิม",on("#fm") and g.locator("#fm").bounding_box()["width"]==w0)
    g.screenshot(path="s16.png"); g.click("#fm"); g.click("#lb"); g.click(f"[data-tg='{ho}']") if not g.is_visible(f"[data-l='{br}']") else None; g.uncheck(f"[data-l='{ho}']"); g.check(f"[data-l='{br}']"); g.wait_for_timeout(150)
    ck("กรองรายการย่อย ปุ่ม Area ยังไฮไลท์","on" in cls(f"[data-a='{ho}']"))
    g.screenshot(path="s17.png",full_page=True); g.click("[data-a='']"); g.click(f"[data-a='{ho}']"); g.click(f"[data-a='{ho}']"); g.wait_for_timeout(150); ck("แตะ Area ซ้ำ = เลิกกรอง","แทนผู้บริหาร" in g.inner_text("#list") and "กรองอยู่" not in g.get_attribute("#fm","aria-label"))
    g.click("#fm")
    # ---------- v1.31 แถวที่ 2 รายการย่อยของ Area ----------
    ck("ยังไม่เลือก Area ไม่มีแถวที่ 2",g.locator(".subs").count()==0)
    g.click(f"[data-a='{ho}']"); g.wait_for_timeout(150); ck("เลือก Area มีแถวที่ 2",g.locator(f".subs [data-b='{br}']").count()==1 and on(f".subs [data-b='{ho}']"))
    g.click(f"[data-b='{br}']"); g.wait_for_timeout(150); ck("แตะสาขา กรองและไฮไลท์",on(f"[data-b='{br}']") and not on(f".subs [data-b='{ho}']") and on(f".areas [data-a='{ho}']") and "เปลี่ยนหลอดไฟ" in g.inner_text("#list"))
    g.screenshot(path="sub.png")
    g.click(f"[data-b='{br}']"); g.wait_for_timeout(150); ck("แตะสาขาซ้ำ = ทั้ง Area",on(f".subs [data-b='{ho}']") and not on(f"[data-b='{br}']"))
    g.click("[data-a='']"); g.wait_for_timeout(150); ck("ทุกพื้นที่ ซ่อนแถวที่ 2",g.locator(".subs").count()==0)
    go("#/settings")
    def edit(i):
        if not g.is_visible(f"[data-ed='locs|{i}']"): g.click("[data-k=locs] summary")
        g.click(f"[data-ed='locs|{i}']")
    def limit(i,users):
        edit(i); g.check("dialog [name=lim]")
        for u in users: g.check(f"dialog [value={u}]")
        g.click("dialog .pri"); closed()
    limit(ho,["u_ex"])
    c=db(); ck("จำกัดแม่ ลูกได้ด้วย",all(c["lim"].get(x)==["u_ex"] for x in (ho,br,bd,room)))
    ck("งานใต้แม่ที่จำกัดถูกซ่อน",g.evaluate(f"__fs.load()['tasks/{T3}'].lim")==True)
    login("hb"); ck("คนนอกไม่เห็นงานลูก","เปลี่ยนหลอดไฟ" not in g.inner_text("#view"))
    login("boss"); go("#/settings"); g.click("[data-k=locs] summary"); new=add(br,"จุดใหม่",4)
    ck("เพิ่มลูกใต้ที่จำกัดได้ lim ทันที",db()["lim"].get(new)==["u_ex"])
    edit(br); ck("ลูกแก้ lim เองไม่ได้",g.is_disabled("dialog [name=lim]")); g.click("#dc")
    # ย้ายอาคารจากใต้ HO ไปใต้โรงงาน แล้วกลับมา
    pl=ids()["โรงงาน"]; edit(bd); g.select_option("#xa",pl); g.click("dialog .pri"); closed()
    d={l["id"]:l for l in db()["locs"]}; ck("ย้ายแม่ ยังจำกัดเหมือนเดิม",d[bd]["pa"]==pl and db()["lim"].get(bd)==["u_ex"] and db()["lim"].get(room)==["u_ex"])
    edit(bd); g.uncheck("dialog [name=lim]"); g.click("dialog .pri"); closed(); ck("ปลดจำกัดลงถึงลูกและงาน",not db()["lim"].get(room) and g.evaluate(f"__fs.load()['tasks/{T3}'].lim")==False)
    edit(bd); g.select_option("#xa",br); g.click("dialog .pri"); closed(); ck("ย้ายเข้าใต้แม่ที่จำกัด",db()["lim"].get(room)==["u_ex"] and g.evaluate(f"__fs.load()['tasks/{T3}'].lim")==True)
    edit(br); ck("ย้ายใต้ลูกตัวเองไม่ได้",bd not in g.eval_on_selector_all("#xa option","e=>e.map(x=>x.value)")); g.click("#dc")
    edit(ho); g.uncheck("dialog [name=lim]"); g.click("dialog .pri"); closed(); ck("ปลดที่แม่บนสุด",not any(db()["lim"].get(x) for x in (ho,br,bd,room,new)))
    edit(br); g.check("dialog [name=hide]"); g.click("dialog .pri"); closed(); go("#/new"); g.select_option("#loc",ho); ck("ซ่อนแม่ = ซ่อนลูก",not g.is_visible("#loc1"))
    go("#/settings"); edit(br); g.uncheck("dialog [name=hide]"); g.click("dialog .pri"); closed()
    if not g.is_visible("#bx"): g.click("[data-k=bulk] summary")
    g.select_option("#bl","locs"); g.fill("#bx","เหนือ\n- สาขา น\n--- จุด น\nHO\n- สาขา ก"); g.click("#bk button.btn"); g.wait_for_timeout(300)
    d={l["name"]:l for l in db()["locs"]}; ck("เพิ่มหลายระดับ",d["สาขา น"]["pa"]==d["เหนือ"]["id"] and d["จุด น"]["lv"]==4 and d["จุด น"]["pa"]==d["สาขา น"]["id"] and [l["name"] for l in db()["locs"]].count("สาขา ก")==1)
    # ช่องเลือกแบบรายการใต้ช่อง
    pick=lambda s,n:(g.click(s+" + .ddb"),g.click(f".ddl button:text-is('{n}')"))
    go("#/new"); g.fill("#t","ทดสอบช่องเลือก"); g.click("form .pri"); ck("ไม่เลือกสถานที่ เปิดรายการให้",g.is_visible(".ddl") and "สถานที่" in g.inner_text(".msg"))
    g.click(".ddl button:text-is('HO')"); ck("แตะครั้งเดียวค่าลงช่อง",g.input_value("#loc")==ho and g.inner_text("#loc + .ddb")=="HO" and not g.is_visible(".ddl"))
    pick("#loc1","สาขา ก"); ck("ระดับย่อยลงช่องและมีระดับถัดไป",g.input_value("#loc1")==br and g.is_visible("#loc2 + .ddb"))
    g.click("#to + .ddb"); g.screenshot(path="s11.png"); g.click("h2"); ck("แตะที่อื่นปิดรายการ",not g.is_visible(".ddl"))
    g.click("label:text-is('ผู้รับผิดชอบ')"); g.keyboard.press("ArrowDown"); g.keyboard.press("Escape"); ck("Esc ปิดรายการ",not g.is_visible(".ddl"))
    # ---------- v1.9 ประเภทงานและตัวกรอง ----------
    go("#/new"); ck("มีประเภทงานตั้งต้น",g.eval_on_selector_all("#type option","e=>e.map(x=>x.textContent)")==["ไม่ระบุ","งานไฟฟ้า","งานประปา","งานต้นไม้และสวน"])
    g.fill("#t","ตัดหญ้าหน้าอาคาร"); g.select_option("#type","t_garden"); g.select_option("#loc",ho); g.select_option("#to","u_s3"); g.click("form .pri"); g.wait_for_selector("article")
    T4=g.evaluate("location.hash").split("/")[-1]; ck("งานเก็บประเภท",g.evaluate(f"__fs.load()['tasks/{T4}'].type")=="t_garden" and "งานต้นไม้และสวน" in g.inner_text("dl"))
    go("#/edit/"+T4); g.wait_for_selector("form"); g.select_option("#type","t_water"); g.click("form .pri"); g.wait_for_selector("article"); g.wait_for_timeout(200); ck("แก้ประเภทลงประวัติ","ประเภทงาน: งานประปา" in g.inner_text(".tl"))
    go("#/"); g.wait_for_timeout(200); lt=lambda: g.inner_text("#list")
    def box():
        if not g.locator("#fx").count(): g.click("#fm")
    def tick(k,v,on=True):
        box()
        if g.get_attribute(f"[data-p={k}]","aria-expanded")!="true": g.click(f"[data-p={k}]")
        (g.check if on else g.uncheck)(f"[data-f='{v}']"); g.wait_for_timeout(150)
    tick("type","t_water"); ck("กรองประเภทงาน","ตัดหญ้า" in lt() and "แทนผู้บริหาร" not in lt() and "ประเภทงาน 1" in g.inner_text("[data-p=type]"))
    tick("type","none"); ck("ติ๊กหลายประเภท และงานเก่าไม่มีประเภท","ตัดหญ้า" in lt() and "แทนผู้บริหาร" in lt()); g.screenshot(path="s12.png"); g.click("#fc")
    tick("dept",dep["ไฟฟ้า"]); ck("กรองแผนก","ตัดหญ้า" not in lt()); g.click("#fc")
    sec=[x for x in db()["secs"] if x["name"]=="ส่วนเทคนิค"][0]["id"]; tick("dept",sec); ck("ติ๊กส่วนรวมแผนก","ตัดหญ้า" in lt() and g.is_disabled(f"[data-f='{dep['PM']}']")); g.click("#fc")
    tick("to","u_s3"); ck("กรองผู้รับผิดชอบ","ตัดหญ้า" in lt() and "เปลี่ยนหลอดไฟ" not in lt())
    tick("type","t_elec"); ck("ใช้ตัวกรองพร้อมกัน","ตัดหญ้า" not in lt()); g.click("#fc"); tick("to","u_s3",False); g.click("[data-p=to]")
    g.click("#fu"); g.wait_for_timeout(150); ck("เฉพาะงานด่วน","ตัดหญ้า" not in lt()); g.click("#fu"); g.wait_for_timeout(150)
    go("#/settings"); g.click("[data-k=types] summary"); g.click("[data-ed='types|']"); g.fill("#xn","งานแอร์"); g.click("dialog .pri"); closed(); ck("เพิ่มประเภทงานเองได้",[x["name"] for x in db()["types"]]==["งานไฟฟ้า","งานประปา","งานต้นไม้และสวน","งานแอร์"])
    # ---------- v1.24 ลบประเภทงาน ----------
    ty=lambda n:[x for x in db()["types"] if x["name"]==n][0]; names=lambda:g.inner_text("[data-k=types]"); topts=lambda:g.eval_on_selector_all("#type option","e=>e.map(x=>x.textContent)")
    def openT():
        go("#/"); go("#/settings")
        if not g.is_visible("[data-ed='types|']"): g.click("[data-k=types] summary")
    g.evaluate("window.confirm=()=>false"); openT(); g.screenshot(path="s40.png",full_page=True); g.click("[data-rt=t_water]"); g.wait_for_timeout(200); ck("ยกเลิกลบประเภทงาน","del" not in ty("งานประปา"))
    g.evaluate("window.confirm=()=>true"); g.click("[data-rt=t_water]"); g.wait_for_timeout(300); ck("ลบประเภทงาน หายจากตั้งค่า","งานประปา" not in names() and ty("งานประปา").get("del")==True)
    go("#/new"); ck("งานใหม่เลือกประเภทที่ลบไม่ได้",topts()==["ไม่ระบุ","งานไฟฟ้า","งานต้นไม้และสวน","งานแอร์"])
    go("#/t/"+T4); g.wait_for_selector("article"); ck("งานเก่ายังแสดงประเภทที่ลบ","งานประปา" in g.inner_text("dl"))
    go("#/edit/"+T4); g.wait_for_selector("form"); ck("แก้งานเก่าแล้วประเภทเดิมไม่หาย",g.input_value("#type")=="t_water"); g.click("form .pri"); g.wait_for_selector("article"); ck("บันทึกงานเก่าแล้วประเภทคงเดิม",g.evaluate(f"__fs.load()['tasks/{T4}']")["type"]=="t_water")
    openT(); g.click(f"[data-ed='types|{ty('งานแอร์')['id']}']"); ck("ลำดับไม่นับรายการที่ลบ",g.input_value("#xn")=="งานแอร์" and g.input_value("#xp")=="3" and g.get_attribute("#xp","max")=="3"); g.click("#dc")
    g.click("[data-ed='types|']"); g.fill("#xn","งานประปา"); g.click("dialog .pri"); closed(); ck("เพิ่มชื่อเดิมกลับ ใช้ตัวเดิม",ty("งานประปา")=={"id":"t_water","name":"งานประปา"} and len(db()["types"])==4)
    openT(); g.click(f"[data-rt=t_water]"); g.wait_for_timeout(300); go("#/"); go("#/settings"); g.click("[data-k=bulk] summary") if not g.is_visible("#bx") else None
    g.select_option("#bl","types"); g.fill("#bx","งานประปา\nงานแอร์"); g.click("#bk button.btn"); g.wait_for_timeout(300); ck("เพิ่มหลายรายการเอาตัวที่ลบกลับมา",ty("งานประปา")=={"id":"t_water","name":"งานประปา"} and len(db()["types"])==4)
    # ---------- v1.25 ทุกคนเพิ่มประเภทงานได้ ----------
    for who_,nm_ in (("s1","งานทาสี"),("ex","งานรับรอง")):
        login(who_); openT(); ck(who_+" เห็นแต่ปุ่มเพิ่ม",g.locator("[data-ed]").count()==1 and g.locator("[data-rt]").count()==0 and g.locator("[data-k]").count()==1)
        g.click("[data-ed='types|']"); g.fill("#xn","งานไฟฟ้า"); g.click("dialog .pri"); ck(who_+" ชื่อซ้ำไม่ได้","มีชื่อนี้แล้ว" in g.inner_text("dialog .msg")); g.fill("#xn",nm_); g.click("dialog .pri"); closed(); g.wait_for_timeout(200)
        ck(who_+" เพิ่มประเภทงานได้",[x["name"] for x in db()["types"]][-1]==nm_ and nm_ in names()); g.screenshot(path=f"s41{who_}.png",full_page=True)
    TRY="async([f])=>{const c=__fs.load()['meta/config'],o=c.types,w=(d)=>__fs.setDoc(__fs.doc({},'meta','config'),d,{merge:true}).then(()=>true,()=>false);const A={rm:{types:o.slice(1)},mark:{types:o.map((x,i)=>i?x:{...x,del:true})},ren:{types:[...o.slice(1),{...o[0],name:'x'}]},two:{types:[...o,{id:'a1',name:'a'},{id:'a2',name:'b'}]},id:{types:[...o,{id:'a<b>',name:'a'}]},big:{types:[...o,{id:'a1',name:'a'.repeat(81)}]},extra:{types:[...o,{id:'a1',name:'a',del:true}]},oth:{types:[...o,{id:'a1',name:'a'}],domains:['x.com']},dom:{domains:['x.com']}};return w(A[f])}"
    ck("คนทั่วไปแก้ ลบ หรือแก้ตั้งค่าอื่นไม่ได้",[k for k in ("rm","mark","ren","two","id","big","extra","oth","dom") if g.evaluate(TRY,[k])]==[])
    login("boss")
    go("#/settings"); edit(room); pick("#xa","HO"); ck("ช่องระดับตามตัวแม่",g.inner_text("#xv + .ddb")!=""); g.click("#xv + .ddb"); g.screenshot(path="s13.png"); g.keyboard.press("Escape"); ck("Esc ไม่ปิดหน้าต่าง",g.is_visible("dialog") and not g.is_visible(".ddl")); g.click("#dc")
    go("#/meet"); g.click("text=GA รายสัปดาห์"); g.wait_for_timeout(300); g.screenshot(path="s4.png",full_page=True)
    go("#/t/"+T); g.wait_for_selector("article"); g.click("[data-s=done]"); g.wait_for_timeout(300); go("#/meet"); g.wait_for_timeout(300); ck("เสร็จขึ้นหน้าประชุม",g.inner_text("#nd")=="1")
    go("#/"); g.wait_for_timeout(200); g.click("[data-st=done]"); g.wait_for_timeout(200); ck("แท็บเสร็จ","ท่อรั่ว" in g.inner_text("#list")); g.click("[data-st=open]"); g.click("#fm") if not g.locator("#fx").count() else None; g.click("[data-p=type]"); g.wait_for_timeout(200); g.screenshot(path="s5.png")
    go("#/settings"); 
    if not g.is_visible("#ex"): g.click("[data-k=exp] summary")
    with g.expect_download() as d: g.click("#ex")
    d.value.save_as("o.csv"); ck("Export",open("o.csv",encoding="utf-8-sig").read().count("\n")==5 and "งานประปา" in open("o.csv",encoding="utf-8-sig").read() and "HO › สาขา ก › อาคาร ก" in open("o.csv",encoding="utf-8-sig").read() and "Jan 2026" in open("o.csv",encoding="utf-8-sig").read()); g.screenshot(path="s6.png",full_page=True)
    # ---------- v1.19 ปุ่มบนการ์ดและถังขยะ ----------
    raw=lambda i: g.evaluate("i=>__fs.load()['tasks/'+i]",i)
    left=lambda i: [k for k in g.evaluate("Object.keys(__fs.load())") if i in k]
    def twice(): g.click("dialog [data-yes]"); g.wait_for_selector("dialog >> text=ครั้งที่ 2"); g.click("dialog [data-yes]"); g.wait_for_selector("dialog",state="detached"); g.wait_for_timeout(300)
    go("#/"); g.wait_for_timeout(200); ck("การ์ดในรายการไม่มีปุ่มแก้ไขและลบ",g.locator("#list .ib, #list button").count()==0); g.screenshot(path="s29.png"); tb="#rm"
    def opn(i): go("#/t/"+i); g.wait_for_selector("article")
    opn(T4)
    ck("หน้างานมีดินสอและถังขยะด้านบน ไม่มีปุ่มชื่อ",g.is_visible(".dtop "+tb) and g.is_visible(f".dtop a[href='#/edit/{T4}']") and "ลบงาน" not in g.inner_text("article") and "แก้ไขงาน" not in g.inner_text("article")); g.screenshot(path="s30.png")
    g.click(tb); g.wait_for_selector("dialog"); g.screenshot(path="s31.png"); g.click("dialog [data-no]"); g.wait_for_timeout(200); ck("ยกเลิกครั้งแรก งานยังอยู่","delAt" not in raw(T4))
    g.click(tb); bb=g.locator("dialog [data-yes]").bounding_box(); xy=(bb["x"]+bb["width"]/2,bb["y"]+bb["height"]/2); g.mouse.click(*xy); g.wait_for_timeout(100); g.screenshot(path="s32.png"); g.mouse.click(*xy); g.wait_for_timeout(300); ck("แตะซ้ำที่เดิมไม่ลบ","delAt" not in raw(T4) and g.locator("dialog").count()==0)
    g.click(tb); twice(); ck("ลบแล้วหายจากรายการ แต่ข้อมูลยังอยู่","ตัดหญ้า" not in g.inner_text("#list") and raw(T4)["delBy"]=="u_boss")
    go("#/meet"); g.wait_for_timeout(200); ck("หน้าประชุมไม่นับงานในถังขยะ","ตัดหญ้า" not in g.inner_text("#view"))
    go("#/t/"+T); g.wait_for_selector("article"); g.click("#rm"); twice(); go("#/"); g.click("[data-st=done]"); g.wait_for_timeout(300); ck("ลบงานที่เสร็จจากหน้ารายละเอียด","ท่อรั่ว" not in g.inner_text("#list")); g.click("[data-st=open]")
    go("#/settings"); ck("เมนูถังขยะบอกจำนวน","ถังขยะ (2)" in g.inner_text("#view")); g.screenshot(path="s33.png",full_page=True)
    g.click("a[href='#/trash']"); g.wait_for_selector("#ct"); g.screenshot(path="s34.png"); ck("หน้าถังขยะ","ตัดหญ้า" in g.inner_text("#view") and "อีก 30 วัน" in g.inner_text("#view"))
    go("#/t/"+T4); g.wait_for_selector("#rs"); ck("งานในถังขยะดูได้อย่างเดียว",g.locator("[data-s]").count()==0 and g.locator("#cx").count()==0 and g.locator("#rm").count()==0); g.screenshot(path="s35.png",full_page=True)
    login("s3"); ck("คนอื่นไม่เห็นงานในถังขยะ","ตัดหญ้า" not in g.inner_text("#view")); go("#/t/"+T4); g.wait_for_selector("text=งานนี้ถูกลบแล้ว"); go("#/trash"); ck("คนอื่นเปิดถังขยะไม่ได้",g.locator("[data-rs]").count()==0)
    login("ha"); opn(T2); ck("หัวหน้ามีดินสอ ไม่มีถังขยะ",g.locator(".dtop a.ib").count()==1 and g.locator("#rm").count()==0)
    login("ex"); opn(T2); ck("ผู้บริหารไม่มีปุ่มแก้ไขและลบ",g.locator(".ib").count()==0)
    login("boss"); go("#/trash"); g.click(f"[data-rs='{T4}']"); g.wait_for_timeout(300); ck("กู้คืนได้","delAt" not in raw(T4) and "delBy" not in raw(T4)); go("#/"); g.wait_for_timeout(200); ck("กู้คืนแล้วกลับมาในรายการ","ตัดหญ้า" in g.inner_text("#list"))
    AGE="([i,d,log])=>{const b=JSON.parse(localStorage.getItem('__db')),t=b['tasks/'+i],n=Date.now()-d*864e5;if(log)Object.keys(b).filter(k=>k.startsWith('tasks/'+i+'/c/')&&b[k].at===t.delAt).forEach(k=>b[k].at=n);t.delAt=n;localStorage.setItem('__db',JSON.stringify(b))}"
    g.evaluate(AGE,[T,29,True]); login("boss"); g.wait_for_timeout(400); ck("ยังไม่ครบ 30 วันไม่ลบ",len(left(T))>1)
    g.evaluate(AGE,[T,31,False]); login("boss"); g.wait_for_timeout(400); ck("วันลบที่ไม่ตรงประวัติไม่ลบเอง",len(left(T))>1)
    go("#/trash"); g.click(f"[data-rs='{T}']"); g.wait_for_timeout(300); go("#/t/"+T); g.wait_for_selector("#rm"); g.click("#rm"); twice()
    g.evaluate(AGE,[T,31,True]); login("s3"); g.wait_for_timeout(300); ck("คนอื่นเปิดแอปไม่ลบ",len(left(T))>1); login("boss"); g.wait_for_timeout(500); ck("ครบ 30 วันลบถาวรพร้อมรูปและความเห็น",left(T)==[])
    opn(T3); g.click("#rm"); twice(); go("#/trash"); g.click("#ct"); g.wait_for_selector("dialog"); g.click("dialog [data-yes]"); g.click("dialog [data-no]"); g.wait_for_timeout(200); ck("ล้างถังขยะยกเลิกครั้งที่สองได้",len(left(T3))>1)
    g.click("#ct"); twice(); ck("ล้างถังขยะลบถาวร งานอื่นยังอยู่",left(T3)==[] and len(left(T4))>1 and "ถังขยะว่าง" in g.inner_text("#view"))
    g.set_viewport_size({"width":1280,"height":800}); go("#/"); g.wait_for_timeout(200); g.screenshot(path="s7.png"); ck("จอคอมเรียงงานแถวเดียว",g.locator("#list .row").count()>1 and g.evaluate("new Set([...document.querySelectorAll('#list .row')].map(e=>Math.round(e.getBoundingClientRect().left))).size")==1)
    for h in ("#/","#/mine","#/meet","#/new","#/settings","#/trash"):
        g.set_viewport_size({"width":360,"height":740}); go(h); w=g.evaluate("document.documentElement.scrollWidth"); 
        if w>360: ck("ล้นจอ "+h+str(w),False)
    go("#/settings"); ck("ชื่อผู้ใช้ด้านบน",g.is_visible("#me") and g.inner_text("#me")!="" and g.inner_text("#me") in g.inner_text("#view"))
    ck("วันที่บนหัวแอป",str(__import__("datetime").date.today().year) in g.inner_text("#date") and g.inner_text("#date").isascii() and g.locator(".helpbtn").count()==0); g.screenshot(path="s15.png",full_page=True)
    g.click(".menulink[href='#/help']"); g.wait_for_timeout(200); ck("เปิดคู่มือจากตั้งค่า","คู่มือ" in g.inner_text("#view h2")); ck("คู่มือไม่แสดงประวัติเวอร์ชัน","ประวัติการแก้ไข" not in g.inner_text("#view")); go("#/settings")
    # ---------- v1.15 รูปแบบวันที่ และย่อ/เปิดลำดับชั้น ----------
    g.click("[data-k=locs] summary") if not g.is_visible("[data-ed='locs|']") else None
    n=g.locator("[data-k=locs] .it").count(); g.click("[data-all='0']"); g.wait_for_timeout(150); m=g.locator("[data-k=locs] .it").count()
    ck("ย่อทั้งหมดเหลือแต่บนสุด",m<n and m==len([l for l in db()["locs"] if not l.get("pa")]))
    g.click(f"[data-fold='{ho}']"); g.wait_for_timeout(150); ck("เปิดทีละชั้น",m<g.locator("[data-k=locs] .it").count()<n); g.screenshot(path="s18.png",full_page=True)
    g.click("[data-all='1']"); g.wait_for_timeout(150); ck("เปิดทั้งหมด",g.locator("[data-k=locs] .it").count()==n)
    g.click("[data-df=th]"); g.wait_for_timeout(150); y=__import__("datetime").date.today().year
    ck("หัวแอปเป็นไทย พ.ศ.",str(y+543) in g.inner_text("#date") and not g.inner_text("#date").isascii())
    g.evaluate("""id=>{const d=JSON.parse(localStorage.getItem('__db'));d['tasks/'+id+'/c/old']={k:'s',by:'u_boss',at:Date.now(),x:'แก้ไขงาน\\nกำหนดเสร็จ: ไม่กำหนด → 5 ม.ค. 2026'};localStorage.setItem('__db',JSON.stringify(d))}""",T4)
    go("#/edit/"+T4); g.wait_for_selector("form"); g.fill("#due","2026-03-09"); ck("ช่องกำหนดเสร็จตามรูปแบบ","2569" in g.inner_text("#duev")); g.screenshot(path="s19.png",full_page=True); g.click("form .pri"); g.wait_for_selector("article"); g.wait_for_timeout(300)
    tl=g.inner_text(".tl"); ck("ประวัติเก่าและใหม่เป็น พ.ศ.","5 ม.ค. 2569" in tl and "9 มี.ค. 2569" in tl and "2026" not in tl and "9 มี.ค. 2569" in g.inner_text("dl"))
    go("#/"); g.wait_for_timeout(200); g.click("[data-st=done]"); g.wait_for_timeout(200); ck("รายการเดือนเป็น พ.ศ.",str(y+543) in g.inner_text("#mon + .ddb")); g.click("[data-st=open]")
    go("#/settings"); g.click("[data-df=en]"); g.wait_for_timeout(150); go("#/t/"+T4); g.wait_for_selector("article"); g.wait_for_timeout(200)
    tl=g.inner_text(".tl"); ck("สลับกลับเป็นอังกฤษ ค.ศ.","5 Jan 2026" in tl and "9 Mar 2026" in tl and "9 Mar 2026" in g.inner_text("dl") and g.inner_text("#date").isascii())
    go("#/settings")
    g.click("#chk"); g.wait_for_timeout(300); ck("ตรวจเวอร์ชันล่าสุด","ล่าสุดแล้ว" in g.inner_text("#toast"))
    g.route("**/version.json*", lambda r: r.fulfill(body='{"v":"9.9"}')); g.click("#chk"); g.wait_for_timeout(300); ck("พบเวอร์ชันใหม่","9.9" in g.inner_text("#chk")); g.screenshot(path="s14.png")
    cdp=g.context.new_cdp_session(g); m=json.loads(cdp.send("Page.getAppManifest")["data"])
    ck("ติดตั้งเป็นแอปได้",cdp.send("Page.getInstallabilityErrors")["installabilityErrors"]==[] and m["short_name"]=="GA360" and all("?" not in i["src"] for i in m["icons"]))
    # ---------- v1.20 แถบล่าง: สร้างงานซ้ายสุด ปุ่มบ้านตรงกลาง ----------
    go("#/"); order=g.eval_on_selector_all("#nav a","e=>e.map(x=>x.getAttribute('href'))")
    ck("แถบล่างเรียง สร้าง/งานของฉัน/บ้าน/ประชุม/ตั้งค่า",order==["#/new","#/mine","#/","#/meet","#/settings"])
    ck("ปุ่มบ้านไม่มีชื่อ",g.inner_text("#nav .homeb").strip()=="🏠"); login("ex"); go("#/"); ck("ผู้บริหารไม่เห็นปุ่มสร้างงาน",not g.is_visible("#nav .newb")); login("boss"); go("#/")
    # ---------- v1.26 แนบรูป HEIC / รูปใหญ่ / ไฟล์เสีย ----------
    def attach(f):
        go("#/"); go("#/new"); g.wait_for_selector("#na")
        with g.expect_file_chooser() as fc: g.click("#na")
        fc.value.set_files(f)
    PX="async()=>{const i=document.querySelector('#np img');await i.decode();const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d');x.drawImage(i,0,0,1,1);return [i.naturalWidth,i.naturalHeight,...x.getImageData(0,0,1,1).data]}"
    attach("pic.heic"); g.wait_for_selector("#np img",timeout=30000); px=g.evaluate(PX); ck("แนบรูป HEIC ได้ สีถูก",px[:2]==[1280,960] and px[2]>150 and px[3]<80 and px[4]<80)
    attach("bad.jpg"); g.wait_for_timeout(500); ck("ไฟล์เสียบอกชนิดและขนาด","เปิดรูปนี้ไม่ได้ (JPEG 0.0 MB)" in g.inner_text("#toast") and not g.query_selector("#np img"))
    g.evaluate("()=>{window.__d=Image.prototype.decode;Image.prototype.decode=()=>Promise.reject(new Error('mem'))}"); attach("pic.jpg"); g.wait_for_selector("#np img"); g.evaluate("()=>{Image.prototype.decode=window.__d}")
    ck("เปิดปกติไม่ไหวใช้วิธีย่อระหว่างเปิด",g.evaluate(PX)[:2]==[1280,960]); go("#/")
    # ---------- v1.27 แชร์แอป ----------
    g.context.grant_permissions(["clipboard-read","clipboard-write"]); go("#/settings"); g.click("a[href='#/share']"); g.wait_for_selector("svg.qr")
    g.click("#scp"); g.wait_for_timeout(200); link=g.evaluate("navigator.clipboard.readText()"); ck("คัดลอกลิงก์แอป",link=="https://bg-ga360.github.io/?openExternalBrowser=1")
    g.evaluate("scrollTo(0,0)"); g.wait_for_timeout(100); g.screenshot(path="qr.png")
    import cv2; ck("QR สแกนได้ตรงลิงก์",cv2.QRCodeDetector().detectAndDecode(cv2.imread("qr.png"))[0]==link)
    # ---------- v1.28 สิทธิ์รายคนตามสถานที่ ----------
    login("boss"); D=lambda k: g.evaluate("k=>__fs.load()[k]",k)
    def mk(n,l,to=""):
        mk.n+=1; i=f"scope{mk.n}"; g.evaluate("""async([i,n,l,to])=>{const f=__fs,b=f.writeBatch();b.set(f.doc({},'tasks',i),{t:n,d:'',type:'',loc:l,dept:'',to,by:'u_boss',cr:'u_boss',due:'',urg:false,meets:[],lim:false,see:[...new Set(['u_boss',to].filter(Boolean))],st:'new',why:'',open:true,doneAt:0,doneMon:'',at:Date.now(),cm:0,lc:null,ph:[],th:'',up:0,upBy:''});await b.commit()}""",[i,n,l,to]); return i
    mk.n=0; I={l["name"]:l["id"] for l in db()["locs"]}; fac=I["โรงงาน"]
    a1=mk("งานในตึก",bd); a2=mk("งานที่แม่",ho); a3=mk("งานโรงงาน",fac); a4=mk("งานโรงงานของช่าง",fac,"u_s2")
    def user(e): go("#/"); go("#/settings"); g.click("[data-k=users] summary") if not g.is_visible(f"[data-u=u_{e}]") else None; g.click(f"[data-u=u_{e}]"); g.wait_for_selector("#st",state="attached")
    def save(): g.click("dialog .pri"); closed()
    user("s2"); ck("ค่าเริ่มต้นเห็นทุกสถานที่","on" in g.get_attribute("dialog [data-all='1']","class") and "sl" not in D("users/u_s2")); g.click("dialog [data-all='0']"); g.click("dialog .pri"); g.wait_for_timeout(150); ck("เฉพาะที่เลือกต้องเลือกอย่างน้อย 1 ที่","ยังไม่ได้เลือก" in g.inner_text("dialog .msg"))
    g.click(f"dialog [data-op='{ho}']"); g.select_option(f"[data-s='{br}']","1"); g.click(f"dialog [data-op='{br}']"); ck("ลูกได้ตามแม่",g.input_value(f"[data-s='{bd}']")=="1" and g.locator(f"[data-s='{bd}'] option").count()==2)
    g.locator("#sc").scroll_into_view_if_needed(); g.screenshot(path="s28.png"); save(); u=D("users/u_s2"); ck("บันทึกสิทธิ์ดูและกางลูกหลาน",u["pick"]=={br:"v"} and br in u["sl"] and bd in u["sl"] and room in u["sl"] and ho not in u["sl"] and u["el"]==[])
    g.wait_for_selector("[data-u=u_s2]"); ck("รายชื่อบอกสิทธิ์","สาขา ก" in g.inner_text("#us"))
    login("s2"); go("#/"); g.wait_for_timeout(200); t=g.inner_text("#list"); ck("เห็นเฉพาะที่เลือก + งานตัวเอง","งานในตึก" in t and "งานโรงงานของช่าง" in t and "งานที่แม่" not in t and t.count("งานโรงงาน")==1)
    read="async i=>{try{await __fs.getDoc(__fs.doc({},'tasks',i));return true}catch{return false}}"
    ck("ฐานข้อมูลกันอ่านนอกพื้นที่",g.evaluate(read,a1) and g.evaluate(read,a4) and not g.evaluate(read,a2) and not g.evaluate(read,a3))
    ck("อ่านทั้งหมดไม่ได้",g.evaluate("async()=>{const f=__fs;try{await f.getDocs(f.query(f.collection({},'tasks'),f.where('lim','==',false)));return false}catch{return true}}"))
    go("#/t/"+a1); g.wait_for_selector("article"); ck("ดูอย่างเดียวแก้ไม่ได้",not g.is_visible("[data-s=done]") and not g.is_visible("a[href^='#/edit']"))
    go("#/settings"); ck("เห็นสิทธิ์ตัวเองในตั้งค่า","เห็นเฉพาะ" in g.inner_text("#view")); g.screenshot(path="s29.png")
    go("#/new"); g.wait_for_selector("#loc"); ck("สร้างงานเลือกได้เฉพาะพื้นที่",g.eval_on_selector_all("#loc option","e=>e.map(x=>x.value).filter(Boolean)")==[ho])
    g.fill("#t","งานจากช่างสอง"); g.select_option("#loc",ho); g.click("form .pri"); g.wait_for_timeout(200); ck("แม่ที่ไม่มีสิทธิ์สร้างไม่ได้","เลือกสถานที่ย่อยต่อ" in g.inner_text(".msg"))
    g.select_option("#loc1",br); g.click("form .pri"); g.wait_for_selector("article"); ck("สร้างในพื้นที่ได้","งานจากช่างสอง" in g.inner_text("article"))
    up="async([i,o])=>{try{await __fs.updateDoc(__fs.doc({},'tasks',i),o);return true}catch{return false}}"
    ck("โจมตีแก้งานที่ดูได้อย่างเดียวไม่ได้",not g.evaluate(up,[a1,{"t":"x"}])); ck("เพิ่มสิทธิ์ให้ตัวเองไม่ได้",not g.evaluate("async()=>{try{await __fs.updateDoc(__fs.doc({},'users','u_s2'),{el:['x'],sl:['x']});return true}catch{return false}}"))
    login("boss"); user("s2"); g.click(f"dialog [data-op='{br}']") if not g.is_visible(f"[data-s='{bd}']") else None; g.select_option(f"[data-s='{bd}']","2"); save(); ck("ลูกสูงกว่าแม่",D("users/u_s2")["pick"]=={br:"v",bd:"e"} and br not in D("users/u_s2")["el"] and room in D("users/u_s2")["el"])
    login("s2"); go("#/edit/"+a1); g.wait_for_selector("form"); g.fill("#t","งานในตึก แก้แล้ว"); g.select_option("#to","u_s3"); g.click("form .pri"); g.wait_for_selector("article"); ck("แก้และมอบงานของคนอื่นได้",D("tasks/"+a1)["to"]=="u_s3" and D("tasks/"+a1)["dept"]==dep["PM"])
    g.click("[data-s=doing]"); g.wait_for_timeout(200); g.fill("#cx","รับทราบ"); g.click("#cf button"); g.wait_for_timeout(200); ck("เปลี่ยนสถานะและเขียนความเห็นได้",D("tasks/"+a1)["st"]=="doing" and D("tasks/"+a1)["cm"]==1)
    ck("ลบไม่ได้",not g.evaluate(up,[a1,{"delAt":1,"delBy":"u_s2"}]) and not g.is_visible("[aria-label*='ลบงาน']")); ck("ย้ายงานออกนอกพื้นที่ไม่ได้",not g.evaluate(up,[a1,{"loc":fac}]))
    login("boss"); go("#/settings"); g.click("[data-k=locs] summary") if not g.is_visible("[data-ed='locs|']") else None; nr=add(bd,"ห้องใหม่",5); ck("ที่เพิ่มใหม่ได้สิทธิ์ตามแม่",nr in D("users/u_s2")["sl"] and nr in D("users/u_s2")["el"])
    g.click(f"[data-ed='locs|{nr}']"); g.select_option("#xa",fac); g.click("dialog .pri"); closed(); ck("ย้ายออกแล้วสิทธิ์หาย",nr not in D("users/u_s2")["sl"] and nr not in D("users/u_s2")["el"])
    user("ex"); g.select_option(f"[data-s='{fac}']","2"); save(); ck("เห็นทุกที่ + แก้บางที่","sl" not in D("users/u_ex") and fac in D("users/u_ex")["el"])
    login("ex"); go("#/t/"+a3); g.wait_for_selector("article"); ck("ผู้บริหารแก้ได้เฉพาะที่ให้",g.is_visible("[data-s=done]")); go("#/t/"+a2); g.wait_for_timeout(300); ck("ที่อื่นยังดูอย่างเดียว",not g.is_visible("[data-s=done]") and g.is_visible("#cx"))
    login("boss"); user("s2"); g.click("dialog [data-all='1']"); save(); login("s2"); go("#/"); g.wait_for_timeout(200); ck("กลับเป็นเห็นทุกสถานที่","sl" not in D("users/u_s2") and "งานที่แม่" in g.inner_text("#list"))
    # ---------- v1.29 เลือกทั้ง Area ----------
    login("boss"); user("s2"); ck("เห็นทุกที่ไม่มีปุ่ม Area",g.locator("dialog [data-ar]").count()==0); g.click("dialog [data-all='0']")
    g.click(f"dialog [data-ar='{ho}']"); ck("แตะ Area = ดูทั้ง Area","on" in g.get_attribute(f"dialog [data-ar='{ho}']","class").split() and g.input_value(f"[data-s='{ho}']")=="1" and "ที่ย่อย" in g.inner_text("dialog #st"))
    g.click(f"dialog [data-ar='{fac}']"); g.locator("#sc").scroll_into_view_if_needed(); g.screenshot(path="s30.png"); g.click(f"dialog [data-ar='{fac}']"); save(); u=D("users/u_s2"); ck("บันทึกทั้ง Area คงที่ย่อยที่ให้แก้ไว้",u["pick"]=={ho:"v",bd:"e"} and {ho,br,bd,room}<=set(u["sl"]) and fac not in u["sl"])
    login("s2"); go("#/"); g.wait_for_timeout(200); t=g.inner_text("#list"); ck("เห็นทุกงานใน Area","งานที่แม่" in t and t.count("งานโรงงาน")==1)
    login("boss"); user("s2"); g.click("dialog [data-all='1']"); save()
    # ---------- v1.30 บอกเหตุผลที่ตั้งสิทธิ์ไม่ได้ ----------
    user("boss"); ck("ผู้ดูแลมีข้อความบอกเหตุผล","จึงจำกัดไม่ได้" in g.inner_text("#sn") and not g.is_visible("#sc")); g.locator("#sn").scroll_into_view_if_needed(); g.screenshot(path="s40.png")
    g.select_option("#ur","staff"); ck("เปลี่ยนบทบาทแล้วตั้งสิทธิ์ได้ทันที",g.is_visible("#sc") and not g.is_visible("#sn"))
    # ---------- v1.32 รายงาน PDF ----------
    login("boss"); go("#/new"); g.fill("#t","ซ่อมหลังคาโรงจอดรถ ฝั่งทิศเหนือ"); g.select_option("#loc",fac); g.fill("#d","หลังคารั่วหลายจุดเมื่อฝนตกหนัก ต้องเปลี่ยนแผ่นหลังคาและตรวจรางน้ำทั้งแนว พร้อมทาสีกันสนิมโครงเหล็ก\nนัดผู้รับเหมาเข้าดูหน้างานก่อนเริ่ม")
    for n in (1,2):
        with g.expect_file_chooser() as fc: g.click("#na")
        fc.value.set_files("pic.heic" if n==2 else "pic.jpg"); g.wait_for_function(f"document.querySelectorAll('#np img').length=={n}",timeout=30000)
    g.click("form .pri"); g.wait_for_selector("article"); RT=g.evaluate("location.hash").split("/")[-1]
    g.fill("#cx","ความเห็นทดสอบรายงาน"); g.click("#cf button"); g.wait_for_timeout(300)
    lk=mk("งานลับในรายงาน",fac); g.evaluate("i=>{const d=JSON.parse(localStorage.getItem('__db'));d['tasks/'+i].lim=true;localStorage.setItem('__db',JSON.stringify(d))}",lk); login("boss")
    go("#/"); g.wait_for_timeout(200); g.evaluate("location.hash='#/report'"); g.wait_for_selector("#rgo")
    n=g.locator("[data-r]").count(); ck("รายงาน: ติ๊กทุกงานให้ ไม่รวมงานลับ",n>=2 and g.locator("[data-r]:checked").count()==n and "ไม่รวมงาน 🔒 1" in g.inner_text("#rep") and "งานลับในรายงาน" not in g.inner_text("#rep"))
    g.screenshot(path="rep1.png",full_page=True)
    g.uncheck("#rall"); ck("รายงาน: ไม่เลือกงาน กดสร้างไม่ได้",g.is_disabled("#rgo")); g.check("#rall"); ck("ปุ่มบอกจำนวนงาน",f"({n} งาน)" in g.inner_text("#rgo"))
    g.evaluate("()=>{navigator.canShare=()=>true;navigator.share=d=>{window.__shared=d.files[0];return Promise.resolve()}}")
    g.check("#rcm"); g.click("#rgo"); g.wait_for_selector("#rsh",timeout=30000); pages=g.locator(".reppv img").count()
    g.click("#rsh"); ck("ส่งไฟล์ PDF ผ่านเมนูแชร์",g.evaluate("window.__shared.type=='application/pdf' && window.__shared.name.endsWith('.pdf')"))
    with g.expect_download() as d: g.click("#rdl")
    d.value.save_as("r.pdf"); raw_=open("r.pdf","rb").read()
    off=int(raw_.split(b"startxref\n")[1].split()[0]); ck("บันทึกไฟล์ PDF ถูกรูปแบบ",raw_.startswith(b"%PDF-") and raw_[off:off+4]==b"xref" and pages>=2 and b"/Count %d/"%pages in raw_)
    g.screenshot(path="rep2.png")
    for i in range(pages):
        u=g.locator(".reppv img").nth(i).get_attribute("src")
        b64=g.evaluate("async u=>{const b=await (await fetch(u)).arrayBuffer();let s='';new Uint8Array(b).forEach(x=>s+=String.fromCharCode(x));return btoa(s)}",u)
        open(f"page{i+1}.jpg","wb").write(__import__("base64").b64decode(b64))
    g.click(f"[data-r='{RT}']"); ck("เปลี่ยนการเลือกแล้วผลเก่าหาย",g.locator("#rsh").count()==0)
    g.evaluate("()=>{navigator.canShare=()=>false}"); g.click("#rgo"); g.wait_for_selector("#rdl",timeout=30000); ck("ส่งตรงไม่ได้ ให้บันทึกไฟล์",g.locator("#rsh").count()==0 and "บันทึกไฟล์" in g.inner_text("#rout"))
    g.set_viewport_size({"width":360,"height":740}); ck("หน้ารายงานไม่ล้นจอ",g.evaluate("document.documentElement.scrollWidth")<=360)
    # เปิดรับ Gmail (v1.33)
    g.set_viewport_size({"width":390,"height":844})
    def gm():
        login("boss"); go("#/settings"); g.click("[data-k=mail] summary"); g.click("#gm"); g.wait_for_timeout(500)
    dom0=g.evaluate("__fs.load()['meta/config'].domains"); gm()
    ck("ผู้ดูแลเปิดรับ Gmail",g.evaluate("__fs.load()['meta/config'].domains")==dom0+["gmail.com"] and g.inner_text("#gm")=="ปิดรับ Gmail"); g.screenshot(path="gm.png")
    signup("gm1","คนใช้จีเมล","gmail.com"); ck("Gmail สมัครได้ แต่ยังรออนุมัติ","รอผู้ดูแลอนุมัติ" in g.inner_text("#view") and g.evaluate("__fs.load()['users/u_gm1'].role")=="pending")
    gm(); ck("ปิดรับ Gmail โดเมนเดิมอยู่ครบ",g.evaluate("__fs.load()['meta/config'].domains")==dom0 and g.inner_text("#gm")=="เปิดรับ Gmail ทุกคน")
    signup("gm2","คนใช้จีเมล","gmail.com"); ck("ปิดแล้ว Gmail สมัครไม่ได้","ยังสมัครไม่ได้" in g.inner_text("#view"))
    g.evaluate("localStorage.removeItem('__c')"); g.goto(U+"#/"); g.reload(); g.wait_for_selector("text=ลืมรหัสผ่าน"); go("#/signup"); ck("หน้าสมัครไม่บังคับอีเมลบริษัท","บริษัท" not in g.inner_text("#view") and "Gmail" in g.inner_text("#view")); g.screenshot(path="su.png")
    # ---------- v1.35 เลื่อนงานก่อนหน้า/ถัดไป ----------
    login("boss"); g.set_viewport_size({"width":390,"height":844})
    for i in (1,2,3): mk(f"งานเลื่อน {i}",fac)
    go("#/"); g.wait_for_timeout(300); g.fill("#q","งานเลื่อน"); g.wait_for_timeout(200)
    ids=g.eval_on_selector_all("#list a.row","l=>l.map(a=>a.getAttribute('href').slice(4))"); pos=lambda: g.inner_text(".step span").replace(" ",""); at=lambda: g.evaluate("location.hash").split("/")[-1]
    g.click("#list a.row >> nth=0"); g.wait_for_selector("article"); ck("เลขงานตามตัวกรอง",len(ids)==3 and pos()=="1/3" and g.is_disabled("[data-go='-1']"))
    g.screenshot(path="step_m.png"); g.click("[data-go='1']"); g.wait_for_timeout(300); ck("ถัดไปตามลำดับในรายการ",at()==ids[1] and pos()=="2/3"); g.screenshot(path="step_m2.png")
    g.click("[data-s=done]"); g.wait_for_timeout(300); ck("ปิดงานแล้วเลขไม่ขยับ",pos()=="2/3")
    g.keyboard.press("ArrowRight"); g.wait_for_timeout(300); ck("ลูกศรไปงานสุดท้าย",at()==ids[2] and pos()=="3/3" and g.is_disabled("[data-go='1']"))
    g.fill("#cx","ร่าง"); g.press("#cx","ArrowLeft"); g.wait_for_timeout(200); ck("พิมพ์อยู่ ลูกศรไม่เปลี่ยนงาน",at()==ids[2]); g.fill("#cx","")
    g.reload(); g.wait_for_selector("article"); ck("โหลดใหม่ยังจำรายการ",pos()=="3/3")
    g.set_viewport_size({"width":320,"height":640}); ck("แถบเลื่อนไม่ล้นจอเล็ก",g.evaluate("document.documentElement.scrollWidth")<=320)
    g.evaluate("scrollTo(0,300)"); g.wait_for_timeout(100); ck("แถบเลื่อนติดใต้หัวแอป",g.evaluate("Math.abs(document.querySelector('.step').getBoundingClientRect().top-document.querySelector('.topbar').getBoundingClientRect().bottom)<2"))
    g.set_viewport_size({"width":1280,"height":800}); g.evaluate("scrollTo(0,0)"); g.screenshot(path="step_pc.png"); g.set_viewport_size({"width":390,"height":844})
    g.go_back(); g.wait_for_selector("#list"); ck("ย้อนกลับครั้งเดียวถึงรายการ",g.evaluate("location.hash") in ("","#/"))
    go("#/t/"+RT); g.wait_for_selector("article"); ck("เปิดจากลิงก์นอกรายการ ไม่มีแถบ",g.locator(".step").count()==0)
    # ---------- v1.36 เลือกงานและส่งออก ----------
    g.set_viewport_size({"width":390,"height":844}); login("boss"); go("#/"); g.wait_for_timeout(200); g.click("#pk")
    nr=g.locator("#list a.row").count(); ck("โหมดเลือก: ยังไม่เลือก ส่งออกไม่ได้",g.is_disabled("#selgo") and f"({nr})" in g.inner_text("#selall"))
    g.click("#list a.row >> nth=0"); g.click("#list a.row >> nth=1"); g.wait_for_timeout(150); ck("แตะการ์ด = เลือก ไม่เปิดงาน",g.inner_text("#seln")=="เลือก 2" and g.locator("#list a.row.sel").count()==2 and "#/t/" not in g.url)
    g.click("#list a.row >> nth=1"); ck("แตะซ้ำ = เอาออก",g.inner_text("#seln")=="เลือก 1")
    g.fill("#q","ซ่อมหลังคา"); g.wait_for_timeout(200); g.click("#selall"); g.fill("#q",""); g.wait_for_timeout(200); k=int(g.inner_text("#seln").split()[1]); ck("เลือกทั้งหมดตามตัวกรอง และที่เลือกไว้คงอยู่",k==2)
    g.click("#selall"); ck("เลือกทั้งหมดที่แสดง",g.inner_text("#seln")==f"เลือก {nr}"); g.screenshot(path="sel.png")
    g.click("#selgo"); g.wait_for_selector("#rgo"); m=g.locator("[data-r]").count(); ck("หน้าส่งออกได้งานที่เลือก ไม่รวมงานลับ",m==nr-1 and "งานที่เลือก" in g.inner_text("#rep"))
    g.evaluate("()=>{navigator.canShare=()=>false}"); g.click("[data-fmt=xls]"); g.click("#rgo"); g.wait_for_selector("#rdl")
    with g.expect_download() as d: g.click("#rdl")
    d.value.save_as("o.xlsx"); import zipfile; z=zipfile.ZipFile("o.xlsx"); import xml.dom.minidom as md
    for n_ in z.namelist(): md.parseString(z.read(n_))
    sh=z.read("xl/worksheets/sheet1.xml").decode(); ck("ไฟล์ Excel ถูกรูปแบบ",z.testzip() is None and sh.count("<row>")==m+1 and "ซ่อมหลังคาโรงจอดรถ" in sh and "งานลับในรายงาน" not in sh)
    g.evaluate("()=>{window.__txt=[];navigator.share=d=>{window.__txt.push(d.text);return Promise.resolve()}}")
    g.click("[data-fmt=line]"); g.click("#rgo"); g.click("[data-send='0']"); g.wait_for_timeout(150); tx=g.evaluate("window.__txt[0]"); ck("ข้อความ LINE มีทุกงานที่เลือก",f"{m} งาน" in tx and f"\n{m}. " in tx and "ซ่อมหลังคา" in tx and "ส่งแล้ว" in g.inner_text("[data-send='0']"))
    g.check("#rfull"); ck("เปลี่ยนตัวเลือกแล้วข้อความเก่าหาย",g.locator(".lpart").count()==0); g.click("#rgo"); ck("ใส่รายละเอียดได้","หลังคารั่วหลายจุด" in g.inner_text("#rout pre >> nth=0")); g.screenshot(path="line.png",full_page=True)
    go("#/"); g.wait_for_timeout(200); g.evaluate("""()=>{const d=JSON.parse(localStorage.getItem('__db'));for(let i=0;i<120;i++)d['tasks/big'+i]={...d['tasks/scope1'],t:'งานจำนวนมาก '+i,d:'รายละเอียด '.repeat(20),ph:[]};localStorage.setItem('__db',JSON.stringify(d))}"""); login("boss"); go("#/"); g.wait_for_timeout(300)
    g.click("#pk"); g.click("#selall"); g.click("#selgo"); g.wait_for_selector("#rgo"); g.click("[data-fmt=line]"); g.check("#rfull"); g.click("#rgo")
    ps=g.locator("#rout pre").all_inner_texts(); ck("ข้อความยาวมากแบ่งหลายส่วน ไม่เกินขีดจำกัด ครบทุกงาน",len(ps)>1 and all(len(x)<=4500 for x in ps) and ps[0].startswith(f"(1/{len(ps)})") and sum(x.count("งานจำนวนมาก") for x in ps)==120)
    g.set_viewport_size({"width":360,"height":740}); ck("หน้าส่งออกไม่ล้นจอ",g.evaluate("document.documentElement.scrollWidth")<=360)
    go("#/"); g.wait_for_timeout(200); ck("แถบเลือกไม่ล้นจอ",g.evaluate("document.documentElement.scrollWidth")<=360); g.click("#pk"); ck("เลิกเลือก กลับเป็นปกติ",g.locator(".selbar").count()==0)
    print("errs",errs); b.close()
finally: srv.kill()
