# Bottle2Cash — เอกสารโครงสร้างสถาปัตยกรรมระบบ (Architectural Specification)

เอกสารฉบับนี้กำหนดโครงสร้างสถาปัตยกรรมซอฟต์แวร์ (Software Architecture), การแบ่งโมดูล (Subsystem Decomposition), สถาปัตยกรรมข้อมูล (Data Architecture & ERD), การควบคุมความปลอดภัยและสิทธิ์การใช้งาน (Security & Access Control), ตลอดจนโครงสร้างการจัดวางหน้าจอ (Information Architecture & Layout Patterns) ของระบบ **Bottle2Cash** โดยมุ่งเน้นความเป็น **Tech-Stack Agnostic** (ไม่ยึดติดกับเทคโนโลยี เฟรมเวิร์ก หรือภาษาโปรแกรมใดโดยเฉพาะ) เพื่อให้ทีมพัฒนาสามารถนำโครงสร้างนี้ไปต่อยอดพัฒนาด้วยเทคโนโลยีที่เหมาะสมในแต่ละแพลตฟอร์มได้อย่างมีมาตรฐาน

---

## 1. ภาพรวมระบบและหลักการเชิงสถาปัตยกรรม (System Overview & Architectural Principles)

### 1.1 วิสัยทัศน์ของระบบ (System Vision)
Bottle2Cash เป็นแพลตฟอร์มส่งเสริมการรีไซเคิลขวดพลาสติก PET และสะสมแต้มแลกสิทธิประโยชน์ในระดับมหาวิทยาลัย โดยมีจุดเชื่อมต่อระหว่าง:
1. **ผู้ใช้/นิสิต (Students):** ตรวจสอบคะแนน เชื่อมต่อตู้ RVM ตรวจสอบประวัติ และแลกคูปองสิทธิประโยชน์
2. **ร้านค้าพันธมิตร (Partner Stores):** สแกนและตรวจสอบคูปองของนิสิต ตัดสิทธิ์ และบันทึกประวัติการรับสิทธิ์
3. **ผู้ดูแลระบบส่วนกลาง (Central Administrators):** กำกับดูแลระบบภาพรวม จัดการเกณฑ์แต้มขวด ควบคุมร้านค้า จัดการนิสิต และตรวจสอบรายงานธุรกรรม
4. **เครื่องรับคืนขวดอัตโนมัติ (Reverse Vending Machine - RVM):** ตรวจสอบประเภทและสภาพขวด PET ด้วยระบบปัญญาประดิษฐ์ (AI Sorter) และส่งข้อมูลธุรกรรมแบบเรียลไทม์

### 1.2 หลักการเชิงสถาปัตยกรรม (Core Architectural Principles)
- **Tech-Stack Agnostic:** โครงสร้างและตรรกะระบบถูกออกแบบเป็นอิสระ สามารถนำไปพัฒนาต่อด้วย Frontend (React, Vue, Svelte, Angular, Flutter, Vanilla JS), Backend (Node.js, Go, Python, Java, .NET) และ Database (PostgreSQL, MySQL, MongoDB, Firebase) ได้อย่างไร้รอยต่อ
- **Separation of Concerns (SoC):** แยกขอบเขตการทำงานระหว่างฝั่งนิสิต ฝั่งร้านค้า และฝั่งผู้ดูแลระบบออกจากกันอย่างเด็ดขาด ทั้งในแง่หน้าจอ ทางเข้าสู่ระบบ และการตรวจสอบสิทธิ์
- **Idempotency & Concurrency Safety:** ทุกการทำธุรกรรมแต้มและการตัดสิทธิ์คูปองต้องมีกลไกป้องกันการทำรายการซ้ำ (Double Submission) และป้องกัน Race Condition
- **Atomic Operations:** การตัดสิทธิ์คูปองต้องทำแบบอะตอมมิก (ตรวจสอบสถานะล่าสุดและเปลี่ยนสถานะพร้อมบันทึกประวัติในทรานแซกชันเดียวกัน)
- **Role-Based Access Control (RBAC):** มีระบบ Guard ตรวจสอบสิทธิ์และบทบาทที่ระดับเอนทิตีบัญชีจริง ไม่ตรวจสอบจากรูปแบบชื่อผู้ใช้

---

## 2. สถาปัตยกรรมระบบโดยรวม (High-Level System Architecture)

### 2.1 แผนภาพบริบทของระบบ (C4 System Context Diagram)

```mermaid
flowchart TD
    subgraph Users ["กลุ่มผู้ใช้งานระบบ"]
        Student["นิสิต / ผู้ใช้งานทั่วไป<br>(Student User)"]
        StoreStaff["พนักงานร้านค้าพันธมิตร<br>(Store Staff)"]
        Admin["ผู้ดูแลระบบส่วนกลาง<br>(Central Admin)"]
    end

    subgraph Hardware ["ฮาร์ดแวร์ภายนอก"]
        RVM["เครื่องรับคืนขวดอัตโนมัติ<br>(RVM with AI Vision)"]
    end

    subgraph Bottle2CashPlatform ["ระบบ Bottle2Cash Platform"]
        Gateway["API Gateway / Routing Layer"]
        StudentModule["โมดูลระบบนิสิต<br>(Student Subsystem)"]
        StoreModule["โมดูลร้านค้าพันธมิตร<br>(Partner Store Subsystem)"]
        AdminModule["โมดูลผู้ดูแลระบบ<br>(Admin Subsystem)"]
        RVMModule["โมดูลเชื่อมต่อเครื่อง RVM<br>(Machine Integration Subsystem)"]
        CoreDB[("ฐานข้อมูลหลักระบบ<br>(Central Database)")]
    end

    Student -->|สแกนเชื่อมต่อตู้, ดูคะแนน, แลกคูปอง| Gateway
    StoreStaff -->|สแกนและตรวจสอบคูปอง, ตัดสิทธิ์| Gateway
    Admin -->|จัดการเกณฑ์แต้ม, ร้านค้า, รายงาน| Gateway
    RVM -->|ส่งผลตรวจขวด PET, นับแต้ม| Gateway

    Gateway --> StudentModule
    Gateway --> StoreModule
    Gateway --> AdminModule
    Gateway --> RVMModule

    StudentModule --> CoreDB
    StoreModule --> CoreDB
    AdminModule --> CoreDB
    RVMModule --> CoreDB
```

