// Sidebar Navigation & Shared Helper Functions

document.addEventListener('DOMContentLoaded', () => {
  // Highlight active menu
  const currentPath = window.location.pathname.split('/').pop() || 'dashboard.html';
  const navItems = document.querySelectorAll('.nav-item, .bottom-nav-item');
  
  navItems.forEach(item => {
    const href = item.getAttribute('href');
    if (href === currentPath || (currentPath === '' && href === 'dashboard.html')) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });

  // Render Lucide Icons
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  // Update current user details in sidebar
  syncSidebarUser();
});

function syncSidebarUser() {
  const currentUserStr = localStorage.getItem('bottle2cash_current_user');
  if (currentUserStr) {
    try {
      const user = JSON.parse(currentUserStr);
      const sidebarNames = document.querySelectorAll('.user-name-sm, .sidebar-username');
      sidebarNames.forEach(el => el.textContent = user.name || 'ผู้ใช้งาน');

      const sidebarRoles = document.querySelectorAll('.user-role-sm');
      sidebarRoles.forEach(el => el.textContent = user.studentId ? `รหัส ${user.studentId}` : 'นิสิต');
    } catch (e) {
      console.error('Error syncing user', e);
    }
  } else {
    // Fallback to name if present
    const savedName = localStorage.getItem('bottle2cash_name');
    if (savedName) {
      const sidebarNames = document.querySelectorAll('.user-name-sm');
      sidebarNames.forEach(el => el.textContent = savedName);
    }
  }
}

// Mobile Sidebar Toggle
function toggleMobileSidebar() {
  const sidebar = document.querySelector('.sidebar');
  if (sidebar) {
    sidebar.classList.toggle('mobile-open');
  }
}

// Close mobile sidebar when clicking outside on mobile
document.addEventListener('click', (e) => {
  const sidebar = document.querySelector('.sidebar');
  const toggleBtn = document.querySelector('.mobile-menu-toggle');
  if (sidebar && sidebar.classList.contains('mobile-open')) {
    if (!sidebar.contains(e.target) && (!toggleBtn || !toggleBtn.contains(e.target))) {
      sidebar.classList.remove('mobile-open');
    }
  }
});

// Logout confirmation modal helper
function confirmLogout() {
  const modal = document.getElementById('logout-modal');
  if (modal) {
    modal.classList.add('active');
  } else {
    if (confirm('คุณต้องการออกจากระบบหรือไม่?')) {
      executeLogout();
    }
  }
}

function closeLogoutModal() {
  const modal = document.getElementById('logout-modal');
  if (modal) {
    modal.classList.remove('active');
  }
}

function executeLogout() {
  // Clear session
  localStorage.removeItem('bottle2cash_current_user');
  localStorage.removeItem('bottle2cash_session');
  window.location.href = 'index.html';
}
