/**
 * Bottle2Cash — Admin Core Data & UI Logic (admin.js)
 * จัดการข้อมูลกลาง สถิติ และการทำงานร่วมกับ localStorage ฝั่งผู้ดูแลระบบ
 */

const SEED_BOTTLE_TYPES = [
  { id: 'B-01', name: 'ขวด PET ใส ขนาดเล็ก 500–600 มิลลิลิตร', points: 1, co2: 0.005, status: 'active' },
  { id: 'B-02', name: 'ขวด PET ใส ขนาดใหญ่ 1500 มิลลิลิตร', points: 2, co2: 0.008, status: 'active' },
  { id: 'B-03', name: 'ขวด PET ใสทรงกระบอก ขนาด 330 มิลลิลิตร สภาพไม่เสียรูป', points: 3, co2: 0.012, status: 'active' }
];

const SEED_MOCK_STUDENTS = [
  { id: '67021332', name: 'ฟิโลโฟก', points: 1000, bottles: 5, co2: 0.035, registerDate: '10 พ.ย. 2568' },
  { id: '65810081', name: 'นายธนกช ไชย', points: 1000, bottles: 7, co2: 0.070, registerDate: '28 ต.ค. 2568' },
  { id: '6782', name: 'นิธิภาสตร์ ชัย02', points: 1000, bottles: 5, co2: 0.035, registerDate: '15 ต.ค. 2568' }
];

const SEED_STORES = [
  { id: 'S-01', name: 'Cafe Green Network (เครื่องดื่ม)', category: 'เครื่องดื่ม', username: 'cafegreen', status: 'active' },
  { id: 'S-02', name: 'ศูนย์อาหารสหกรณ์ Co-Op ICT (อาหาร)', category: 'อาหาร', username: 'coopfood', status: 'active' },
  { id: 'S-03', name: 'Green UP Souvenir Shop (ของที่ระลึก)', category: 'ของที่ระลึก', username: 'greenup', status: 'active' },
  { id: 'S-04', name: 'Bakery Co-Op (เบเกอรี่)', category: 'เบเกอรี่', username: 'bakerycoop', status: 'active' }
];

const SEED_REPORTS = [
  { id: 'TX-9021', date: '10 พ.ย. 2569 14:20', user: '67021332', type: 'นำขวดเข้าระบบ', point: '+10 แต้ม', location: 'ตู้ RVM อาคาร ICT', bottle: 'PET เล็ก 600ml', result: 'ผ่าน' },
  { id: 'TX-9020', date: '9 พ.ย. 2569 16:40', user: '67021332', type: 'นำขวดเข้าระบบ', point: '+10 แต้ม', location: 'ตู้ RVM อาคาร ICT', bottle: 'PET เล็ก 600ml', result: 'ผ่าน' },
  { id: 'TX-9019', date: '8 พ.ย. 2569 11:05', user: '65810081', type: 'นำขวดเข้าระบบ', point: '+20 แต้ม', location: 'ตู้ RVM โรงอาหารกลาง', bottle: 'PET ใหญ่ 1500ml', result: 'ผ่าน' }
];

// เริ่มต้นข้อมูลใน localStorage หากยังไม่มี
function initAdminStorage() {
  if (!localStorage.getItem('bottle2cash_bottle_types')) {
    localStorage.setItem('bottle2cash_bottle_types', JSON.stringify(SEED_BOTTLE_TYPES));
  }
  if (!localStorage.getItem('bottle2cash_mock_students')) {
    localStorage.setItem('bottle2cash_mock_students', JSON.stringify(SEED_MOCK_STUDENTS));
  }
  // เริ่มต้นเป็นอาร์เรย์ว่างเพื่อให้หน้าจอร้านค้าพันธมิตรเริ่มต้นเป็นหน้าว่างตามความต้องการของผู้ใช้
  if (!localStorage.getItem('bottle2cash_stores_cleared_v3')) {
    localStorage.setItem('bottle2cash_stores', JSON.stringify([]));
    localStorage.setItem('bottle2cash_stores_cleared_v3', 'true');
  }
  if (!localStorage.getItem('bottle2cash_admin_coupons')) {
    // ค่าเริ่มต้นเป็นอาร์เรย์ว่าง เพื่อให้หน้าคูปองแสดง Empty State ตาม Wireframe อย่างสมบูรณ์
    localStorage.setItem('bottle2cash_admin_coupons', JSON.stringify([]));
  }
  if (!localStorage.getItem('bottle2cash_admin_reports')) {
    localStorage.setItem('bottle2cash_admin_reports', JSON.stringify(SEED_REPORTS));
  }
}

