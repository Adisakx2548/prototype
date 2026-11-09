// Dashboard Chart Initialization

document.addEventListener('DOMContentLoaded', () => {
  // Sync Welcome Name
  const currentUserStr = localStorage.getItem('bottle2cash_current_user');
  if (currentUserStr) {
    try {
      const user = JSON.parse(currentUserStr);
      const welcomeEl = document.getElementById('dashWelcomeName');
      if (welcomeEl && user.name) {
        welcomeEl.textContent = user.name;
      }
    } catch (e) {
      console.error(e);
    }
  }

  const chartCanvas = document.getElementById('recycleWeekChart');
  if (!chartCanvas) return;

  const ctx = chartCanvas.getContext('2d');
  
  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'],
      datasets: [{
        label: 'จำนวนขวด (ขวด)',
        data: [7, 11, 3, 9, 15, 5, 8],
        backgroundColor: '#B0BEC5',
        hoverBackgroundColor: '#087F5B',
        borderRadius: 4,
        barThickness: 28,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#17231F',
          titleFont: { family: 'Noto Sans Thai' },
          bodyFont: { family: 'Noto Sans Thai' },
          callbacks: {
            label: function(context) {
              return ' ' + context.parsed.y + ' ขวด';
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            display: false
          },
          ticks: {
            font: { family: 'Noto Sans Thai', size: 12 },
            color: '#66736D'
          }
        },
        y: {
          beginAtZero: true,
          max: 20,
          ticks: {
            stepSize: 5,
            font: { family: 'Noto Sans Thai', size: 12 },
            color: '#66736D'
          },
          grid: {
            color: '#E5E7EB'
          }
        }
      }
    }
  });
});
