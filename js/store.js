/**
 * Bottle2Cash — Store Main Controller (store.js)
 * จัดการหน้าหลักระบบสแกนและตรวจสอบคูปองร้านค้า
 * รองรับสถานะตรวจสอบครบ 5 สถานะ ป้องกันการใช้ซ้ำ และตรวจสอบความเป็นเจ้าของคูปอง
 */

// ข้อมูลคูปองตัวอย่างสำหรับทดสอบสถานะต่าง ๆ ในระบบ
const SEED_TEST_COUPONS = [
  {
    id: 'UP-ABC12345',
    title: 'ส่วนลด 20 บาท เครื่องดื่มทุกเมนู',
    storeId: 'S-01',
    storeName: 'ร้านเครื่องดื่มและเบเกอรี่ ICT',
    studentId: '67021332',
    studentName: 'ฟิโลโฟก',
    status: 'active',
    expiryDate: '31 ธ.ค. 2569',
    claimedAt: '10 พ.ย. 2569 10:00 น.'
  },
  {
    id: 'UP-USED8888',
    title: 'ส่วนลด 20 บาท เครื่องดื่มทุกเมนู',
    storeId: 'S-01',
    storeName: 'ร้านเครื่องดื่มและเบเกอรี่ ICT',
    studentId: '65810081',
    studentName: 'นายธนกช ไชย',
    status: 'used',
    expiryDate: '31 ธ.ค. 2569',
    claimedAt: '8 พ.ย. 2569 14:00 น.',
    redeemedAt: '9 พ.ย. 2569 11:30 น.',
    redeemedStore: 'ร้านเครื่องดื่มและเบเกอรี่ ICT'
  },
  {
    id: 'UP-EXP99999',
    title: 'ส่วนลด 15 บาท ขนมปังปิ้งเนยนม',
    storeId: 'S-01',
    storeName: 'ร้านเครื่องดื่มและเบเกอรี่ ICT',
    studentId: '6782',
    studentName: 'นิธิภาสตร์ ชัย02',
    status: 'expired',
    expiryDate: '1 พ.ย. 2569',
    claimedAt: '25 ต.ค. 2569 09:15 น.'
  },
  {
    id: 'UP-COOP7777',
    title: 'ส่วนลด 30 บาท ศูนย์อาหารสหกรณ์',
    storeId: 'S-02',
    storeName: 'ศูนย์อาหารสหกรณ์ Co-Op ICT',
    studentId: '67021332',
    studentName: 'ฟิโลโฟก',
    status: 'active',
    expiryDate: '31 ธ.ค. 2569',
    claimedAt: '10 พ.ย. 2569 12:00 น.'
  }
];

// ตัวแปรสถานะ
let currentStore = null;
let currentCheckedCoupon = null;
let isSubmitting = false;

// เริ่มต้นโหลดข้อมูล
document.addEventListener('DOMContentLoaded', () => {
  currentStore = getCurrentStoreSession();
  if (!currentStore) {
    window.location.replace('store-login.html');
    return;
  }

  initSeedCoupons();
  renderStoreHeaderInfo();
  renderStoreHistory();
  lucide.createIcons();
});

// Seed คูปองลง localStorage หากยังไม่มี
function initSeedCoupons() {
  if (!localStorage.getItem('bottle2cash_system_coupons_v1')) {
    localStorage.setItem('bottle2cash_system_coupons_v1', JSON.stringify(SEED_TEST_COUPONS));
  }
}

// ดึงรายการคูปองทั้งหมด (รวมจากทั้งระบบส่วนกลางและที่นิสิตกดแลกมา)
function getAllCoupons() {
  initSeedCoupons();
  let coupons = [];
  try {
    const rawSystem = localStorage.getItem('bottle2cash_system_coupons_v1');
    if (rawSystem) coupons = JSON.parse(rawSystem);
  } catch (e) {
    coupons = [...SEED_TEST_COUPONS];
  }

  // ดึงคูปองที่นิสิตแลกจากหน้านิสิต (bottle2cash_coupons)
  try {
    const rawStudent = localStorage.getItem('bottle2cash_coupons');
    if (rawStudent) {
      const studentCoupons = JSON.parse(rawStudent);
      studentCoupons.forEach(sc => {
        // ตรวจสอบว่ามีอยู่ใน coupons หรือยัง
        if (!coupons.some(c => c.id === sc.id)) {
          coupons.push({
            id: sc.id,
            title: sc.title,
            storeId: 'S-01', // กำหนดค่าเริ่มต้นสำหรับคูปองที่แลก
            storeName: sc.store || 'ร้านเครื่องดื่มและเบเกอรี่ ICT',
            studentId: '67021332',
            studentName: 'ฟิโลโฟก',
            status: sc.status || 'active',
            expiryDate: '31 ธ.ค. 2569',
            claimedAt: sc.claimedAt || '10 พ.ย. 2569',
            redeemedAt: sc.redeemedAt,
            redeemedStore: sc.redeemedStore
          });
        }
      });
    }
  } catch (e) {
    console.error('Error loading student coupons', e);
  }

  return coupons;
}

