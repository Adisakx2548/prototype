// Profile Controller with LocalStorage Persistence

// Password hashing function (matching auth.js)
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
    console.warn('crypto.subtle fallback', err);
  }

  let hash = 0;
  const combined = password + salt;
  for (let i = 0; i < combined.length; i++) {
    const char = combined.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return 'b2c_h_' + Math.abs(hash).toString(16);
}

document.addEventListener('DOMContentLoaded', () => {
  loadUserProfile();
});

function loadUserProfile() {
  const currentUserStr = localStorage.getItem('bottle2cash_current_user');
  let user = {
    name: 'ฟิโลโฟก',
    username: 'filofolk',
    studentId: '67021332',
    createdAt: '10 พ.ย. 2568'
  };

  if (currentUserStr) {
    try {
      user = JSON.parse(currentUserStr);
    } catch(e) {
      console.error(e);
    }
  }

  const nameEl = document.getElementById('profileUserName');
  const studentIdEl = document.getElementById('profileStudentId');
  const infoStudentIdEl = document.getElementById('profileInfoStudentId');
  const infoCreatedAtEl = document.getElementById('profileInfoCreatedAt');
  const inputEl = document.getElementById('editNameInput');

  if (nameEl) nameEl.textContent = user.name;
  if (studentIdEl) studentIdEl.textContent = `รหัสนิสิต : ${user.studentId}`;
  if (infoStudentIdEl) infoStudentIdEl.textContent = user.studentId;
  if (infoCreatedAtEl) infoCreatedAtEl.textContent = user.createdAt || '10 พ.ย. 2568';
  if (inputEl) inputEl.value = user.name;
}

function openEditNameModal() {
  const currentUserStr = localStorage.getItem('bottle2cash_current_user');
  let currentName = 'ฟิโลโฟก';
  if (currentUserStr) {
    try {
      currentName = JSON.parse(currentUserStr).name || currentName;
    } catch(e) {}
  }

  const inputEl = document.getElementById('editNameInput');
  const errorEl = document.getElementById('editNameError');
  if (inputEl) inputEl.value = currentName;
  if (errorEl) errorEl.textContent = '';
  openModal('edit-name-modal');
}

function handleSaveName(e) {
  e.preventDefault();
  const inputEl = document.getElementById('editNameInput');
  const errorEl = document.getElementById('editNameError');
  const newName = inputEl.value.trim();

  if (!newName) {
    errorEl.textContent = 'กรุณากรอกชื่อของคุณ';
    return;
  }

  if (newName.length < 2) {
    errorEl.textContent = 'ชื่อต้องมีความยาวอย่างน้อย 2 ตัวอักษร';
    return;
  }

  // Update in bottle2cash_current_user
  let currentUser = {};
  try {
    currentUser = JSON.parse(localStorage.getItem('bottle2cash_current_user')) || {};
  } catch(e) {}

  currentUser.name = newName;
  localStorage.setItem('bottle2cash_current_user', JSON.stringify(currentUser));
  localStorage.setItem('bottle2cash_name', newName);

  // Update in bottle2cash_users array
  try {
    let users = JSON.parse(localStorage.getItem('bottle2cash_users')) || [];
    const idx = users.findIndex(u => u.username && currentUser.username && u.username.toLowerCase() === currentUser.username.toLowerCase());
    if (idx !== -1) {
      users[idx].name = newName;
      localStorage.setItem('bottle2cash_users', JSON.stringify(users));
    }
  } catch(e) {}

  // Update in UI
  const nameEl = document.getElementById('profileUserName');
  if (nameEl) nameEl.textContent = newName;

  const sidebarNames = document.querySelectorAll('.user-name-sm, .sidebar-username');
  sidebarNames.forEach(el => el.textContent = newName);

  closeModal('edit-name-modal');
  alert('บันทึกชื่อเรียบร้อยแล้ว');
}

function openChangePasswordModal() {
  const form = document.getElementById('changePasswordForm');
  if (form) form.reset();
  const errorEl = document.getElementById('passwordModalError');
  if (errorEl) errorEl.textContent = '';
  openModal('change-password-modal');
}

async function handleSavePassword(e) {
  e.preventDefault();
  const currentPass = document.getElementById('currentPassword').value;
  const newPass = document.getElementById('newPassword').value;
  const confirmPass = document.getElementById('confirmNewPassword').value;
  const errorEl = document.getElementById('passwordModalError');

  errorEl.textContent = '';

  if (!currentPass || !newPass || !confirmPass) {
    errorEl.textContent = 'กรุณากรอกข้อมูลให้ครบถ้วน';
    return;
  }

  if (newPass.length < 6) {
    errorEl.textContent = 'รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร';
    return;
  }

  if (newPass !== confirmPass) {
    errorEl.textContent = 'รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน';
    return;
  }

  // Verify current password
  let currentUser = {};
  try {
    currentUser = JSON.parse(localStorage.getItem('bottle2cash_current_user')) || {};
  } catch(e) {}

  const currentPassHash = await hashPassword(currentPass);
  if (currentUser.passwordHash && currentUser.passwordHash !== currentPassHash) {
    errorEl.textContent = 'รหัสผ่านปัจจุบันไม่ถูกต้อง';
    return;
  }

  // Hash new password
  const newPassHash = await hashPassword(newPass);
  currentUser.passwordHash = newPassHash;
  localStorage.setItem('bottle2cash_current_user', JSON.stringify(currentUser));

  // Update in bottle2cash_users array
  try {
    let users = JSON.parse(localStorage.getItem('bottle2cash_users')) || [];
    const idx = users.findIndex(u => u.username && currentUser.username && u.username.toLowerCase() === currentUser.username.toLowerCase());
    if (idx !== -1) {
      users[idx].passwordHash = newPassHash;
      localStorage.setItem('bottle2cash_users', JSON.stringify(users));
    }
  } catch(e) {}

  closeModal('change-password-modal');
  alert('เปลี่ยนรหัสผ่านเรียบร้อยแล้ว');
}