---

### 2.2 การแบ่งแยกขอบเขตโดเมน (Bounded Contexts)

```mermaid
classDiagram
    class StudentDomain {
        +Authentication & Profile
        +Point Balance & Trends
        +Machine Connection Session
        +Recycle Activity History
        +Reward Claiming & QR Vault
    }

    class StoreDomain {
        +Store Account & Role Verification
        +Live Camera QR Reader
        +5-Status Coupon Validation
        +Double-Redemption Lock
        +Store History Ledger
    }

    class MachineDomain {
        +Machine Handshake & Pairing
        +AI Bottle Inspection (PET Only)
        +Point Calculation Dispatcher
        +Telemetry & Status Monitoring
    }

    class AdministrationDomain {
        +RBAC & Security Guard
        +System Analytics (7-day, Donut)
        +PET Criteria & CO2 Factors (B-01..03)
        +Student Registry Governance
        +Partner Store Lifecycle
        +Coupon Catalog Management
        +Audit & Transaction Reports
    }

    StudentDomain --> MachineDomain : เชื่อมต่อและสะสมแต้ม
    StudentDomain --> StoreDomain : นำคูปองไปใช้สิทธิ์
    AdministrationDomain ..> StudentDomain : กำกับดูแล
    AdministrationDomain ..> StoreDomain : ควบคุมบัญชีร้าน
    AdministrationDomain ..> MachineDomain : ตั้งค่าเกณฑ์แต้ม
```

---

## 3. สถาปัตยกรรมระดับโมดูล (Subsystem & Module Architecture)

### 3.1 โมดูลระบบนิสิต (Student Subsystem)
โมดูลสำหรับนิสิตเน้นการเข้าถึงง่าย ชัดเจน และไม่ซับซ้อน:
1. **โมดูลการยืนยันตัวตนและโปรไฟล์ (Identity & Profile):**
   - เข้าสู่ระบบและสมัครสมาชิกด้วยบัญชีนิสิต
   - แก้ไขโปรไฟล์: อนุญาตให้แก้ไขได้เฉพาะ "ชื่อ" เท่านั้น ข้อมูลรหัสนิสิตและสถานะบัญชีเป็นแบบอ่านอย่างเดียว (Read-Only)
   - ระบบเปลี่ยนรหัสผ่านแยกเป็นขั้นตอนเฉพาะพร้อมระบบยืนยัน
2. **โมดูลแดชบอร์ดภาพรวม (Student Dashboard):**
   - รวมยอดคะแนนสะสม จำนวนขวดที่รีไซเคิลรวม และปริมาณการลด CO₂
   - กราฟแนวโน้มการรีไซเคิล 7 วันย้อนหลัง
   - รายการธุรกรรมล่าสุด 3 รายการ พร้อมลิงก์ไปหน้าประวัติ
3. **โมดูลเชื่อมต่อเครื่องรีไซเคิล (Machine Connection Engine):**
   - เปิดสตรีมวิดีโอจากกล้องจริงของอุปกรณ์ พร้อมช่องเล็งสแกน (Viewfinder Reticle) สีเขียวและลำแสงเลเซอร์
   - รองรับปุ่มถ่ายภาพเพื่อเชื่อมต่อระบบทันทีโดยไม่ต้องพึ่งพาเซิร์ฟเวอร์ภายนอก
   - จัดการสถานะการเชื่อมต่อ (State Machine): `Idle` → `Scanning` → `Connected` → `Disconnected`
   - ปราศจากช่องกรอกรหัสตู้ด้วยตนเองตามข้อกำหนดด้านความปลอดภัย
4. **โมดูลประวัติการรีไซเคิล (Recycle History):**
   - แสดงตารางประวัติ วันเวลา รหัสตู้ RVM จำนวนขวด แต้มที่ได้รับ และผลตรวจ AI
   - แสดงสถานะกรณีไม่มีข้อมูล (Empty State) ด้วยไอคอน `Clock3`
5. **โมดูลคลังคูปองและรางวัล (Rewards & Coupon Vault):**
   - รายการรางวัลที่สามารถใช้แต้มแลกได้ พร้อมหน้าต่างยืนยันก่อนตัดแต้ม
   - คลังคูปองที่ถือครอง (Owned Coupons) แสดงบัตรคูปองและปุ่ม "แสดง QR Code สำหรับสแกน" เพื่อสร้างภาพคิวอาร์โค้ดจริงสำหรับนำไปสแกนหน้าร้าน

---

### 3.2 โมดูลระบบร้านค้าพันธมิตร (Partner Store Subsystem)
โมดูลสำหรับร้านค้าพันธมิตรเน้นความสะดวกรวดเร็ว แม่นยำ และปลอดภัย:
1. **โมดูลความปลอดภัยและทางเข้าสู่ระบบร้านค้า (Store Auth Guard):**
   - หน้าเข้าสู่ระบบเป็นหน้าเดี่ยวเฉพาะ ไม่ระบุข้อความว่าสำหรับร้านค้า ไม่มีตัวเลือกประเภทผู้ใช้ ไม่มีปุ่มสลับบทบาท
   - มีเฉพาะช่องชื่อผู้ใช้และรหัสผ่าน พร้อมปุ่มเข้าสู่ระบบ
   - การตรวจสอบสิทธิ์อ้างอิงบัญชีและบทบาทร้านค้าจริง (`role === 'store'`) และสถานะต้องเป็น `active`
   - เมื่อสำเร็จ นำทางไปยังหน้าหลักร้านค้าอัตโนมัติ
2. **โมดูลสแกนคิวอาร์โค้ดจากกล้อง (Live Optical QR Engine):**
   - เปิดกล้องวิดีโอสดตรวจพบคิวอาร์โค้ดคูปองจากหน้าจอนิสิตแบบเรียลไทม์
   - รองรับการกรอกรหัสคูปองด้วยตนเองผ่านช่องค้นหา
