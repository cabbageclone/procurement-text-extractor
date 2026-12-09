// Cart Extraction: shopping cart details selected with the mouse on a web procurement
// portal and copied. Each cart is a list of "Label<tab>Value" lines (the value may also
// be on the next line, depending on the browser):
//
//   Shopping cart     Office supplies December
//   Shopping cart ID  1000873341
//   Ordered on        02.12.2026
//   Orderer           Ribeiro, Ana
//   Total net         €1,248.90
//
// A new cart starts at every "Shopping cart" line. Each cart is read on its own, so a
// field missing from one cart shows "Not found" instead of being taken from the next cart.

const CART_LABELS = {
  'shopping cart': 'name',
  'shopping cart id': 'id',
  'ordered on': 'orderedOn',
  'orderer': 'orderer',
  'total net': 'totalNet',
};
const CART_LABEL_LINE = /^\s*(shopping cart id|shopping cart|ordered on|orderer|total net)\s*:?(?:[\t ]+(.*))?$/iu;

// "Ribeiro, Ana" -> "Ana Ribeiro"
function formatOrderer(raw) {
  const parts = raw.split(',').map(p => p.trim()).filter(Boolean);
  return parts.length > 1 ? `${parts.slice(1).join(' ')} ${parts[0]}` : raw.trim();
}

// Normalises an amount to "1248,90" (no thousands separator, comma decimal) for a
// comma-decimal Excel. Accepts "€1,248.90", "1.248,90 €", "1 248,90", "EUR 560.25".
function formatAmount(raw) {
  let s = raw.replace(/[^\d.,-]/g, '');
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  let decimalSep = null;
  if (lastDot !== -1 && lastComma !== -1) {
    decimalSep = lastDot > lastComma ? '.' : ',';
  } else if (lastDot !== -1 || lastComma !== -1) {
    const sep = lastDot !== -1 ? '.' : ',';
    const parts = s.split(sep);
    // "1,248" or "1.248.000" are thousands separators; "560.25" or "12,5" are decimals.
    const isThousands = parts.length > 2 || parts[parts.length - 1].length === 3;
    decimalSep = isThousands ? null : sep;
  }
  if (decimalSep === null) return s.replace(/[.,]/g, '');
  const i = s.lastIndexOf(decimalSep);
  return s.slice(0, i).replace(/[.,]/g, '') + ',' + s.slice(i + 1);
}

// Pure parser: text in, list of { orderer, id, name, totalNet, orderedOn } out.
function parseCarts(rawText) {
  const MISSING = 'Not found';
  const lines = rawText.replace(/ /g, ' ').replace(/\r\n?/g, '\n').split('\n');
  const carts = [];
  let current = null;

  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(CART_LABEL_LINE);
    if (!m) continue;
    const field = CART_LABELS[m[1].toLowerCase()];
    let value = (m[2] || '').trim();
    // Value on the following line when the label stands alone.
    if (!value && i + 1 < lines.length && !CART_LABEL_LINE.test(lines[i + 1]) &&
        !lines[i + 1].includes('\t')) {
      value = lines[++i].trim();
    }
    if (!value) continue; // e.g. a "Shopping cart" page heading
    // A new cart starts at its name line, or when a field repeats (cart without a name line).
    if (!current || field === 'name' || field in current) {
      current = {};
      carts.push(current);
    }
    current[field] = value;
  }

  return carts.map(c => ({
    orderer: c.orderer ? formatOrderer(c.orderer) : MISSING,
    id: c.id || MISSING,
    name: c.name || MISSING,
    totalNet: c.totalNet ? formatAmount(c.totalNet) : MISSING,
    orderedOn: c.orderedOn || MISSING,
  }));
}

function processTextCart() {
  const rows = parseCarts(document.getElementById('userInputCart').value);
  renderRows('resultTableCart',
    rows.map(r => [r.orderer, r.id, r.name, r.totalNet]),
    'No shopping carts found');
  if (rows.length) sortTable(0, 'resultTableCart', 'asc');
}
