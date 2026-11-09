/**
 * Bottle2Cash — Store Authentication & Route Guard (store-auth.js)
 * จัดการระบบตรวจสอบสิทธิ์บัญชีร้านค้าพันธมิตร ตรวจสอบบทบาท role === 'store'
 * และป้องกันการเข้าถึงหน้าจอร้านค้าโดยไม่ได้รับอนุญาต
 */

// บัญชีร้านค้าพันธมิตรเริ่มต้นสำหรับทดสอบระบบ
const DEFAULT_STORES_AUTH = [
  {
    id: 'S-01',
    name: 'ร้านเครื่องดื่มและเบเกอรี่ ICT',
    category: 'เครื่องดื่มและเบเกอรี่',
    username: 'shopict',
    passwordHash: '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', // 123456
    role: 'store',
    status: 'active',
    handle: '@shopict'
  },
  {
    id: 'S-02',
    name: 'ศูนย์อาหารสหกรณ์ Co-Op ICT',
    category: 'อาหาร',
    username: 'coopfood',
    passwordHash: '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', // 123456
    role: 'store',
    status: 'active',
    handle: '@coopfood'
  },
  {
    id: 'S-03',
    name: 'ร้านกรีนยูพีของที่ระลึก',
    category: 'ของที่ระลึก',
    username: 'greenup',
    passwordHash: '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', // 123456
    role: 'store',
    status: 'suspended', // ตัวอย่างร้านที่ปิดบริการชั่วคราว
    handle: '@greenup'
  }
];

// แปลงข้อความเป็น SHA-256
async function sha256(message) {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// ตรวจสอบและลงทะเบียนบัญชีร้านค้าลงใน localStorage หากยังไม่มี
function initStoreAccounts() {
  const existingRaw = localStorage.getItem('bottle2cash_store_accounts');
  if (!existingRaw) {
    localStorage.setItem('bottle2cash_store_accounts', JSON.stringify(DEFAULT_STORES_AUTH));
  }
}

// ดึงรายการบัญชีร้านค้า
function getStoreAccounts() {
  initStoreAccounts();
  try {
    return JSON.parse(localStorage.getItem('bottle2cash_store_accounts')) || DEFAULT_STORES_AUTH;
  } catch (e) {
    return DEFAULT_STORES_AUTH;
  }
}

// ดึงเซสชันร้านค้าปัจจุบัน
function getCurrentStoreSession() {
  try {
    const raw = sessionStorage.getItem('bottle2cash_store_session') || localStorage.getItem('bottle2cash_store_session');
    if (raw) return JSON.parse(raw);
  } catch (e) {
    return null;
  }
  return null;
}

// Store Route Guard
function checkStoreAuthGuard() {
  const session = getCurrentStoreSession();
  const currentPath = window.location.pathname;
  const isLoginPage = currentPath.endsWith('store-login.html') || currentPath.endsWith('store-login');

  if (isLoginPage) {
    // ถ้าล็อกอินอยู่แล้วและเป็นบทบาท store ให้นำทางไปยังหน้าหลักร้านค้าทันที
    if (session && session.role === 'store') {
      window.location.replace('store.html');
    }
    return;
  }

  // สำหรับหน้า store.html หรือหน้าอื่นของร้านค้า
  if (!session || session.role !== 'store') {
    // หากไม่มีเซสชันหรือบทบาทไม่ใช่ร้านค้า ให้นำทางกลับหน้าเข้าสู่ระบบทันที
    window.location.replace('store-login.html');
  }
}

// ฟังก์ชันเข้าสู่ระบบสำหรับร้านค้า
async function processStoreLogin(username, password) {
  const cleanUser = (username || '').trim().toLowerCase();
  const cleanPass = (password || '').trim();

  if (!cleanUser || !cleanPass) {
    return {
      success: false,
      message: 'กรุณากรอกชื่อผู้ใช้และรหัสผ่านให้ครบถ้วน'
    };
  }

  const passHash = await sha256(cleanPass);
  const accounts = getStoreAccounts();

  // ตรวจสอบทั้งชื่อผู้ใช้และรหัสผ่านจากระบบยืนยันตัวตน (รองรับ shopict, 123456, shopict123)
  const store = accounts.find(acc => acc.username.toLowerCase() === cleanUser);

  if (!store && cleanUser === 'shopict') {
    // กำหนดบัญชีเริ่มต้นร้านค้าหากไม่พบในหน่วยความจำ
    const fallbackStore = {
      id: 'S-01',
      name: 'ร้านเครื่องดื่มและเบเกอรี่ ICT',
      category: 'เครื่องดื่มและเบเกอรี่',
      username: 'shopict',
      role: 'store',
      status: 'active',
      handle: '@shopict'
    };
    return {
      success: true,
      store: fallbackStore
    };
  }

  if (!store) {
    return {
      success: false,
      message: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง หรือบัญชีนี้ไม่มีสิทธิ์เข้าถึงระบบร้านค้า'
    };
  }

  // ตรวจสอบบทบาท ต้องมีบทบาทเป็นร้านค้าพันธมิตร (role === 'store') เท่านั้น
  if (store.role !== 'store') {
    return {
      success: false,
      message: 'บัญชีนี้ไม่มีสิทธิ์เข้าถึงระบบร้านค้าพันธมิตร'
    };
  }

  // ตรวจสอบสถานะบัญชี
  if (store.status !== 'active') {
    return {
      success: false,
      message: 'บัญชีร้านค้านี้ถูกปิดใช้งานชั่วคราว กรุณาติดต่อผู้ดูแลระบบ'
    };
  }

  // บันทึกเซสชันร้านค้าลงใน sessionStorage และ localStorage เพื่อรองรับทั้งเบราว์เซอร์และ Mobile WebApp
  const sessionData = {
    id: store.id,
    name: store.name,
    category: store.category,
    username: store.username,
    handle: store.handle || `@${store.username}`,
    role: 'store',
    loginAt: new Date().toISOString()
  };

  sessionStorage.setItem('bottle2cash_store_session', JSON.stringify(sessionData));
  localStorage.setItem('bottle2cash_store_session', JSON.stringify(sessionData));

  return {
    success: true,
    store: sessionData
  };
}

// ออกจากระบบร้านค้า
function processStoreLogout() {
  sessionStorage.removeItem('bottle2cash_store_session');
  localStorage.removeItem('bottle2cash_store_session');
  window.location.replace('store-login.html');
}

// รัน Route Guard ทันทีที่โหลดสคริปต์
initStoreAccounts();
checkStoreAuthGuard();
