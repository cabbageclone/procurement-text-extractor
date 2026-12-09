// PR Extraction: purchase requisition notifications copied from an email client.
//
// Each requisition item is a block of fixed-width lines framed by "|" characters:
//
//   |   Torque wrench 20-100 Nm, calibrated          |   <- description (3+ spaces of indent)
//   |  0010045871 00010    1 PC   Plant 1000 ...     |   <- requisition number + item number
//   |PR Type ZMRO      Purch.Grp P12 ...              |   <- document type
//   | Desired Vendor     300145     Ferramentas ...  |   <- optional vendor (id, name)
//   |Changed  D 08.12.2026   JSILVA   1              |   <- user who last changed it
//
// Items of type ZSRV are skipped. Items of one requisition with the same vendor are merged
// into one row ("10045871/10/20").

const PR_PATTERNS = {
  // Requisition number and item number, starting at column 4 of the line.
  number:      /^.{3}(\d+ \d+)(?=\s{2,}|\|?$)/gmu,
  // Text indented by 3+ spaces (or asterisks) inside the frame.
  description: /^\|[\s*]{3,}(\S.*?)(?=\s{2,}|\|?$)/gmu,
  // Document type (Z...) at column 10, e.g. "|PR Type ZMRO".
  type:        /^\|.{8}(Z\w+)/gmu,
  // Vendor id, then the name up to the next run of 2+ spaces.
  supplier:    /^\|\s*Desired Vendor\s+(\d+)\s+(\S.*?)?(?=\s{2,}|\|?$)/gmu,
  userName:    /D \d{2}\.\d{2}\.\d{4}\s+(\w+)\s+\d+/gmu,
};

const EXCLUDED_PR_TYPES = ['ZSRV'];

// Returns the first match whose index lies in [from, to).
function firstMatchBetween(matches, from, to) {
  return matches.find(m => m.index >= from && m.index < to);
}

// Returns the last match whose index lies in [from, to).
function lastMatchBetween(matches, from, to) {
  for (let i = matches.length - 1; i >= 0; i--) {
    if (matches[i].index >= from && matches[i].index < to) return matches[i];
  }
  return undefined;
}

// Pure parser: text in, list of { number, supplierId, supplierName, description, userName } out.
function parsePR(rawText) {
  const text = rawText.replace(/&nbsp;| /g, ' ').replace(/\r\n?/g, '\n');
  const all = {};
  for (const [key, pattern] of Object.entries(PR_PATTERNS)) {
    all[key] = [...text.matchAll(pattern)];
  }

  // 1) One item per number line. Its fields are searched only inside its own block:
  //    the description sits between the previous number line and this one, everything else
  //    sits between this number line and the next. This keeps a field that is missing from
  //    one item from being taken from a neighbouring item.
  const items = all.number.map((match, i) => {
    const prevEnd = i > 0 ? all.number[i - 1].index + all.number[i - 1][0].length : 0;
    const blockEnd = i + 1 < all.number.length ? all.number[i + 1].index : Infinity;
    const [reqNumber, itemNumber] = match[1].split(' ');

    const desc = lastMatchBetween(all.description, prevEnd, match.index);
    // The type line normally follows the number line; fall back to the lines just above it.
    const type = firstMatchBetween(all.type, match.index, blockEnd)
              || lastMatchBetween(all.type, prevEnd, match.index);
    const sup = firstMatchBetween(all.supplier, match.index, blockEnd);
    const user = firstMatchBetween(all.userName, match.index, blockEnd);

    return {
      reqNumber: reqNumber.replace(/^0+/, ''),
      itemNumber: itemNumber.replace(/^0+/, ''),
      description: desc ? desc[1].trim() : '',
      type: type ? type[1] : '',
      supplierId: sup ? sup[1] : 'NoVendor',
      supplierName: sup && sup[2] ? sup[2].trim() : '',
      userName: user ? user[1] : '',
    };
  });

  // 2) Keep items that have a type, except excluded types.
  const kept = items.filter(it => it.type !== '' && !EXCLUDED_PR_TYPES.some(t => it.type.includes(t)));

  // 3) Merge items of the same requisition and vendor.
  const groups = new Map();
  kept.forEach(it => {
    const key = `${it.reqNumber}_${it.supplierId}`;
    if (!groups.has(key)) {
      groups.set(key, { ...it, itemNumbers: [], descriptions: [] });
    }
    const g = groups.get(key);
    if (!g.itemNumbers.includes(it.itemNumber)) g.itemNumbers.push(it.itemNumber);
    if (it.description && !g.descriptions.includes(it.description)) g.descriptions.push(it.description);
  });

  return [...groups.values()].map(g => ({
    number: `${g.reqNumber}/${g.itemNumbers.join('/')}`,
    supplierId: g.supplierId,
    supplierName: g.supplierName,
    description: g.descriptions.join(' / '),
    userName: g.userName,
  }));
}

function processText() {
  const rows = parsePR(document.getElementById('userInput').value);
  renderRows('resultTablePR',
    rows.map(r => [r.number, r.supplierId, r.supplierName, r.description, r.userName]),
    'No requisitions found');
  if (rows.length) sortTable(2, 'resultTablePR', 'asc');
}