3. **ระบบตรวจสอบคูปอง 5 สถานะ (5-Tier Coupon Validation Engine):**
   - สถานะที่ 1: **คูปองถูกต้องและพร้อมใช้งาน** → แสดงรายละเอียดสิทธิประโยชน์ รหัสนิสิต และแสดงปุ่ม "ยืนยันการใช้สิทธิ์" สีเขียว
   - สถานะที่ 2: **คูปองถูกใช้แล้ว** → แสดงการแจ้งเตือนสีส้ม ระบุวันเวลาและร้านที่ใช้ ไม่อนุญาตให้กดยืนยันซ้ำ
   - สถานะที่ 3: **คูปองหมดอายุ** → แสดงการแจ้งเตือนสีแดง ระบุวันหมดอายุ
   - สถานะที่ 4: **ไม่พบรหัสคูปอง** → แสดงการแจ้งเตือนสีแดง แจ้งว่าไม่พบรหัสในระบบ
   - สถานะที่ 5: **คูปองไม่ใช่ของร้านค้านี้** → ตรวจสอบว่าคูปองเป็นของร้านนั้นจริง ร้านค้า A ไม่สามารถใช้คูปองของร้านค้า B ได้ แม้รหัสจะถูกต้อง
4. **กลไกป้องกันการใช้คูปองซ้ำ (Anti-Double-Redemption & Concurrency Control):**
   - ตรวจสอบสถานะแบบ Real-time Atomic Check ก่อนบันทึก
   - ปิดการทำงานของปุ่ม (`disabled = true`) ทันทีที่กด พร้อมแสดงสถานะกำลังประมวลผล เพื่อป้องกันการกดยืนยันซ้ำ (Double Submission)
   - ป้องกันการกดยืนยันพร้อมกันหลายเครื่องด้วยกลไก Lock/Mutex
5. **โมดูลบันทึกประวัติการรับสิทธิ์หน้าร้าน (Store History Ledger):**
   - ตารางประวัติ 5 คอลัมน์: วันเวลา, รหัสคูปอง, สิทธิประโยชน์, รหัสนิสิต, ผลการตรวจสอบ
   - เริ่มต้นด้วยกรณีไม่มีข้อมูล (Empty State) พร้อมไอคอน `Inbox` และป้ายแสดงยอด "ยืนยันแล้ว 0 รายการ"

---

### 3.3 โมดูลระบบผู้ดูแลระบบส่วนกลาง (Central Admin Subsystem)
โมดูลสำหรับเจ้าหน้าที่ในการกำกับดูแลระบบภาพรวม:
1. **ระบบคัดกรองสิทธิ์ระดับผู้ดูแล (Admin Role Guard):**
   - แยกพื้นที่และแถบเมนูออกจากฝั่งนิสิตอย่างสมบูรณ์
   - ตรวจสอบบทบาทผู้ดูแลระบบ (`role === 'admin'`) ก่อนเข้าถึงทุกหน้าจอ
2. **โมดูลภาพรวมสถิติและตัวชี้วัด (Analytics & Aggregation Engine):**
   - การ์ดสรุป 3 ใบ: ขวดที่รับคืนรวม, คะแนนที่เกิดขึ้นสะสม, ปริมาณ CO₂ ลดลง
   - กราฟเส้นแนวโน้ม 7 วันย้อนหลัง พร้อมตัวเลือกช่วงเวลา
   - กราฟวงแหวนสัดส่วนประเภทขวดและผลการตรวจจับ พร้อมรายการแจกแจง 2 คอลัมน์:
     - คอลัมน์ซ้าย: PET เล็ก 600ml, วัสดุไม่ใช่ PET (กลุ่มไม่ผ่านเกณฑ์)
     - คอลัมน์ขวา: PET ใหญ่ 1500ml, ขวดเสียรูป/บุบ (กลุ่มไม่ผ่านเกณฑ์)
   - ตารางธุรกรรมล่าสุด 7 คอลัมน์
3. **โมดูลจัดการประเภทขวดและเกณฑ์แต้ม (Bottle Criteria Governance):**
   - รองรับเฉพาะขวด PET ใสที่ไม่บุบ/ไม่เสียรูป (B-01, B-02, B-03)
   - หน้าต่างปรับปรุงอัตราคะแนนและค่าสัมประสิทธิ์การลด CO₂
4. **โมดูลจัดการนิสิต (Student Registry Governance):**
   - ตารางรายชื่อนิสิต คะแนน ยอดขวด วันที่สมัคร พร้อมหมายเหตุกำกับข้อมูลจำลอง
   - หน้าต่างยืนยันความปลอดภัยก่อนการลบบัญชี
5. **โมดูลจัดการร้านค้าพันธมิตร (Store Partner Governance):**
   - ตารางร้านค้า สถานะเปิด/ปิดบริการ ปุ่มสลับสถานะ และปุ่มลบ
   - หน้าต่างเพิ่มร้านค้าใหม่ (กำหนดชื่อ, หมวดหมู่, บัญชีผู้ใช้, รหัสผ่านเริ่มต้น)
   - เริ่มต้นแสดงตารางว่าง (Empty State) ตามข้อกำหนด
6. **โมดูลจัดการคูปองและสิทธิประโยชน์ (Coupon Governance):**
   - จัดการรายการคูปอง ร้านค้าที่รับ เงื่อนไขแต้ม และระยะเวลาใช้งาน
   - เริ่มต้นแสดงกรณีไม่มีข้อมูลพร้อมไอคอน `Ticket`
7. **โมดูลบันทึกรายงานธุรกรรม (Central Transaction & Audit Reports):**
   - แถบตัวกรอง 4 มิติ: คำค้นหา, ตู้ RVM, ประเภทธุรกรรม, ช่วงเวลา
   - รองรับการส่งออกข้อมูลรายงาน (Export Data) สำหรับงานวิเคราะห์ต่อ

---

### 3.4 โมดูลเชื่อมต่อตู้ RVM (Machine Integration Interface)
1. **โปรโตคอลการเชื่อมต่อ (Pairing Protocol):**
   - เครื่อง RVM แสดง Session Token หรือ Dynamic QR Code บนหน้าจอ
   - เมื่อนิสิตสแกนหรือเชื่อมต่อ ระบบจับคู่บัญชีผู้ใช้กับตู้ RVM นั้น
