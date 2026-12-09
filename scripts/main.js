// Shared UI helpers: panel switching, table rendering, sorting and clipboard export.

const PANELS = ['extractor', 'requestExtractor', 'cartExtractor'];

// Shows one extractor panel and hides the others. Clicking the open tab again hides it.
function showPanel(id) {
  const target = document.getElementById(id);
  const wasVisible = target.style.display !== 'none';
  PANELS.forEach(p => { document.getElementById(p).style.display = 'none'; });
  target.style.display = wasVisible ? 'none' : 'block';
}

function toggleExtractor()    { showPanel('extractor'); }
function toggleExtractorRequests() { showPanel('requestExtractor'); }
function toggleExtractorCart() { showPanel('cartExtractor'); }

// Replaces the table body with one row per entry. Uses textContent, never innerHTML,
// because the cell values come straight from pasted text.
function renderRows(tableId, rows, emptyMessage) {
  const tbody = document.getElementById(tableId).querySelector('tbody');
  tbody.innerHTML = '';
  if (rows.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = document.getElementById(tableId).querySelectorAll('th').length;
    td.textContent = emptyMessage || 'Nothing found';
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }
  rows.forEach(cells => {
    const tr = document.createElement('tr');
    cells.forEach(value => {
      const td = document.createElement('td');
      td.textContent = value;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
}

// Column layout of the target Excel tracker: which table column goes to which sheet column
// (0 = A, 1 = B, ...). Columns not listed stay empty.
const EXPORT_LAYOUTS = {
  resultTablePR:  { width: 16, map: { 0: 0, 1: 13, 2: 14, 3: 7, 4: 3 }, dateColumn: 6 },
  resultTableRequest: { width: 8,  map: { 0: 3, 1: 0, 2: 7 } },
  resultTableCart: { width: 11, map: { 0: 3, 1: 0, 2: 7, 3: 8 } },
};

function todayIso() {
  const d = new Date();
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}

// Builds tab-separated text that pastes straight into the tracker spreadsheet.
function tableToTsv(tableName) {
  const layout = EXPORT_LAYOUTS[tableName];
  const rows = document.getElementById(tableName).querySelectorAll('tbody tr');
  let tsv = '';
  rows.forEach(row => {
    const cells = row.querySelectorAll('td');
    if (cells.length === 1 && cells[0].colSpan > 1) return; // "nothing found" row
    const out = new Array(layout.width).fill('');
    for (const [from, to] of Object.entries(layout.map)) {
      out[to] = cells[from] ? cells[from].textContent : '';
    }
    if (layout.dateColumn !== undefined) out[layout.dateColumn] = todayIso();
    tsv += out.join('\t') + '\n';
  });
  return tsv;
}

function copyTableToClipboard(tableName) {
  navigator.clipboard.writeText(tableToTsv(tableName))
    .then(() => alert('Table copied to clipboard! You can paste it into Excel.'))
    .catch(err => {
      console.error('Failed to copy: ', err);
      alert('Failed to copy table to clipboard.');
    });
}

// Sorts by the clicked column; clicking the same header again reverses the order.
function sortTable(columnIndex, tableName, direction) {
  const table = document.getElementById(tableName);
  const tbody = table.querySelector('tbody');
  const headers = table.querySelectorAll('th');
  const rows = Array.from(tbody.querySelectorAll('tr'));
  if (rows.some(r => r.querySelectorAll('td').length <= columnIndex)) return;

  const ascending = direction
    ? direction === 'asc'
    : headers[columnIndex].getAttribute('data-sort') !== 'asc';

  rows.sort((a, b) => {
    const x = a.querySelectorAll('td')[columnIndex].textContent;
    const y = b.querySelectorAll('td')[columnIndex].textContent;
    const cmp = x.localeCompare(y, undefined, { numeric: true });
    return ascending ? cmp : -cmp;
  });

  headers.forEach(h => h.removeAttribute('data-sort'));
  headers[columnIndex].setAttribute('data-sort', ascending ? 'asc' : 'desc');
  rows.forEach(row => tbody.appendChild(row));
}