// เรียกทันที
initAdminStorage();

// การจัดการประเภทขวด
function getBottleTypes() {
  try {
    return JSON.parse(localStorage.getItem('bottle2cash_bottle_types')) || SEED_BOTTLE_TYPES;
  } catch (e) {
    return SEED_BOTTLE_TYPES;
  }
}

function updateBottleType(id, points, co2) {
  const list = getBottleTypes();
  const item = list.find(b => b.id === id);
  if (item) {
    item.points = parseInt(points, 10);
    item.co2 = parseFloat(co2);
    localStorage.setItem('bottle2cash_bottle_types', JSON.stringify(list));
    return true;
  }
  return false;
}

// การจัดการนิสิต — รวมข้อมูลจำลองสำหรับทดสอบกับข้อมูลลงทะเบียนจริง
function getAllStudents() {
  let mockList = [];
  try {
    mockList = JSON.parse(localStorage.getItem('bottle2cash_mock_students')) || SEED_MOCK_STUDENTS;
  } catch (e) {
    mockList = SEED_MOCK_STUDENTS;
  }

  // ดึงผู้ใช้จริงที่ลงทะเบียนผ่าน register.html (ถ้ามี)
  let realUsers = [];
  try {
    realUsers = JSON.parse(localStorage.getItem('bottle2cash_users')) || [];
  } catch (e) {
    realUsers = [];
  }

  const combined = [...mockList];
  realUsers.forEach(u => {
    // ป้องกันแสดงรหัสซ้ำ
    if (!combined.some(c => c.id === (u.studentId || u.username))) {
      combined.push({
        id: u.studentId || u.username,
        name: u.name || u.username,
        points: u.points || 0,
        bottles: 0,
        co2: 0.000,
        registerDate: 'วันนี้'
      });
    }
  });

  return combined;
}

function deleteStudent(studentId) {
  let mockList = JSON.parse(localStorage.getItem('bottle2cash_mock_students') || '[]');
  mockList = mockList.filter(s => s.id !== studentId);
  localStorage.setItem('bottle2cash_mock_students', JSON.stringify(mockList));

  let realUsers = JSON.parse(localStorage.getItem('bottle2cash_users') || '[]');
  realUsers = realUsers.filter(u => u.studentId !== studentId && u.username !== studentId);
  localStorage.setItem('bottle2cash_users', JSON.stringify(realUsers));
  return true;
}

// การจัดการร้านค้า
function getStores() {
  try {
    return JSON.parse(localStorage.getItem('bottle2cash_stores')) || [];
  } catch (e) {
    return [];
  }
}

function toggleStoreStatus(id) {
  const stores = getStores();
  const target = stores.find(s => s.id === id);
  if (target) {
    target.status = target.status === 'active' ? 'inactive' : 'active';
    localStorage.setItem('bottle2cash_stores', JSON.stringify(stores));
    return target.status;
  }
  return null;
}

function deleteStore(id) {
  let stores = getStores();
  stores = stores.filter(s => s.id !== id);
  localStorage.setItem('bottle2cash_stores', JSON.stringify(stores));
  return true;
}

function addStore(storeData) {
  const stores = getStores();
  const nextNum = stores.length + 1;
  const newId = `S-${String(nextNum).padStart(2, '0')}`;
  const newStore = {
    id: newId,
    name: `${storeData.name} (${storeData.category})`,
    category: storeData.category,
    username: storeData.username,
    status: 'active'
  };
  stores.push(newStore);
  localStorage.setItem('bottle2cash_stores', JSON.stringify(stores));
  return newStore;
}