// บันทึกรายการคูปองกลับลง storage
function saveAllCoupons(coupons) {
  localStorage.setItem('bottle2cash_system_coupons_v1', JSON.stringify(coupons));

  // อัปเดตฝั่งนิสิตด้วยหากตรงกัน
  try {
    const rawStudent = localStorage.getItem('bottle2cash_coupons');
    if (rawStudent) {
      const studentCoupons = JSON.parse(rawStudent);
      let updated = false;
      studentCoupons.forEach(sc => {
        const found = coupons.find(c => c.id === sc.id);
        if (found) {
          sc.status = found.status;
          sc.redeemedAt = found.redeemedAt;
          sc.redeemedStore = found.redeemedStore;
          updated = true;
        }
      });
      if (updated) {
        localStorage.setItem('bottle2cash_coupons', JSON.stringify(studentCoupons));
      }
    }
  } catch (e) {
    console.error('Error syncing student coupons', e);
  }
}

// แสดงข้อมูลส่วนหัวร้านค้า
function renderStoreHeaderInfo() {
  if (!currentStore) return;

  const handleEl = document.getElementById('storeHeaderHandle');
  const titleEl = document.getElementById('storeHeaderTitle');
  const subtitleEl = document.getElementById('storeHeaderSubtitle');
  const mobileTitleEl = document.getElementById('storeMobileTitle');
  const mobileHandleEl = document.getElementById('storeMobileHandle');

  if (handleEl) handleEl.textContent = currentStore.handle || `@${currentStore.username}`;
  if (titleEl) titleEl.textContent = 'ระบบสแกนและตรวจสอบคูปองร้านค้า';
  if (subtitleEl) subtitleEl.textContent = `${currentStore.category || 'เครื่องดื่มและเบเกอรี่'} · ระบบตรวจสอบสิทธิ์ ICT`;
  if (mobileTitleEl) mobileTitleEl.textContent = currentStore.name || 'ระบบสแกนคูปองร้านค้า';
  if (mobileHandleEl) mobileHandleEl.textContent = currentStore.handle || `@${currentStore.username}`;
}

