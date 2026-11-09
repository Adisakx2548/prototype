// Rewards & Coupons Controller

let userPoints = parseInt(localStorage.getItem('bottle2cash_points')) || 1000;
let ownedCoupons = JSON.parse(localStorage.getItem('bottle2cash_coupons')) || [];
let selectedRewardToClaim = null;

function switchRewardsTab(tabName) {
  const storeTabBtn = document.getElementById('tabStoreBtn');
  const ownedTabBtn = document.getElementById('tabOwnedBtn');
  const storeSection = document.getElementById('storeRewardsSection');
  const ownedSection = document.getElementById('ownedCouponsSection');

  if (tabName === 'store') {
    storeTabBtn.classList.add('active');
    ownedTabBtn.classList.remove('active');
    storeSection.style.display = 'grid';
    ownedSection.style.display = 'none';
  } else {
    storeTabBtn.classList.remove('active');
    ownedTabBtn.classList.add('active');
    storeSection.style.display = 'none';
    ownedSection.style.display = 'block';
    renderOwnedCoupons();
  }
}

function updatePointsDisplay() {
  const pointsEl = document.getElementById('headerUserPoints');
  if (pointsEl) {
    pointsEl.textContent = userPoints.toLocaleString();
  }
  const couponCountBadge = document.getElementById('ownedCouponsCount');
  if (couponCountBadge) {
    couponCountBadge.textContent = ownedCoupons.length;
  }
  localStorage.setItem('bottle2cash_points', userPoints);
  localStorage.setItem('bottle2cash_coupons', JSON.stringify(ownedCoupons));
}

function promptClaimReward(title, cost, store) {
  selectedRewardToClaim = { title, cost, store };
  
  if (userPoints < cost) {
    alert('ขออภัย คุณมีคะแนนสะสมไม่เพียงพอสำหรับการแลกรางวัลนี้');
    return;
  }

  const titleEl = document.getElementById('claimModalRewardTitle');
  const costEl = document.getElementById('claimModalCost');
  const remainEl = document.getElementById('claimModalRemainPoints');

  if (titleEl) titleEl.textContent = title;
  if (costEl) costEl.textContent = cost + ' คะแนน';
  if (remainEl) remainEl.textContent = (userPoints - cost).toLocaleString() + ' คะแนน';

  openModal('claim-reward-modal');
}

function confirmClaimReward() {
  if (!selectedRewardToClaim) return;
  
  if (userPoints < selectedRewardToClaim.cost) {
    alert('คะแนนสะสมไม่เพียงพอ');
    closeModal('claim-reward-modal');
    return;
  }

  userPoints -= selectedRewardToClaim.cost;
  const newCoupon = {
    id: 'CPN-' + Math.floor(100000 + Math.random() * 900000),
    title: selectedRewardToClaim.title,
    store: selectedRewardToClaim.store,
    claimedAt: new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }),
    status: 'active'
  };

  ownedCoupons.unshift(newCoupon);
  updatePointsDisplay();
  closeModal('claim-reward-modal');

  // Show success modal
  const successCodeEl = document.getElementById('successCouponCode');
  if (successCodeEl) successCodeEl.textContent = newCoupon.id;
  openModal('claim-success-modal');
}

function renderOwnedCoupons() {
  const container = document.getElementById('ownedCouponsGrid');
  const emptyState = document.getElementById('ownedCouponsEmptyState');

  if (!container || !emptyState) return;

  if (ownedCoupons.length === 0) {
    container.style.display = 'none';
    emptyState.style.display = 'flex';
  } else {
    container.style.display = 'grid';
    emptyState.style.display = 'none';

    container.innerHTML = ownedCoupons.map(cpn => `
      <div class="coupon-card">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
          <span class="badge badge-success">
            <i data-lucide="circle-check" style="width:12px;height:12px;"></i>
            <span>ใช้งานได้</span>
          </span>
          <span style="font-size: 11px; color: var(--color-text-muted);">แลกเมื่อ ${cpn.claimedAt}</span>
        </div>
        <h3 class="reward-title">${cpn.title}</h3>
        <span class="reward-store">
          <i data-lucide="store" style="width:14px;height:14px;"></i>
          <span>${cpn.store}</span>
        </span>
        <div class="coupon-code-box">${cpn.id}</div>
        <p style="font-size: 12px; color: var(--color-text-muted); text-align: center; margin-bottom: 8px;">
          แสดงรหัสนี้แก่พนักงานที่หน้าร้านเพื่อรับสิทธิ์
        </p>
        <button type="button" class="btn btn-secondary btn-full" style="font-size: 13px; border-radius: 18px; padding: 8px 14px;" onclick="showCouponQrCode('${cpn.id}', '${cpn.title}')">
          <i data-lucide="qr-code" style="width: 15px; height: 15px;"></i>
          <span>แสดง QR Code สำหรับสแกน</span>
        </button>
      </div>
    `).join('');

    if (typeof lucide !== 'undefined') lucide.createIcons();
  }
}

function showCouponQrCode(code, title) {
  const titleEl = document.getElementById('qrModalRewardTitle');
  const codeEl = document.getElementById('qrModalCode');
  const qrContainer = document.getElementById('couponQrContainer');

  if (titleEl) titleEl.textContent = title;
  if (codeEl) codeEl.textContent = code;
  if (qrContainer) {
    qrContainer.innerHTML = '';
    if (typeof QRCode !== 'undefined') {
      new QRCode(qrContainer, {
        text: code,
        width: 168,
        height: 168,
        colorDark: "#087F5B",
        colorLight: "#FFFFFF",
        correctLevel: QRCode.CorrectLevel.H
      });
    }
  }

  if (typeof openModal === 'function') {
    openModal('coupon-qr-modal');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  updatePointsDisplay();
});