// การจัดการคูปอง
function getCoupons() {
  try {
    return JSON.parse(localStorage.getItem('bottle2cash_admin_coupons')) || [];
  } catch (e) {
    return [];
  }
}

function addCoupon(couponData) {
  const coupons = getCoupons();
  const nextNum = coupons.length + 1;
  const newId = `CP-${String(nextNum).padStart(2, '0')}`;
  const newCoupon = {
    id: newId,
    name: couponData.name,
    store: couponData.store,
    points: parseInt(couponData.points, 10),
    expiry: couponData.expiry || '31 ธ.ค. 2569',
    status: 'active'
  };
  coupons.push(newCoupon);
  localStorage.setItem('bottle2cash_admin_coupons', JSON.stringify(coupons));
  return newCoupon;
}

function deleteCoupon(id) {
  let coupons = getCoupons();
  coupons = coupons.filter(c => c.id !== id);
  localStorage.setItem('bottle2cash_admin_coupons', JSON.stringify(coupons));
  return true;
}

// บันทึกรายงาน
function getReports() {
  try {
    return JSON.parse(localStorage.getItem('bottle2cash_admin_reports')) || SEED_REPORTS;
  } catch (e) {
    return SEED_REPORTS;
  }
}

// รีเฟรชข้อมูลระบบพร้อมแสดงแอนิเมชันปุ่ม
function triggerSystemRefresh(buttonElement) {
  if (buttonElement) {
    const icon = buttonElement.querySelector('i');
    if (icon) icon.style.transform = 'rotate(360deg)';
    buttonElement.style.pointerEvents = 'none';
    setTimeout(() => {
      if (icon) icon.style.transform = '';
      buttonElement.style.pointerEvents = '';
      window.location.reload();
    }, 400);
  } else {
    window.location.reload();
  }
}

// ไฮไลต์เมนูผู้ดูแลระบบที่กำลังเลือกอยู่
function highlightActiveAdminNav() {
  const currentPath = window.location.pathname.split('/').pop() || 'admin-dashboard.html';
  const navItems = document.querySelectorAll('.sidebar-nav .nav-item');
  navItems.forEach(item => {
    const href = item.getAttribute('href');
    if (href === currentPath || (currentPath === '' && href === 'admin-dashboard.html')) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });
}

// เปิดและปิด Modal ส่วนกลาง
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('active');
    if (window.lucide) lucide.createIcons();
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('active');
  }
}

// ปิด Modal เมื่อคลิกพื้นหลังหรือกด Escape
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-backdrop') || e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('active');
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-backdrop.active, .modal-overlay.active').forEach(m => m.classList.remove('active'));
  }
});

// Mobile Sidebar Toggle สำหรับหน้าผู้ดูแลระบบ
function toggleMobileAdminSidebar() {
  const sidebar = document.querySelector('.sidebar');
  const overlay = document.querySelector('.sidebar-overlay');
  if (sidebar) {
    sidebar.classList.toggle('mobile-open');
    sidebar.classList.toggle('open');
    if (overlay) overlay.classList.toggle('active');
  }
}

// ปิด Mobile Sidebar เมื่อคลิกพื้นที่ภายนอกหรือเลือกเมนู
document.addEventListener('click', (e) => {
  const sidebar = document.querySelector('.sidebar');
  const toggleBtn = document.querySelector('.mobile-menu-toggle, .mobile-menu-btn');
  const overlay = document.querySelector('.sidebar-overlay');
  if (sidebar && (sidebar.classList.contains('mobile-open') || sidebar.classList.contains('open'))) {
    if (!sidebar.contains(e.target) && (!toggleBtn || !toggleBtn.contains(e.target))) {
      sidebar.classList.remove('mobile-open', 'open');
      if (overlay) overlay.classList.remove('active');
    }
  }
});