2. **การประมวลผลผลการตรวจจับ AI (AI Event Processor):**
   - ตรวจสอบผ่านเกณฑ์: ขวด PET ใสสภาพสมบูรณ์ → คำนวณแต้มและค่า CO₂ สะสม
   - ตรวจสอบไม่ผ่านเกณฑ์: วัสดุไม่ใช่ PET หรือขวดบุบเสียรูป → ปฏิเสธการรับขวด คืนขวดที่ช่องรับ และบันทึกผลลงรายงานโดยไม่เพิ่มแต้ม
3. **การส่งมอบแต้มแบบอะตอมมิก (Atomic Credit Dispatcher):**
   - ปรับปรุงคะแนนคงเหลือของนิสิตพร้อมบันทึกประวัติธุรกรรมในเวลาเดียวกัน

---

## 4. การออกแบบสถาปัตยกรรมข้อมูล (Data Architecture & ERD)

### 4.1 แผนภาพความสัมพันธ์ของข้อมูล (Entity-Relationship Diagram)

```mermaid
erDiagram
    USER ||--o{ CLAIMED_COUPON : "ถือครอง"
    USER ||--o{ TRANSACTION : "ทำรายการ"
    STORE ||--o{ COUPON : "สร้างสิทธิประโยชน์"
    STORE ||--o{ STORE_REDEMPTION : "บันทึกการใช้สิทธิ์"
    COUPON ||--o{ CLAIMED_COUPON : "ถูกแลกเป็น"
    CLAIMED_COUPON ||--o| STORE_REDEMPTION : "ถูกนำไปตัดสิทธิ์"
    MACHINE ||--o{ TRANSACTION : "เกิดขึ้นที่"
    BOTTLE_TYPE ||--o{ TRANSACTION : "จำแนกประเภท"
    TRANSACTION ||--o{ AUDIT_LOG : "บันทึกประวัติ"

    USER {
        string id PK "รหัสประจำตัวผู้ใช้ (UUID/ID)"
        string username UK "ชื่อบัญชีผู้ใช้"
        string password_hash "รหัสผ่านแฮชความปลอดภัย"
        string role "บทบาท: student | store | admin"
        string name "ชื่อ-นามสกุล หรือชื่อผู้ดูแล"
        string student_id "รหัสนิสิต (เฉพาะบทบาท student)"
        string status "สถานะบัญชี: active | suspended"
        datetime created_at "วันที่สมัครสมาชิก"
    }

    STORE {
        string id PK "รหัสร้านค้า เช่น S-01"
        string name "ชื่อร้านค้าพันธมิตร"
        string category "หมวดหมู่ เช่น เครื่องดื่ม, อาหาร"
        string username UK "ชื่อบัญชีสำหรับเข้าสู่ระบบ"
        string handle "ชื่อแสดง เช่น @shopict"
        string status "สถานะ: active | suspended"
        datetime created_at "วันที่เข้าร่วมโครงการ"
    }

    BOTTLE_TYPE {
        string id PK "รหัสเกณฑ์ขวด เช่น B-01"
        string name "ชื่อประเภทขวดและขนาด"
        int points "แต้มที่ได้รับต่อขวด"
        float co2_offset "ค่าการลด CO2 (กก./ขวด)"
        string status "สถานะ: active | inactive"
    }

    MACHINE {
        string id PK "รหัสตู้ RVM เช่น RVM-01"
        string name "ชื่อเรียกตู้รีไซเคิล"
        string location "สถานที่ตั้ง เช่น อาคาร ICT"
        string status "สถานะการทำงาน: online | maintenance"
        datetime last_ping "เวลาเชื่อมต่อล่าสุด"
    }

    TRANSACTION {
        string id PK "รหัสธุรกรรม เช่น TX-9021"
        string user_id FK "รหัสผู้ใช้นิสิต"
        string machine_id FK "รหัสตู้ RVM"
        string bottle_type_id FK "รหัสประเภทขวด"
        int points_earned "คะแนนที่ได้รับ"
        float co2_reduced "ปริมาณ CO2 ที่ลดได้"
        string ai_check_result "ผลตรวจ AI: ผ่าน | ไม่ผ่าน"
        string reject_reason "เหตุผลกรณีไม่ผ่าน"
        datetime created_at "วันเวลาที่ทำรายการ"
    }

    COUPON {
        string id PK "รหัสแม่แบบคูปอง เช่น CP-01"
        string title "ชื่อสิทธิประโยชน์"
        string store_id FK "รหัสร้านค้าเจ้าของสิทธิประโยชน์"
        int points_cost "แต้มที่ต้องใช้แลก"
        string terms "เงื่อนไขการใช้งาน"
        date valid_until "วันหมดเขตการแลก"
        string status "สถานะ: active | paused | expired"
    }

    CLAIMED_COUPON {
        string id PK "รหัสคูปองเฉพาะ เช่น UP-ABC12345"
        string coupon_id FK "รหัสแม่แบบคูปอง"
        string user_id FK "รหัสนิสิตผู้ถือครอง"
        string store_id FK "รหัสร้านค้าที่สามารถใช้ได้"
        datetime claimed_at "วันเวลาที่แลกรับ"
        date expiry_date "วันหมดอายุการใช้งาน"
        string status "สถานะ: active | used | expired"
        datetime redeemed_at "วันเวลาที่ใช้สิทธิ์"
        string redeemed_store_id FK "ร้านค้าที่นำไปใช้สิทธิ์จริง"
    }

    STORE_REDEMPTION {
        string id PK "รหัสการรับสิทธิ์ เช่น RC-0001"
        string store_id FK "รหัสร้านค้าผู้ตัดสิทธิ์"
        string claimed_coupon_id FK "รหัสคูปองที่นำมาใช้"
        string user_id FK "รหัสนิสิตผู้รับสิทธิ์"
        string verification_result "ผลการตรวจ: ผ่านการตรวจสอบ"
        datetime verified_at "วันเวลาที่กดยืนยัน"
    }

    AUDIT_LOG {
        string id PK "รหัสบันทึกตรวจสอบ"
        string event_type "ประเภทเหตุการณ์ เช่น RECYCLE, REDEEM, POINT_ADJUST"
        string actor_id "รหัสผู้กระทำ"
        string actor_role "บทบาทผู้กระทำ"
        string details "รายละเอียดหรือเพย์โหลดของธุรกรรม"
        datetime timestamp "วันเวลาที่เกิดเหตุการณ์"
    }
```