// ตรวจสอบคูปองตามรหัส
function handleCheckCoupon(codeOverride) {
  const inputEl = document.getElementById('couponCodeInput');
  const code = (codeOverride || (inputEl ? inputEl.value : '')).trim().toUpperCase();

  const resultContainer = document.getElementById('couponResultContainer');
  if (!resultContainer) return;

  if (!code) {
    alert('กรุณากรอกรหัสคูปอง');
    return;
  }

  if (inputEl) inputEl.value = code;

  // ค้นหาคูปองจากระบบ
  const allCoupons = getAllCoupons();
  const coupon = allCoupons.find(c => c.id.toUpperCase() === code);

  currentCheckedCoupon = null;
  resultContainer.style.display = 'block';

  // 1. ตรวจสอบสถานะ: ไม่พบรหัสคูปอง
  if (!coupon) {
    renderCouponResult({
      status: 'not_found',
      code: code,
      title: 'ไม่พบรหัสคูปอง',
      message: `ไม่พบข้อมูลรหัสคูปอง "${code}" ในระบบ กรุณาตรวจสอบรหัสคูปองใหม่อีกครั้ง`
    });
    return;
  }

  // 2. ตรวจสอบสถานะ: คูปองไม่ใช่ของร้านค้านี้ (Store Mismatch)
  // ร้านค้า A ต้องไม่สามารถใช้คูปองของร้านค้า B ได้
  const isMatchStore = (coupon.storeId === currentStore.id) ||
                       (coupon.storeName && coupon.storeName.includes(currentStore.category)) ||
                       (coupon.storeName && currentStore.name.includes(coupon.storeName));

  if (!isMatchStore) {
    renderCouponResult({
      status: 'mismatch',
      code: coupon.id,
      title: 'คูปองไม่ใช่ของร้านค้านี้',
      message: `คูปองนี้เป็นสิทธิประโยชน์ของ "${coupon.storeName || 'ร้านค้าอื่น'}" ไม่สามารถนำมาใช้สิทธิ์ ณ ร้านค้านี้ได้`,
      coupon: coupon
    });
    return;
  }

  // 3. ตรวจสอบสถานะ: คูปองถูกใช้แล้ว
  if (coupon.status === 'used') {
    renderCouponResult({
      status: 'used',
      code: coupon.id,
      title: 'คูปองถูกใช้แล้ว',
      message: `คูปองนี้ถูกนำมาใช้สิทธิ์ไปแล้ว เมื่อ ${coupon.redeemedAt || 'ไม่ระบุวันเวลา'} ณ ${coupon.redeemedStore || currentStore.name}`,
      coupon: coupon
    });
    return;
  }

  // 4. ตรวจสอบสถานะ: คูปองหมดอายุ
  if (coupon.status === 'expired') {
    renderCouponResult({
      status: 'expired',
      code: coupon.id,
      title: 'คูปองหมดอายุ',
      message: `คูปองนี้หมดอายุการใช้งานแล้ว (หมดเขตเมื่อ ${coupon.expiryDate || 'ไม่ระบุวันหมดอายุ'}) ไม่สามารถใช้สิทธิ์ได้`,
      coupon: coupon
    });
    return;
  }

  // 5. ตรวจสอบสถานะ: คูปองถูกต้องและพร้อมใช้งาน
  currentCheckedCoupon = coupon;
  renderCouponResult({
    status: 'valid',
    code: coupon.id,
    title: 'คูปองถูกต้องและพร้อมใช้งาน',
    message: 'คูปองนี้ผ่านการตรวจสอบสิทธิ์ความถูกต้องและพร้อมสำหรับการใช้สิทธิ์',
    coupon: coupon
  });
}

