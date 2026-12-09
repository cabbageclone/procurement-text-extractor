// Request Extraction: a procurement request worklist copied from a groupware view.
//
// The copied view is tab-separated. Requests are grouped under the applicant, whose
// line is indented with tabs and reads "Surname, Given names, (Department)":
//
//   <tab><tab><tab>Oliveira, Marta, (Purchasing)<tab>Plant North
//   2026/004512<tab>In approval<tab>Ergonomic office chairs<tab>Floor 2 open space
//
// Every request line gives one row: applicant ("Marta Oliveira"), procurement number
// and description (the remaining columns joined with "/"). The status column is dropped.

const REQUEST_REQUEST_LINE = /^\t*(\d+(?:\/\d+)+)\t+([^\t]*)\t+(.*)$/u;
const REQUEST_APPLICANT_LINE = /^\t+([^\t]+)/u;

// "Santos, Rui Miguel, (Purchasing)" -> "Rui Miguel Santos"
function formatApplicant(raw) {
  const withoutDept = raw.replace(/,?\s*\([^)]*\)\s*$/u, '').trim();
  const [surname, ...given] = withoutDept.split(',').map(p => p.trim()).filter(Boolean);
  return given.length ? `${given.join(' ')} ${surname}` : surname;
}

// Pure parser: text in, list of { applicant, number, description, warning? } out.
function parseRequests(rawText) {
  const text = rawText.replace(/&nbsp;| /g, ' ').replace(/\r\n?/g, '\n');
  const rows = [];
  let applicant = null;

  for (const line of text.split('\n')) {
    const request = line.match(REQUEST_REQUEST_LINE);
    if (request) {
      const description = request[3]
        .split('\t').map(s => s.trim()).filter(Boolean).join('/');
      rows.push({
        applicant: applicant || 'Not found',
        number: request[1],
        description: description || 'Not found',
      });
      continue;
    }
    const applicantLine = line.match(REQUEST_APPLICANT_LINE);
    if (applicantLine && applicantLine[1].includes(',')) {
      applicant = formatApplicant(applicantLine[1]);
    }
  }
  return rows;
}

function processTextRequests() {
  const rows = parseRequests(document.getElementById('userInputRequest').value);
  renderRows('resultTableRequest',
    rows.map(r => [r.applicant, r.number, r.description]),
    'No procurement requests found');
  if (rows.length) sortTable(0, 'resultTableRequest', 'asc');
}