---

## 5. สถาปัตยกรรมความปลอดภัยและการควบคุมสถานะ (Security & State Architecture)

### 5.1 ตารางกำหนดสิทธิ์ตามบทบาท (RBAC Permission Matrix)

| สิทธิ์การใช้งาน (Capability) | นิสิต (Student) | ร้านค้า (Store) | ผู้ดูแลระบบ (Admin) |
|---|:---:|:---:|:---:|
| เข้าสู่ระบบและจัดการโปรไฟล์ส่วนตัว | อนุญาต | อนุญาต | อนุญาต |
| แก้ไขชื่อโปรไฟล์ | อนุญาต (เฉพาะชื่อ) | ไม่อนุญาต | ไม่อนุญาต |
| ดูคะแนนและแนวโน้มการรีไซเคิลส่วนตัว | อนุญาต | ไม่อนุญาต | ไม่อนุญาต |
| สแกนเชื่อมต่อตู้ RVM เพื่อสะสมแต้ม | อนุญาต | ไม่อนุญาต | ไม่อนุญาต |
| แลกแต้มเป็นคูปองสิทธิประโยชน์ | อนุญาต | ไม่อนุญาต | ไม่อนุญาต |
| สร้างภาพ QR Code คูปองเพื่อแสดงหน้าร้าน | อนุญาต | ไม่อนุญาต | ไม่อนุญาต |
| เข้าสู่ระบบสแกนคูปองร้านค้า | ไม่อนุญาต | อนุญาต | ไม่อนุญาต |
| ตรวจสอบคูปองและตัดสิทธิ์การใช้งาน | ไม่อนุญาต | อนุญาต | ไม่อนุญาต |
| ดูประวัติการรับสิทธิ์เฉพาะร้านตนเอง | ไม่อนุญาต | อนุญาต | ไม่อนุญาต |
| ดูแดชบอร์ดภาพรวมและสถิติทั้งระบบ | ไม่อนุญาต | ไม่อนุญาต | อนุญาต |
| จัดการประเภทขวดและเกณฑ์แต้ม/CO₂ | ไม่อนุญาต | ไม่อนุญาต | อนุญาต |
| จัดการรายชื่อนิสิต (ลบบัญชีนิสิต) | ไม่อนุญาต | ไม่อนุญาต | อนุญาต |
| เพิ่ม/ลบ/เปิด/ปิดบัญชีร้านค้าพันธมิตร | ไม่อนุญาต | ไม่อนุญาต | อนุญาต |
| สร้าง/แก้ไข/ลบคูปองสิทธิประโยชน์ | ไม่อนุญาต | ไม่อนุญาต | อนุญาต |
| ตรวจสอบรายงานธุรกรรมและส่งออกข้อมูล | ไม่อนุญาต | ไม่อนุญาต | อนุญาต |

---

### 5.2 แผนภาพสถานะของคูปอง (Coupon Life-Cycle State Machine)

```mermaid
stateDiagram-v2
    [*] --> InCatalog : ผู้ดูแลระบบสร้างคูปองแม่แบบ (Coupon Master)
    InCatalog --> Claimed : นิสิตใช้แต้มแลกรับสิทธิ์
    
    state Claimed {
        [*] --> Active : บันทึกลงกระเป๋าคูปอง (Status: Active)
        Active --> CheckedValid : ร้านค้าสแกน / กรอกรหัส และผ่านเกณฑ์ทั้ง 5 ข้อ
        CheckedValid --> Used : ร้านค้ายืนยันตัดสิทธิ์ (Status: Used)
        Active --> Expired : เกินกำหนดวันหมดอายุ (Status: Expired)
    }

    state InspectionOutcome {
        CheckedValid : 1. คูปองถูกต้องและพร้อมใช้งาน
        AlreadyUsed : 2. คูปองถูกใช้แล้ว (ไม่อนุญาตให้กดยืนยัน)
        ExpiredAlert : 3. คูปองหมดอายุ (ไม่อนุญาตให้กดยืนยัน)
        NotFound : 4. ไม่พบรหัสคูปอง (ไม่อนุญาตให้กดยืนยัน)
        StoreMismatch : 5. คูปองไม่ใช่ของร้านค้านี้ (ไม่อนุญาตให้กดยืนยัน)
    }

    Used --> [*] : บันทึกประวัติร้านค้าและรายงานส่วนกลาง
    Expired --> [*]
```

---

### 5.3 กลไกการตัดสิทธิ์แบบอะตอมมิกและป้องกันการทำรายการซ้ำ (Concurrency & Anti-Double-Redemption Workflow)