// เรนเดอร์ผลการตรวจสอบคูปอง
function renderCouponResult(data) {
  const container = document.getElementById('couponResultContainer');
  if (!container) return;

  let bannerClass = '';
  let bannerIcon = '';
  let showConfirmBtn = false;

  switch (data.status) {
    case 'valid':
      bannerClass = 'status-valid';
      bannerIcon = 'circle-check';
      showConfirmBtn = true;
      break;
    case 'used':
      bannerClass = 'status-used';
      bannerIcon = 'circle-alert';
      break;
    case 'expired':
      bannerClass = 'status-expired';
      bannerIcon = 'triangle-alert';
      break;
    case 'not_found':
      bannerClass = 'status-not-found';
      bannerIcon = 'circle-x';
      break;
    case 'mismatch':
      bannerClass = 'status-mismatch';
      bannerIcon = 'shield-alert';
      break;
  }

  let detailsHtml = '';
  if (data.coupon) {
    detailsHtml = `
      <div class="coupon-details-grid">
        <div class="coupon-detail-item">
          <span class="coupon-detail-label">รหัสคูปอง</span>
          <span class="coupon-detail-value" style="font-family: monospace; color: var(--color-primary);">${data.coupon.id}</span>
        </div>
        <div class="coupon-detail-item">
          <span class="coupon-detail-label">รายการสิทธิประโยชน์</span>
          <span class="coupon-detail-value">${data.coupon.title}</span>
        </div>
        <div class="coupon-detail-item">
          <span class="coupon-detail-label">รหัสนิสิตผู้ถือสิทธิ์</span>
          <span class="coupon-detail-value">${data.coupon.studentId || '-'} (${data.coupon.studentName || '-'})</span>
        </div>
        <div class="coupon-detail-item">
          <span class="coupon-detail-label">วันหมดอายุ</span>
          <span class="coupon-detail-value">${data.coupon.expiryDate || '31 ธ.ค. 2569'}</span>
        </div>
      </div>
    `;
  }

  let actionsHtml = '';
  if (showConfirmBtn) {
    actionsHtml = `
      <div class="coupon-actions-row">
        <button type="button" class="btn btn-secondary" onclick="resetCouponCheck()" style="border-radius: 20px;">
          <span>ยกเลิก</span>
        </button>
        <button type="button" id="confirmRedeemBtn" class="btn-confirm-redeem" onclick="confirmCouponRedemption()">
          <i data-lucide="check" style="width: 18px; height: 18px;"></i>
          <span>ยืนยันการใช้สิทธิ์</span>
        </button>
      </div>
    `;
  } else {
    actionsHtml = `
      <div class="coupon-actions-row">
        <button type="button" class="btn btn-secondary" onclick="resetCouponCheck()" style="border-radius: 20px;">
          <span>ปิดผลการตรวจสอบ</span>
        </button>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="coupon-status-banner ${bannerClass}">
      <i data-lucide="${bannerIcon}" style="width: 22px; height: 22px; flex-shrink: 0; margin-top: 1px;"></i>
      <div>
        <div style="font-weight: 700; margin-bottom: 2px;">${data.title}</div>
        <div>${data.message}</div>
      </div>
    </div>
    ${detailsHtml}
    ${actionsHtml}
  `;

  lucide.createIcons();
}

// ยืนยันการตัดสิทธิ์คูปอง (พร้อมป้องกันการกดยืนยันซ้ำและการยืนยันพร้อมกัน)
async function confirmCouponRedemption() {
  if (!currentCheckedCoupon || isSubmitting) return;

  const confirmBtn = document.getElementById('confirmRedeemBtn');
  if (confirmBtn) {
    confirmBtn.disabled = true;
    confirmBtn.innerHTML = '<span class="loading-spinner"></span> <span>กำลังประมวลผล...</span>';
  }

  isSubmitting = true;

  try {
    // 1. ตรวจสอบสถานะล่าสุดจากระบบแบบ Real-time Atomic Check ก่อนบันทึก
    const allCoupons = getAllCoupons();
    const latestCoupon = allCoupons.find(c => c.id === currentCheckedCoupon.id);

    if (!latestCoupon) {
      alert('ไม่พบข้อมูลคูปองในระบบ');
      resetCouponCheck();
      return;
    }

    if (latestCoupon.status === 'used') {
      alert(`คูปองนี้ถูกใช้งานไปแล้วเมื่อ ${latestCoupon.redeemedAt || ''} ไม่สามารถยืนยันซ้ำได้`);
      handleCheckCoupon(latestCoupon.id);
      return;
    }

    // 2. ดำเนินการตัดสิทธิ์คูปอง
    const now = new Date();
    const dateFormatted = now.toLocaleDateString('th-TH', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }) + ' ' + now.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.';

    latestCoupon.status = 'used';
    latestCoupon.redeemedAt = dateFormatted;
    latestCoupon.redeemedStore = currentStore.name;
    latestCoupon.redeemedStoreId = currentStore.id;

    saveAllCoupons(allCoupons);

    // 3. บันทึกประวัติของร้านค้านี้
    const historyKey = `bottle2cash_store_history_${currentStore.id}`;
    let history = [];
    try {
      const raw = localStorage.getItem(historyKey);
      if (raw) history = JSON.parse(raw);
    } catch (e) {
      history = [];
    }

    const newHistoryItem = {
      id: 'RC-' + Date.now().toString().slice(-6),
      timestamp: dateFormatted,
      couponCode: latestCoupon.id,
      rewardTitle: latestCoupon.title,
      studentId: latestCoupon.studentId || '-',
      studentName: latestCoupon.studentName || '-',
      result: 'ผ่านการตรวจสอบ'
    };

    history.unshift(newHistoryItem);
    localStorage.setItem(historyKey, JSON.stringify(history));

    // 4. บันทึกเข้าประวัติธุรกรรมส่วนกลาง (admin-reports.html)
    try {
      const rawReports = localStorage.getItem('bottle2cash_admin_reports');
      let reports = rawReports ? JSON.parse(rawReports) : [];
      reports.unshift({
        id: 'TX-' + Math.floor(1000 + Math.random() * 9000),
        date: dateFormatted,
        user: latestCoupon.studentId || '-',
        type: 'ใช้สิทธิ์ที่หน้าร้าน',
        point: '0 แต้ม',
        location: currentStore.name,
        bottle: latestCoupon.title,
        result: 'ผ่าน'
      });
      localStorage.setItem('bottle2cash_admin_reports', JSON.stringify(reports));
    } catch (e) {
      console.error('Error logging to central reports', e);
    }

    // 5. แจ้งเตือนสำเร็จและรีเฟรชหน้าจอ
    renderStoreHistory();
    renderRedeemSuccess(newHistoryItem);

  } catch (err) {
    console.error('Redeem error:', err);
    alert('เกิดข้อผิดพลาดในการยืนยันสิทธิ์ กรุณาลองใหม่อีกครั้ง');
  } finally {
    isSubmitting = false;
  }
}

