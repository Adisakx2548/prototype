// History Table Controller

const historyRecords = [
  {
    id: 1,
    datetime: '10 ต.ค. 2569 14:20 น.',
    machine: 'ขวด PET ใส / RVM-01 (คณะ ICT)',
    count: '1 ขวด',
    points: '+10 คะแนน',
    status: 'pass'
  },
  {
    id: 2,
    datetime: '9 ต.ค. 2569 16:40 น.',
    machine: 'ขวด PET ใส / RVM-01 (คณะ ICT)',
    count: '1 ขวด',
    points: '+10 คะแนน',
    status: 'pass'
  },
  {
    id: 3,
    datetime: '8 ต.ค. 2569 11:05 น.',
    machine: 'ขวด PET ใส / RVM-02 (โรงอาหารกลาง)',
    count: '2 ขวด',
    points: '+20 คะแนน',
    status: 'pass'
  },
  {
    id: 4,
    datetime: '7 ต.ค. 2569 09:15 น.',
    machine: 'ขวดมีฉลากสีเข้ม / RVM-01 (คณะ ICT)',
    count: '1 ขวด',
    points: '0 คะแนน',
    status: 'fail'
  }
];

let currentFilter = 'all'; // all | pass | fail | empty

function applyFilter(filterVal) {
  currentFilter = filterVal;
  renderHistoryTable();
}

function renderHistoryTable() {
  const tbody = document.getElementById('historyTableBody');
  const emptyState = document.getElementById('historyEmptyState');
  const tableContainer = document.getElementById('historyTable');

  if (!tbody || !emptyState) return;

  let filtered = [];
  if (currentFilter === 'all') {
    filtered = historyRecords;
  } else if (currentFilter === 'pass') {
    filtered = historyRecords.filter(r => r.status === 'pass');
  } else if (currentFilter === 'fail') {
    filtered = historyRecords.filter(r => r.status === 'fail');
  } else if (currentFilter === 'empty') {
    filtered = [];
  }

  tbody.innerHTML = '';

  if (filtered.length === 0) {
    tableContainer.style.display = 'none';
    emptyState.style.display = 'flex';
  } else {
    tableContainer.style.display = 'table';
    emptyState.style.display = 'none';

    filtered.forEach((item, index) => {
      const tr = document.createElement('tr');
      const statusBadge = item.status === 'pass'
        ? '<span class="badge badge-success"><i data-lucide="circle-check" style="width:14px;height:14px;"></i> ผ่าน</span>'
        : '<span class="badge badge-danger"><i data-lucide="circle-x" style="width:14px;height:14px;"></i> ไม่ผ่าน</span>';

      tr.innerHTML = `
        <td style="font-weight: 600; color: #64748B;">${item.id}</td>
        <td>${item.datetime}</td>
        <td>${item.machine}</td>
        <td>${item.count}</td>
        <td style="font-weight: 600; color: ${item.status === 'pass' ? 'var(--color-primary)' : 'var(--color-text-muted)'};">${item.points}</td>
        <td>${statusBadge}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  renderHistoryTable();
});