```mermaid
sequenceDiagram
    autonumber
    actor Staff as พนักงานร้านค้า
    participant UI as หน้าร้านค้า (Store UI)
    participant Validator as เครื่องมือตรวจสอบ (Validation Engine)
    participant StoreDB as ฐานข้อมูลคูปอง (Coupon Storage)
    participant ReportDB as บันทึกรายงานกลาง (Central Reports)

    Staff->>UI: กรอกรหัส หรือสแกนกล้องคิวอาร์โค้ด
    UI->>Validator: ส่งรหัสคูปอง + รหัสร้านค้าปัจจุบัน (Store ID)
    Validator->>StoreDB: ดึงข้อมูลคูปองแบบ Real-time
    alt ไม่พบข้อมูลคูปอง
        Validator-->>UI: สถานะ: ไม่พบรหัสคูปอง
    else รหัสร้านค้าไม่ตรงกับคูปอง
        Validator-->>UI: สถานะ: คูปองไม่ใช่ของร้านค้านี้
    else คูปองมีสถานะ used
        Validator-->>UI: สถานะ: คูปองถูกใช้แล้ว (ระบุวันเวลาและร้านที่ใช้)
    else คูปองมีสถานะ expired
        Validator-->>UI: สถานะ: คูปองหมดอายุ
    else ข้อมูลถูกต้องครบถ้วน
        Validator-->>UI: สถานะ: คูปองถูกต้องและพร้อมใช้งาน
        Staff->>UI: กดปุ่ม "ยืนยันการใช้สิทธิ์"
        Note over UI: ปิดการทำงานของปุ่มทันที (disabled = true)<br>ป้องกัน Double-Click
        UI->>Validator: ร้องขอตัดสิทธิ์ (พร้อม Lock Key / Atomic Check)
        Validator->>StoreDB: ตรวจสอบสถานะซ้ำอีกครั้ง (Re-check Status == active)
        alt คูปองถูกตัดสิทธิ์จากเครื่องอื่นไปแล้วในเสี้ยววินาที
            Validator-->>UI: แจ้งเตือนข้อผิดพลาด: คูปองนี้เพิ่งถูกใช้งานไปแล้ว
        else สถานะยังคงเป็น active
            Validator->>StoreDB: เปลี่ยนสถานะเป็น used + บันทึกเวลาและร้านค้า
            Validator->>ReportDB: บันทึกประวัติธุรกรรมใช้สิทธิ์หน้าร้าน
            Validator-->>UI: ยืนยันสำเร็จ (Success)
            UI-->>Staff: แสดงข้อความสำเร็จ + เพิ่มแถวในตารางประวัติ
        end
    end
```

---

## 6. สถาปัตยกรรมสารสนเทศและโครงสร้างการจัดวางหน้าจอ (Information Architecture & Layout Hierarchy)

### 6.1 แผนผังโครงสร้างเว็บไซต์และเส้นทางนำทาง (Sitemap & Navigation Hierarchy)

```mermaid
graph TD
    Root["Bottle2Cash Root"]

    subgraph StudentPortal ["1. ส่วนงานนิสิต (Student Portal)"]
        S_Login["index.html<br>(เข้าสู่ระบบ / สมัครสมาชิก)"]
        S_Reg["register.html<br>(สมัครสมาชิกเดี่ยว)"]
        S_Dash["dashboard.html<br>(หน้าหลักนิสิต: กราฟ 7 วัน, แต้ม, สรุป)"]
        S_Conn["connect.html<br>(เชื่อมต่อตู้รีไซเคิลด้วยกล้องจริง)"]
        S_Hist["history.html<br>(ประวัติการรีไซเคิล & AI Check)"]
        S_Rew["rewards.html<br>(แลกของรางวัล & คลังคูปองพร้อม QR)"]
        S_Prof["profile.html<br>(โปรไฟล์: แก้ไขได้เฉพาะชื่อ, เปลี่ยนรหัส)"]
    end

    subgraph StorePortal ["2. ส่วนงานร้านค้าพันธมิตร (Partner Store Portal)"]
        ST_Login["store-login.html<br>(เข้าสู่ระบบร้านค้า: 9 ข้อกำหนด)"]
        ST_Main["store.html<br>(หน้าหลัก: สแกนกล้อง, ตรวจ 5 สถานะ, ประวัติร้าน)"]
    end

    subgraph AdminPortal ["3. ส่วนงานผู้ดูแลระบบส่วนกลาง (Central Admin Portal)"]
        AD_Login["admin-login.html<br>(เข้าสู่ระบบผู้ดูแล: ตรวจสิทธิ์แอดมิน)"]
        AD_Dash["admin-dashboard.html<br>(ภาพรวมระบบ: กราฟ 7 วัน, โดนัทขวด)"]
        AD_Bot["admin-bottles.html<br>(จัดการประเภทขวด: B-01..03, เกณฑ์แต้ม)"]
        AD_Stu["admin-students.html<br>(จัดการนิสิต: ข้อมูลจำลอง, ลบบัญชี)"]
        AD_Sto["admin-stores.html<br>(จัดการร้านค้า: เปิด/ปิดบริการ, เพิ่มร้าน)"]
        AD_Cpn["admin-coupons.html<br>(จัดการคูปอง: ควบคุมสิทธิ์แลก)"]
        AD_Rep["admin-reports.html<br>(บันทึกรายงาน: ตัวกรอง 4 มิติ, ส่งออก)"]
    end

    Root --> S_Login
    S_Login -.->|ลิงก์สลับ| ST_Login
    S_Login -.->|ลิงก์สลับ| AD_Login

    S_Login -->|เข้าสู่ระบบสำเร็จ| S_Dash
    S_Dash --> S_Conn
    S_Dash --> S_Hist
    S_Dash --> S_Rew
    S_Dash --> S_Prof

    ST_Login -->|เข้าสู่ระบบสำเร็จ| ST_Main

    AD_Login -->|เข้าสู่ระบบสำเร็จ| AD_Dash
    AD_Dash --> AD_Bot
    AD_Dash --> AD_Stu
    AD_Dash --> AD_Sto
    AD_Dash --> AD_Cpn
    AD_Dash --> AD_Rep
```

---

### 6.2 มาตรฐานรูปแบบโครงสร้างการจัดวางหน้าจอ (Layout Patterns)

#### รูปแบบที่ 1: Split-Sidebar Navigation Layout (สำหรับระบบนิสิตและระบบผู้ดูแลระบบ)
ใช้โครงสร้างแบ่งซ้าย-ขวาอย่างชัดเจนเพื่อรองรับข้อมูลที่มีความซับซ้อน:
- **แถบเมนูด้านซ้าย (Fixed Sidebar):** กว้างคงที่ประมาณ `224px` ประกอบด้วย:
  - ส่วนบน: โลโก้โครงการ, ชื่อระบบ และคำอธิบาย
  - ส่วนกลาง: รายการเมนูหลักพร้อมไอคอน Lucide และป้ายกำกับภาษาไทย
    - แถบเมนูด้านซ้ายของนิสิต (5 เมนู): หน้าหลัก (`home`), เชื่อมต่อตู้ (`qr-code`), ประวัติ (`history`), แลกรางวัล & คูปอง (`gift`), โปรไฟล์ (`user-round`)
    - แถบเมนูด้านซ้ายของผู้ดูแลระบบ (6 เมนู): ภาพรวมระบบ (`layout-grid`), ประเภทขวด & แต้ม (`tag`), จัดการนิสิต (`users`), จัดการร้านค้า (`store`), จัดการคูปอง (`ticket`), บันทึกรายงาน (`file-text`)
  - ส่วนล่าง: การ์ดโปรไฟล์ผู้ใช้ พร้อมปุ่มออกจากระบบ (`log-out`)
