/**
 * Bottle2Cash — Admin Dashboard Chart & UI (admin-dashboard.js)
 * จัดการกราฟแนวโน้ม 7 วัน และกราฟวงแหวนจำแนกขวด PET & เกณฑ์คัดออก
 * ตรงตาม Wireframe admin-01-dashboard.jpg
 */

document.addEventListener('DOMContentLoaded', () => {
  highlightActiveAdminNav();
  initTrendLineChart();
  initBottleDonutChart();
  if (window.lucide) lucide.createIcons();
});

/**
 * 1. กราฟเส้นแนวโน้มการรับคืนขวด 7 วันล่าสุด
 * แกน Y: 0 ถึง 5, แกน X: 1 พ.ย. ถึง 7 พ.ย.
 * เส้นเชื่อมโยงจุดกลมโปร่งใสที่ค่า 0
 */
function initTrendLineChart() {
  const canvas = document.getElementById('trendChart');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');

  new Chart(ctx, {
    type: 'line',
    data: {
      labels: ['1 พ.ย.', '2 พ.ย.', '3 พ.ย.', '4 พ.ย.', '5 พ.ย.', '6 พ.ย.', '7 พ.ย.'],
      datasets: [{
        label: 'จำนวนขวด',
        data: [0, 0, 0, 0, 0, 0, 0],
        borderColor: '#2F3532',
        borderWidth: 1.5,
        fill: false,
        tension: 0,
        pointBackgroundColor: '#FFFFFF',
        pointBorderColor: '#2F3532',
        pointBorderWidth: 1.5,
        pointRadius: 4.5,
        pointHoverRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#2F3532',
          titleFont: { family: 'Noto Sans Thai', size: 12 },
          bodyFont: { family: 'Noto Sans Thai', size: 13 },
          padding: 8,
          displayColors: false,
          callbacks: {
            label: (ctx) => `${ctx.parsed.y} ขวด`
          }
        }
      },
      scales: {
        y: {
          min: 0,
          max: 5,
          ticks: {
            stepSize: 1,
            color: '#2F3532',
            font: { family: 'Noto Sans Thai', size: 11, weight: '500' }
          },
          grid: {
            color: '#E5E7EB',
            drawBorder: false
          }
        },
        x: {
          ticks: {
            color: '#2F3532',
            font: { family: 'Noto Sans Thai', size: 11, weight: '500' }
          },
          grid: { display: false }
        }
      }
    }
  });
}

/**
 * 2. กราฟวงแหวนสัดส่วนขวด PET และผลการตรวจจับ
 * วงแหวนสีเทา ตรงกลางระบุ "0" "ขวดรวม" ตามแบบจำลอง
 */
function initBottleDonutChart() {
  const canvas = document.getElementById('donutChart');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');

  new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['PET เล็ก 600ml', 'วัสดุไม่ใช่ PET', 'PET ใหญ่ 1500ml', 'ขวดเสียรูป/บุบ'],
      datasets: [{
        data: [1],
        backgroundColor: ['#D1D5DB'],
        borderWidth: 0,
        hoverOffset: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '76%',
      plugins: {
        legend: { display: false },
        tooltip: { enabled: false }
      }
    }
  });
}