// แสดงสถานะสำเร็จเมื่อตัดสิทธิ์เรียบร้อย
function renderRedeemSuccess(item) {
  const container = document.getElementById('couponResultContainer');
  if (!container) return;

  container.innerHTML = `
    <div class="coupon-status-banner status-valid" style="background-color: #E6F8F0; border-color: #A3E5C8;">
      <i data-lucide="circle-check" style="width: 24px; height: 24px; color: var(--color-primary); flex-shrink: 0;"></i>
      <div>
        <div style="font-weight: 700; font-size: 15px; margin-bottom: 2px;">ยืนยันการใช้สิทธิ์สำเร็จเรียบร้อยแล้ว</div>
        <div>บันทึกข้อมูลและตัดสิทธิ์คูปองรหัส <strong>${item.couponCode}</strong> เรียบร้อยแล้ว</div>
      </div>
    </div>
    <div class="coupon-actions-row">
      <button type="button" class="btn btn-primary" onclick="resetCouponCheck()" style="border-radius: 20px;">
        <i data-lucide="plus" style="width: 16px; height: 16px;"></i>
        <span>ตรวจสอบคูปองถัดไป</span>
      </button>
    </div>
  `;

  const inputEl = document.getElementById('couponCodeInput');
  if (inputEl) inputEl.value = '';

  lucide.createIcons();
}

// รีเซ็ตกล่องตรวจสอบคูปอง
function resetCouponCheck() {
  currentCheckedCoupon = null;
  const container = document.getElementById('couponResultContainer');
  const inputEl = document.getElementById('couponCodeInput');
  if (container) {
    container.style.display = 'none';
    container.innerHTML = '';
  }
  if (inputEl) {
    inputEl.value = '';
    inputEl.focus();
  }
}

// ดึงและแสดงประวัติการรับคูปอง ณ ร้านค้านี้
function renderStoreHistory() {
  if (!currentStore) return;

  const historyKey = `bottle2cash_store_history_${currentStore.id}`;
  let history = [];
  try {
    const raw = localStorage.getItem(historyKey);
    if (raw) history = JSON.parse(raw);
  } catch (e) {
    history = [];
  }

  const countBadge = document.getElementById('storeHistoryCount');
  if (countBadge) {
    countBadge.textContent = `ยืนยันแล้ว ${history.length} รายการ`;
  }

  const tableBody = document.getElementById('storeHistoryTableBody');
  const emptyState = document.getElementById('storeHistoryEmptyState');
  const tableContainer = document.getElementById('storeTableContainer');

  if (!tableBody || !emptyState || !tableContainer) return;

  if (history.length === 0) {
    tableContainer.style.display = 'none';
    emptyState.style.display = 'flex';
  } else {
    tableContainer.style.display = 'block';
    emptyState.style.display = 'none';

    tableBody.innerHTML = history.map(item => `
      <tr>
        <td style="color: var(--color-text-muted);">${item.timestamp}</td>
        <td style="font-family: monospace; font-weight: 600; color: var(--color-primary);">${item.couponCode}</td>
        <td style="font-weight: 500;">${item.rewardTitle}</td>
        <td>${item.studentId}</td>
        <td>
          <span style="display: inline-flex; align-items: center; gap: 6px; color: var(--color-success); font-weight: 600; background-color: var(--color-primary-soft); padding: 4px 10px; border-radius: 12px; font-size: 12.5px;">
            <i data-lucide="check" style="width: 14px; height: 14px;"></i>
            ${item.result}
          </span>
        </td>
      </tr>
    `).join('');
  }

  lucide.createIcons();
}