- **พื้นที่เนื้อหาหลัก (Main Content Area):** จัดวางแบบ Responsive Grid พร้อม Header ด้านบนและเนื้อหาการ์ดข้อมูลสีขาว

#### รูปแบบที่ 2: Centered Stacked-Card Layout (สำหรับระบบร้านค้าพันธมิตร)
ใช้โครงสร้างการ์ดเรียงซ้อนแนวตั้งกึ่งกลางหน้าจอ (ไม่มี Sidebar) เพื่อให้พนักงานร้านค้าใช้งานได้สะดวกบนแท็บเล็ตหรือหน้าจอเคาน์เตอร์:
- ความกว้างคอนเทนเนอร์สูงสุด `980px` กึ่งกลางหน้าจอ
- การ์ดที่ 1 (Header Card): แสดงโลโก้, ป้ายประเภทระบบ, ป้ายชื่อร้านค้า, ชื่อระบบตรวจสอบคูปอง, และปุ่มออกจากระบบ
- การ์ดที่ 2 (Action Card): ส่วนสแกนคิวอาร์โค้ดด้วยกล้อง พร้อมปุ่มเปิดกล้อง
- การ์ดที่ 3 (Input & Result Card): ช่องกรอกรหัสค้นหาคูปอง และกล่องผลการตรวจสอบคูปอง 5 สถานะ
- การ์ดที่ 4 (History Card): ตารางประวัติการรับสิทธิ์ 5 คอลัมน์ พร้อมตัวนับจำนวนรายการ

#### รูปแบบที่ 3: Centered Focused-Card Layout (สำหรับหน้าเข้าสู่ระบบ)
ใช้โครงสร้างการ์ดเดี่ยวกึ่งกลางหน้าจอทั้งแนวตั้งและแนวนอน:
- พื้นหลังโทนสว่างสบายตา (`#F7FAF8`)
- การ์ดสีขาวขอบมน ความกว้างประมาณ `400–440px`
- โครงสร้าง: โลโก้ → หัวข้อหน้า → ฟอร์มกรอกข้อมูล → ปุ่มคำสั่งหลักสีเขียว → ลิงก์สลับหน้า

---

### 6.3 ระบบเลเยอร์และหน้าต่างป๊อปอัป (Modal & Layering Hierarchy)

| ลำดับชั้น (Layer) | ค่า Z-Index | การใช้งาน |
|---|---|---|
| **Base Content** | `z-index: 1` | พื้นหลัง การ์ดข้อมูล ตาราง กราฟ |
| **Sticky Header / Topbar** | `z-index: 100` | แถบเมนูด้านบนบนหน้าจอมือถือ |
| **Sidebar Navigation** | `z-index: 200` | แถบเมนูด้านซ้ายบนหน้าจอคอมพิวเตอร์และเมนูเปิดปิดบนมือถือ |
| **Modal Overlay Backdrop** | `z-index: 1000` | ฉากหลังสีดำโปร่งแสง (`rgba(15, 23, 42, 0.6)`) พร้อม `backdrop-filter: blur(4px)` |
| **Modal Dialog Card** | `z-index: 1001` | หน้าต่างป๊อปอัป (สแกนกล้อง, ยืนยันการแลก, ยืนยันการลบ, แสดง QR) |
| **Toast / Alert Notification** | `z-index: 2000` | ป้ายข้อความแจ้งเตือนผลการทำรายการชั่วคราว |

---

## 7. แนวทางการออกแบบสัญญาเชื่อมต่อ API (Tech-Stack Agnostic API Guidelines)

เพื่อให้ทีมพัฒนาสามารถนำโครงสร้างนี้ไปสร้าง RESTful API หรือ GraphQL Service ได้ทันที จึงกำหนดชุดปลายทางมาตรฐาน (API Endpoints) ดังนี้:

### 7.1 หมวดหมู่นิสิตและบัญชี (Authentication & Student Endpoints)
- `POST /api/v1/auth/student/login` — เข้าสู่ระบบนิสิต (ส่ง `username`, `password`)
- `POST /api/v1/auth/student/register` — สมัครสมาชิกนิสิต (ส่ง `name`, `username`, `password`)
- `GET /api/v1/student/profile` — ดึงข้อมูลโปรไฟล์นิสิต
- `PATCH /api/v1/student/profile` — แก้ไขชื่อนิสิต (รับเฉพาะฟิลด์ `name`)
- `POST /api/v1/student/change-password` — เปลี่ยนรหัสผ่านนิสิต
- `GET /api/v1/student/dashboard` — ดึงคะแนนสะสม, จำนวนขวด, CO₂ และสถิติ 7 วัน
- `GET /api/v1/student/history` — ดึงประวัติการรีไซเคิลขวด
- `GET /api/v1/rewards` — ดึงรายการของรางวัลที่เปิดให้แลก
- `POST /api/v1/rewards/claim` — แลกรางวัลด้วยคะแนนสะสม
- `GET /api/v1/student/coupons` — ดึงรายการคูปองที่ถือครอง

### 7.2 หมวดหมู่ร้านค้าพันธมิตร (Store Endpoints)
- `POST /api/v1/auth/store/login` — เข้าสู่ระบบร้านค้า (ตรวจบัญชีและ `role === 'store'` และ `status === 'active'`)
- `GET /api/v1/store/session` — ดึงข้อมูลร้านค้าที่เข้าสู่ระบบอยู่
- `POST /api/v1/store/coupons/inspect` — ตรวจสอบสถานะคูปอง (ส่ง `coupon_code` และตรวจสอบความเป็นเจ้าของร้าน)
- `POST /api/v1/store/coupons/redeem` — ยืนยันตัดสิทธิ์คูปอง (มีกลไก Concurrency Lock)
- `GET /api/v1/store/redemptions` — ดึงประวัติการรับสิทธิ์คูปองของร้านค้านี้

