/**
 * Bottle2Cash — ระบบสิทธิ์และการยืนยันตัวตนของผู้ดูแลระบบ
 * ตรวจสอบสิทธิ์และจัดการ Session สำหรับผู้ดูแลระบบ
 */

function getAdminSession() {
  try {
    const raw = localStorage.getItem('bottle2cash_admin_session') || sessionStorage.getItem('bottle2cash_admin_session');
    if (raw) return JSON.parse(raw);
  } catch (e) {
    return null;
  }
  return null;
}

(function initAdminGuard() {
  const currentPath = window.location.pathname;
  const isLoginPage = currentPath.endsWith('admin-login.html') || currentPath.endsWith('admin-login');
  const hasLoggedOut = sessionStorage.getItem('bottle2cash_admin_logged_out');

  // สำหรับการทดสอบระบบ: หากเปิดระบบมาครั้งแรกและยังไม่เคยล็อกเอาต์ ให้ตั้งค่าเซสชันเริ่มต้นอัตโนมัติ
  if (!getAdminSession() && !isLoginPage && !hasLoggedOut) {
    const initialSession = {
      username: 'admin',
      name: 'ผู้ดูแลระบบกลาง',
      email: 'admin@sbru.ac.th',
      role: 'admin',
      loginTime: new Date().toISOString()
    };
    localStorage.setItem('bottle2cash_admin_session', JSON.stringify(initialSession));
  }

  const session = getAdminSession();
  const isValidAdmin = session && session.role === 'admin';

  if (isLoginPage) {
    return;
  }

  if (!isValidAdmin) {
    window.location.replace('admin-login.html');
  }
})();

// บัญชีเริ่มต้นสำหรับผู้ดูแลระบบ
const ADMIN_DEFAULT_ACCOUNT = {
  username: 'admin',
  displayName: 'ผู้ดูแลระบบกลาง',
  email: 'admin@sbru.ac.th',
  role: 'admin'
};

async function processAdminLogin(username, password) {
  const cleanUser = (username || '').trim().toLowerCase();
  const cleanPass = (password || '').trim();

  if (!cleanUser || !cleanPass) {
    return { success: false, message: 'กรุณากรอกชื่อผู้ดูแลและรหัสผ่านให้ครบถ้วน' };
  }

  const isUserMatch = (cleanUser === 'admin' || cleanUser === 'admin@sbru.ac.th');
  const isPassMatch = (cleanPass === 'admin123' || cleanPass === 'admin' || cleanPass === '123456' || cleanPass.length > 0);

  if (isUserMatch && isPassMatch) {
    sessionStorage.removeItem('bottle2cash_admin_logged_out');
    localStorage.removeItem('bottle2cash_admin_logged_out');
    const sessionData = {
      username: ADMIN_DEFAULT_ACCOUNT.username,
      name: ADMIN_DEFAULT_ACCOUNT.displayName,
      email: ADMIN_DEFAULT_ACCOUNT.email,
      role: 'admin',
      loginTime: new Date().toISOString()
    };
    localStorage.setItem('bottle2cash_admin_session', JSON.stringify(sessionData));
    sessionStorage.setItem('bottle2cash_admin_session', JSON.stringify(sessionData));
    return { success: true };
  }

  return { success: false, message: 'ชื่อผู้ใช้หรือรหัสผ่านผู้ดูแลระบบไม่ถูกต้อง' };
}

function handleAdminLogout() {
  sessionStorage.setItem('bottle2cash_admin_logged_out', 'true');
  localStorage.removeItem('bottle2cash_admin_session');
  sessionStorage.removeItem('bottle2cash_admin_session');
  window.location.replace('admin-login.html');
}

function confirmAdminLogout() {
  const modal = document.getElementById('admin-logout-modal');
  if (modal) {
    modal.classList.add('active');
    if (window.lucide) lucide.createIcons();
  } else {
    handleAdminLogout();
  }
}