// ตัวแปรสำหรับตัวสแกนกล้องคิวอาร์โค้ดจริง
let html5QrScannerInstance = null;
let isScannerRunning = false;

// เปิดหน้าต่างและเริ่มการทำงานของกล้องสแกนคิวอาร์โค้ดจริง
async function openCameraScanModal() {
  const modal = document.getElementById('cameraScanModal');
  if (!modal) return;

  modal.classList.add('active');
  lucide.createIcons();

  updateScannerStatus('loading', 'กำลังเชื่อมต่อและเปิดกล้อง...');

  // หยุดตัวสแกนเดิมหากทำงานอยู่
  await stopCameraScanner();

  try {
    if (typeof Html5Qrcode === 'undefined') {
      throw new Error('ไม่พบไลบรารีสแกนคิวอาร์โค้ด');
    }

    html5QrScannerInstance = new Html5Qrcode('qr-camera-viewport');

    const config = {
      fps: 10,
      qrbox: { width: 250, height: 250 },
      aspectRatio: 1.0
    };

    await html5QrScannerInstance.start(
      { facingMode: 'environment' },
      config,
      (decodedText, decodedResult) => {
        // เมื่อสแกนคิวอาร์โค้ดสำเร็จ
        console.log('Scanned QR:', decodedText);
        stopCameraScanner().then(() => {
          closeCameraScanModal();
          handleCheckCoupon(decodedText);
        });
      },
      (errorMessage) => {
        // ข้อผิดพลาดระหว่างแต่ละเฟรมภาพ (มองข้าม)
      }
    );

    isScannerRunning = true;
    updateScannerStatus('active', 'กล้องพร้อมทำงาน วางคิวอาร์โค้ดให้อยู่ในกรอบ');

  } catch (err) {
    console.warn('Camera error:', err);
    isScannerRunning = false;
    updateScannerStatus('error', 'ไม่สามารถเข้าถึงกล้องได้ (กรุณาอนุญาตการใช้กล้อง หรือเลือกไฟล์รูปภาพด้านล่าง)');
  }
}

// หยุดการทำงานของกล้องสแกน
async function stopCameraScanner() {
  if (html5QrScannerInstance) {
    try {
      if (html5QrScannerInstance.isScanning || isScannerRunning) {
        await html5QrScannerInstance.stop();
      }
      html5QrScannerInstance.clear();
    } catch (e) {
      console.warn('Error stopping scanner:', e);
    } finally {
      html5QrScannerInstance = null;
      isScannerRunning = false;
    }
  }
}

// ปิดหน้าต่างสแกนและหยุดกล้อง
async function closeCameraScanModal() {
  await stopCameraScanner();
  const modal = document.getElementById('cameraScanModal');
  if (modal) modal.classList.remove('active');
}

// อัปเดตสถานะการทำงานของตัวสแกน
function updateScannerStatus(type, message) {
  const indicator = document.getElementById('scannerStatusIndicator');
  const textEl = document.getElementById('scannerStatusText');
  if (!indicator || !textEl) return;

  indicator.className = 'scanner-status-indicator';
  if (type === 'active') {
    indicator.classList.add('active');
    indicator.innerHTML = '<i data-lucide="video" style="width: 16px; height: 16px;"></i> <span>' + message + '</span>';
  } else if (type === 'error') {
    indicator.classList.add('error');
    indicator.innerHTML = '<i data-lucide="video-off" style="width: 16px; height: 16px;"></i> <span>' + message + '</span>';
  } else {
    indicator.classList.add('active');
    indicator.innerHTML = '<i data-lucide="loader-circle" style="width: 16px; height: 16px;"></i> <span>' + message + '</span>';
  }
  lucide.createIcons();
}

// ยืนยันการออกจากระบบร้านค้า (รองรับทั้ง Modal ในแอป และ Mobile WebApp)
function confirmStoreLogout() {
  const modal = document.getElementById('store-logout-modal');
  if (modal) {
    modal.classList.add('active');
    if (window.lucide) lucide.createIcons();
  } else {
    processStoreLogout();
  }
}

// ปิดหน้าต่างยืนยันออกจากระบบร้านค้า
function closeStoreLogoutModal() {
  const modal = document.getElementById('store-logout-modal');
  if (modal) {
    modal.classList.remove('active');
  }
}