### 7.3 หมวดหมู่ผู้ดูแลระบบ (Admin Endpoints)
- `POST /api/v1/auth/admin/login` — เข้าสู่ระบบผู้ดูแล (ตรวจสิทธิ์ `role === 'admin'`)
- `GET /api/v1/admin/dashboard` — สรุปยอดภาพรวม กราฟเส้น 7 วัน กราฟวงแหวน และธุรกรรมล่าสุด
- `GET /api/v1/admin/bottles` — ดึงรายการประเภทขวดและเกณฑ์แต้ม (B-01..03)
- `PUT /api/v1/admin/bottles/:id` — แก้ไขอัตราคะแนนและค่า CO₂ ของประเภทขวด
- `GET /api/v1/admin/students` — ดึงรายชื่อนิสิต
- `DELETE /api/v1/admin/students/:id` — ลบบัญชีนิสิต
- `GET /api/v1/admin/stores` — ดึงรายชื่อร้านค้าพันธมิตร
- `POST /api/v1/admin/stores` — เพิ่มร้านค้าพันธมิตรใหม่
- `PATCH /api/v1/admin/stores/:id/status` — สลับสถานะเปิด/ปิดบริการร้านค้า
- `DELETE /api/v1/admin/stores/:id` — ลบร้านค้าพันธมิตร
- `GET /api/v1/admin/coupons` — ดึงรายการคูปอง
- `POST /api/v1/admin/coupons` — สร้างคูปองใหม่
- `DELETE /api/v1/admin/coupons/:id` — ลบคูปอง
- `GET /api/v1/admin/reports` — ดึงรายการบันทึกรายงานธุรกรรม (รองรับ Search & Filter)
- `GET /api/v1/admin/reports/export` — ส่งออกข้อมูลรายงาน

### 7.4 หมวดหมู่เครื่องรีไซเคิลอัตโนมัติ (RVM Machine Endpoints)
- `POST /api/v1/rvm/session/start` — สร้างเซสชันจับคู่หน้าตู้
- `POST /api/v1/rvm/bottle/inspect` — รับเหตุการณ์ตรวจจับขวดจาก AI (ตรวจ PET ใส/ไม่บุบ)
- `POST /api/v1/rvm/session/complete` — สรุปยอดขวด มอบแต้มเข้าพอร์ตนิสิต และบันทึกประวัติ

---

## 8. แผนกลยุทธ์การทดสอบและการนำไปพัฒนาต่อ (Implementation & QA Strategy)

### 8.1 การพิจารณาทางเลือกด้านเทคโนโลยี (Tech-Stack Selection Criteria)
เมื่อนำโครงสร้างนี้ไปพัฒนาจริง ทีมพัฒนาสามารถเลือกใช้เครื่องมือตามความเหมาะสม:
- **ตัวเลือกด้านสถาปัตยกรรมส่วนติดต่อผู้ใช้ (Frontend Options):**
  - *ตัวเลือก A (Component-based SPA):* React / Vue 3 / Svelte เหมาะสำหรับการจัดการ State ของคูปองและชาร์ตสถิติ
  - *ตัวเลือก B (Lightweight / Multi-page):* Vanilla JS / Alpine.js เหมาะสำหรับโปรเจกต์ต้นแบบที่ต้องการความเร็วในการโหลดสูงสุด
- **ตัวเลือกด้านสถาปัตยกรรมบริการหลังบ้าน (Backend Options):**
  - *ตัวเลือก A (Fast & Concurrent):* Go / Node.js (Express, NestJS) เหมาะสำหรับการรองรับสตรีมมิ่งข้อมูลจากตู้ RVM และการจัดการ Concurrency ของคูปอง
  - *ตัวเลือก B (Data Science & AI):* Python (FastAPI) เหมาะสมเป็นพิเศษหากระบบเชื่อมต่อโมเดลตรวจจับขวดด้วย AI ภายในเซิร์ฟเวอร์เดียวกัน
- **ตัวเลือกด้านฐานข้อมูล (Database Options):**
  - *ฐานข้อมูลเชิงสัมพันธ์ (Relational DB):* PostgreSQL หรือ MySQL แนะนำเป็นตัวเลือกหลักเนื่องจากมีคุณสมบัติ ACID และรองรับการทำ Row-Level Locking ในการตัดสิทธิ์คูปองเพื่อป้องกันการใช้ซ้ำได้อย่างสมบูรณ์

### 8.2 รายการทดสอบเชิงคุณภาพที่จำเป็น (Quality Assurance Checklist)
1. **การทดสอบความปลอดภัยและการแยกสิทธิ์ (RBAC Testing):**
   - ตรวจสอบว่าบัญชีนิสิตและร้านค้าไม่สามารถเข้าถึงหน้าจอผู้ดูแลระบบได้
   - ตรวจสอบว่าหน้าร้านค้าไม่สามารถเข้าถึงได้โดยไม่มีสิทธิ์ `role === 'store'`
2. **การทดสอบการตัดสิทธิ์คูปองและ Race Condition (Concurrency Testing):**
   - ยิงคำขอยืนยันคูปองเดียวกันพร้อมกัน 10 ครั้ง ต้องมีเพียง 1 รายการที่สำเร็จ และอีก 9 รายการต้องถูกปฏิเสธว่า "คูปองถูกใช้แล้ว"
   - ทดสอบนำคูปองของร้านค้า A ไปสแกนที่ร้านค้า B ต้องได้ผลลัพธ์ว่า "คูปองไม่ใช่ของร้านค้านี้"
3. **การทดสอบการทำงานของกล้อง (Camera & Vision Testing):**
   - ทดสอบการเปิดกล้องบนอุปกรณ์ที่มีเว็บแคม และอุปกรณ์สมาร์ตโฟน
   - ตรวจสอบการหยุดกล้อง (Stream Cleanup) เมื่อปิดหน้าต่างหรือสลับหน้าจอ

---

**สิ้นสุดเอกสารโครงสร้างสถาปัตยกรรมระบบ Bottle2Cash**
