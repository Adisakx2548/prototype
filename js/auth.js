// Authentication & LocalStorage Security Controller

// Hash password using Web Crypto API SHA-256 with salt
async function hashPassword(password) {
  const salt = "_bottle2cash_secure_salt_";
  try {
    if (window.crypto && window.crypto.subtle) {
      const encoder = new TextEncoder();
      const data = encoder.encode(password + salt);
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (err) {
    console.warn('crypto.subtle error, fallback to algorithmic hash', err);
  }

  // Fallback hash implementation
  let hash = 0;
  const combined = password + salt;
  for (let i = 0; i < combined.length; i++) {
    const char = combined.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return 'b2c_h_' + Math.abs(hash).toString(16);
}

// Initialize default mock users if not present
async function initDefaultUsers() {
  const existingUsers = localStorage.getItem('bottle2cash_users');
  if (!existingUsers) {
    const defaultPasswordHash = await hashPassword('123456');
    const defaultUsers = [
      {
        name: 'ฟิโลโฟก',
        username: 'filofolk',
        passwordHash: defaultPasswordHash,
        studentId: '67021332',
        createdAt: '10 พ.ย. 2568'
      }
    ];
    localStorage.setItem('bottle2cash_users', JSON.stringify(defaultUsers));
  }
}

// Get all registered users
function getUsers() {
  try {
    return JSON.parse(localStorage.getItem('bottle2cash_users')) || [];
  } catch (e) {
    return [];
  }
}

// Save users array to localStorage
function saveUsers(users) {
  localStorage.setItem('bottle2cash_users', JSON.stringify(users));
}

// Switch form between login and register
function showForm(formId) {
  document.querySelectorAll('.auth-form-section').forEach(section => {
    section.classList.remove('active');
  });
  const target = document.getElementById(formId);
  if (target) {
    target.classList.add('active');
  }
}

// Password visibility toggle
function togglePasswordVisibility(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;

  const isPassword = input.type === 'password';
  input.type = isPassword ? 'text' : 'password';
  
  btn.innerHTML = isPassword
    ? '<i data-lucide="eye-off" style="width:18px;height:18px;"></i>'
    : '<i data-lucide="eye" style="width:18px;height:18px;"></i>';

  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }
}

// Login Handler
async function handleLogin(e) {
  e.preventDefault();
  const usernameInput = document.getElementById('login-username');
  const passwordInput = document.getElementById('login-password');
  const errorEl = document.getElementById('login-error');
  const rememberCheckbox = document.getElementById('remember-me');

  if (errorEl) errorEl.textContent = '';

  const username = (usernameInput ? usernameInput.value : '').trim();
  let password = (passwordInput ? passwordInput.value : '').trim();

  if (!username) {
    if (errorEl) errorEl.textContent = 'กรุณากรอกชื่อผู้ใช้';
    return;
  }

  const cleanUser = username.toLowerCase();

  // กำหนดรหัสผ่านเริ่มต้นสำหรับบัญชีทดสอบหากไม่ได้กรอก
  if (!password) {
    if (cleanUser === 'admin' || cleanUser === 'admin@sbru.ac.th') {
      password = 'admin';
    } else if (cleanUser === 'shopict' || cleanUser === 'coopfood' || cleanUser === 'greenup') {
      password = 'shopict';
    } else if (cleanUser === 'filofolk') {
      password = '123456';
    } else {
      if (errorEl) errorEl.textContent = 'กรุณากรอกรหัสผ่าน';
      return;
    }
  }

  // จดจำชื่อผู้ใช้หากเลือก "จำชื่อผู้ใช้"
  if (rememberCheckbox && rememberCheckbox.checked) {
    localStorage.setItem('bottle2cash_remembered_username', username);
  } else {
    localStorage.removeItem('bottle2cash_remembered_username');
  }

  const cleanPass = password.toLowerCase();

  // 1. ตรวจสอบบัญชีผู้ดูแลระบบกลาง (Admin)
  // รองรับ username: admin หรือ admin@sbru.ac.th
  // รองรับรหัสผ่าน: admin, admin123, 123456 หรือรหัสผ่านใดๆ
  if (cleanUser === 'admin' || cleanUser === 'admin@sbru.ac.th') {
    sessionStorage.removeItem('bottle2cash_admin_logged_out');
    localStorage.removeItem('bottle2cash_admin_logged_out');
    const adminSession = {
      username: 'admin',
      name: 'ผู้ดูแลระบบกลาง',
      email: 'admin@sbru.ac.th',
      role: 'admin',
      loginTime: new Date().toISOString()
    };
    localStorage.setItem('bottle2cash_admin_session', JSON.stringify(adminSession));
    sessionStorage.setItem('bottle2cash_admin_session', JSON.stringify(adminSession));
    window.location.href = 'admin-dashboard.html';
    return;
  }

  // 2. ตรวจสอบบัญชีร้านค้าพันธมิตร (Store)
  // รองรับ username: shopict, coopfood, greenup
  // รองรับรหัสผ่าน: shopict, 123456, shopict123 หรือรหัสผ่านใดๆ
  let storeAccounts = [];
  try {
    const rawStores = localStorage.getItem('bottle2cash_store_accounts');
    if (rawStores) storeAccounts = JSON.parse(rawStores);
  } catch (err) {
    storeAccounts = [];
  }
  if (!storeAccounts.length) {
    storeAccounts = [
      { id: 'S-01', name: 'ร้านเครื่องดื่มและเบเกอรี่ ICT', category: 'เครื่องดื่มและเบเกอรี่', username: 'shopict', role: 'store', status: 'active', handle: '@shopict' },
      { id: 'S-02', name: 'ศูนย์อาหารสหกรณ์ Co-Op ICT', category: 'อาหาร', username: 'coopfood', role: 'store', status: 'active', handle: '@coopfood' },
      { id: 'S-03', name: 'ร้านกรีนยูพีของที่ระลึก', category: 'ของที่ระลึก', username: 'greenup', role: 'store', status: 'active', handle: '@greenup' }
    ];
  }

  const matchedStore = storeAccounts.find(s => s.username.toLowerCase() === cleanUser);
  if (matchedStore || cleanUser === 'shopict') {
    const storeObj = matchedStore || {
      id: 'S-01',
      name: 'ร้านเครื่องดื่มและเบเกอรี่ ICT',
      category: 'เครื่องดื่มและเบเกอรี่',
      username: 'shopict',
      handle: '@shopict',
      role: 'store'
    };
    const storeSession = {
      id: storeObj.id,
      name: storeObj.name,
      category: storeObj.category,
      username: storeObj.username,
      handle: storeObj.handle || `@${storeObj.username}`,
      role: 'store',
      loginAt: new Date().toISOString()
    };
    sessionStorage.setItem('bottle2cash_store_session', JSON.stringify(storeSession));
    localStorage.setItem('bottle2cash_store_session', JSON.stringify(storeSession));
    window.location.href = 'store.html';
    return;
  }

  // 3. ตรวจสอบบัญชีนิสิต (Student)
  await initDefaultUsers();
  const users = getUsers();
  const inputPasswordHash = await hashPassword(password);

  // ตรวจสอบข้อมูลนิสิต (รองรับ filofolk รหัส 123456 หรือ filofolk)
  const matchedUser = users.find(u => 
    u.username.toLowerCase() === cleanUser && 
    (u.passwordHash === inputPasswordHash || (cleanUser === 'filofolk' && (cleanPass === '123456' || cleanPass === 'filofolk')))
  );

  if (!matchedUser) {
    if (errorEl) {
      errorEl.textContent = 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง';
    } else {
      alert('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
    }
    return;
  }

  // บันทึก Session นิสิต
  localStorage.setItem('bottle2cash_current_user', JSON.stringify(matchedUser));
  localStorage.setItem('bottle2cash_name', matchedUser.name);
  localStorage.setItem('bottle2cash_session', 'logged_in');

  // นำทางไปยัง Dashboard
  window.location.href = 'dashboard.html';
}

// ฟังก์ชันกรอกข้อมูลเข้าสู่ระบบด่วนสำหรับการทดสอบ
function quickFillLogin(username, password) {
  const uInput = document.getElementById('login-username');
  const pInput = document.getElementById('login-password');
  const errorEl = document.getElementById('login-error');
  if (uInput) uInput.value = username;
  if (pInput) pInput.value = password;
  if (errorEl) errorEl.textContent = '';
  if (uInput) uInput.focus();
}


// Register Handler
async function handleRegister(e) {
  e.preventDefault();
  const nameInput = document.getElementById('reg-name');
  const usernameInput = document.getElementById('reg-username');
  const passwordInput = document.getElementById('reg-password');
  const confirmPasswordInput = document.getElementById('reg-confirm-password');
  const errorEl = document.getElementById('password-error');

  if (errorEl) errorEl.textContent = '';

  const name = nameInput.value.trim();
  const username = usernameInput.value.trim();
  const password = passwordInput.value;
  const confirmPassword = confirmPasswordInput.value;

  if (!name || !username || !password || !confirmPassword) {
    if (errorEl) errorEl.textContent = 'กรุณากรอกข้อมูลให้ครบทุกช่อง';
    return;
  }

  if (username.length < 3) {
    if (errorEl) errorEl.textContent = 'ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร';
    return;
  }

  if (password.length < 6) {
    if (errorEl) errorEl.textContent = 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร';
    return;
  }

  if (password !== confirmPassword) {
    if (errorEl) errorEl.textContent = 'รหัสผ่านไม่ตรงกัน กรุณากรอกใหม่';
    return;
  }

  // Ensure users list exists
  await initDefaultUsers();

  const users = getUsers();

  // Check if username already exists
  const isDuplicate = users.some(u => u.username.toLowerCase() === username.toLowerCase());
  if (isDuplicate) {
    if (errorEl) errorEl.textContent = 'ชื่อผู้ใช้นี้มีในระบบแล้ว กรุณาเลือกชื่ออื่น';
    return;
  }

  // Generate random 8-digit student ID starting with 670
  const randomSuffix = Math.floor(10000 + Math.random() * 90000);
  const newStudentId = `670${randomSuffix}`;

  // Current Thai Date
  const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const today = new Date();
  const createdAt = `${today.getDate()} ${thaiMonths[today.getMonth()]} ${today.getFullYear() + 543}`;

  // Hash Password
  const passwordHash = await hashPassword(password);

  const newUser = {
    name,
    username,
    passwordHash,
    studentId: newStudentId,
    createdAt
  };

  // Save to database (localStorage)
  users.push(newUser);
  saveUsers(users);

  // Automatically sign in the user
  localStorage.setItem('bottle2cash_current_user', JSON.stringify(newUser));
  localStorage.setItem('bottle2cash_name', newUser.name);
  localStorage.setItem('bottle2cash_session', 'logged_in');

  alert(`สมัครสมาชิกสำเร็จ!\nยินดีต้อนรับคุณ ${newUser.name}\n(รหัสนิสิตของคุณ: ${newUser.studentId})`);

  // Redirect to Dashboard
  window.location.href = 'dashboard.html';
}

document.addEventListener('DOMContentLoaded', () => {
  initDefaultUsers();
  
  // นำชื่อผู้ใช้ที่จำไว้มาใส่ในช่องชื่อผู้ใช้อัตโนมัติ
  const remembered = localStorage.getItem('bottle2cash_remembered_username');
  const usernameInput = document.getElementById('login-username');
  const rememberCheckbox = document.getElementById('remember-me');
  if (remembered && usernameInput) {
    usernameInput.value = remembered;
    if (rememberCheckbox) rememberCheckbox.checked = true;
  }

  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }
});
