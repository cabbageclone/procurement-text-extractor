// Runs the parsers against the sample inputs. No dependencies: `node tests/run-tests.js`
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const root = path.join(__dirname, '..');
const ctx = vm.createContext({});
for (const f of ['prExtraction', 'requestExtraction', 'cartExtraction']) {
  vm.runInContext(fs.readFileSync(path.join(root, 'scripts', f + '.js'), 'utf8'), ctx);
}
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const plain = v => JSON.parse(JSON.stringify(v));
const sortBy = (rows, key) => rows.slice().sort((a, b) => a[key].localeCompare(b[key]));

let failed = 0;
function test(name, fn) {
  try { fn(); console.log('  ok   ' + name); }
  catch (e) { failed++; console.log('  FAIL ' + name + '\n' + e.message); }
}

const PR_EXPECTED = [
  { number: '10045871/10/20', supplierId: '300145', supplierName: 'Ferramentas Norte Lda',
    description: 'Torque wrench 20-100 Nm, calibrated / Socket set 1/2 inch, 24 pcs', userName: 'JSILVA' },
  { number: '10045902/10', supplierId: '300377', supplierName: 'ProtecSafe Iberia SA',
    description: 'Safety gloves EN388 size 9', userName: 'AMARTINS' },
  { number: '10045948/10', supplierId: '300221', supplierName: 'Etiquetas Minho Lda',
    description: 'Label printer ribbons 110mm', userName: 'PFERREIRA' },
  { number: '10045948/20', supplierId: '300290', supplierName: 'Office Supply Center',
    description: 'Label printer cleaning kit', userName: 'PFERREIRA' },
];

console.log('PR');
test('demo: merges items of one requisition and vendor', () => {
  assert.deepStrictEqual(sortBy(plain(ctx.parsePR(read('demo/demo_PR.txt'))), 'number'), PR_EXPECTED);
});
test('edge cases: no vendor -> NoVendor (not the next item\'s vendor), ZSRV skipped, trimmed lines', () => {
  assert.deepStrictEqual(sortBy(plain(ctx.parsePR(read('demo/demo_PR_edge_cases.txt'))), 'number'), [
    { number: '10045933/10', supplierId: 'NoVendor', supplierName: '',
      description: 'Oscilloscope probe 200 MHz', userName: 'RCOSTA' },
    { number: '10045960/10', supplierId: '300145', supplierName: 'Ferramentas Norte Lda',
      description: 'Bench vice 150 mm', userName: 'JSILVA' },
  ]);
});
test('lines without trailing spaces or closing "|"', () => {
  assert.deepStrictEqual(sortBy(plain(ctx.parsePR(read('tests/fixtures/pr_trimmed_lines.txt'))), 'number'), PR_EXPECTED);
});
test('Windows line endings', () => {
  const crlf = read('demo/demo_PR.txt').replace(/\n/g, '\r\n');
  assert.deepStrictEqual(sortBy(plain(ctx.parsePR(crlf)), 'number'), PR_EXPECTED);
});
test('unrelated text gives no rows', () => {
  assert.deepStrictEqual(plain(ctx.parsePR('hello\n123 world\n')), []);
});

console.log('Request');
test('demo', () => {
  assert.deepStrictEqual(plain(ctx.parseRequests(read('demo/demo_Request.txt'))), [
    { applicant: 'Marta Oliveira', number: '2026/004512', description: 'Ergonomic office chairs/Floor 2 open space' },
    { applicant: 'Rui Miguel Santos', number: '2026/004530', description: 'Laptop docking stations/USB-C, 6 units' },
    { applicant: 'Joana Almeida', number: '2026/004547', description: 'Training: Lean Six Sigma Green Belt' },
    { applicant: 'Pedro Carvalho', number: '2026/004561', description: 'Calibration service/CMM measuring machine/Annual' },
  ]);
});
test('edge cases: no applicant line, unusual surnames, several requests per applicant', () => {
  assert.deepStrictEqual(plain(ctx.parseRequests(read('demo/demo_Request_edge_cases.txt'))), [
    { applicant: 'Not found', number: '2026/004599', description: 'Cable ties' },
    { applicant: 'Inês Sá-Pereira', number: '2026/004600', description: 'Pneumatic fittings/Line 2' },
    { applicant: 'Rui Costa Silva', number: '2026/004601', description: 'Hydraulic hoses' },
    { applicant: "João D'Almeida", number: '2026/004602', description: 'Pallet jack' },
    { applicant: 'Ana Ferreira', number: '2026/004603', description: 'Drill bits 1/2/12 units' },
    { applicant: 'Sara Nunes', number: '2026/004610', description: 'Gauge blocks' },
    { applicant: 'Sara Nunes', number: '2026/004611', description: 'Feeler gauges/Set of 20' },
  ]);
});

console.log('Cart');
test('demo', () => {
  assert.deepStrictEqual(plain(ctx.parseCarts(read('demo/demo_Cart.txt'))).map(r => [r.orderer, r.id, r.name, r.totalNet]), [
    ['Ana Ribeiro', '1000873341', 'Office supplies December', '1248,90'],
    ['Tiago Lopes', '1000873402', 'Spare parts line 4', '7530,00'],
    ['Catarina Sousa', '1000873455', 'Team event catering', '560,25'],
  ]);
});
test('edge cases: missing total stays in its own cart, European amounts, values on the next line', () => {
  assert.deepStrictEqual(plain(ctx.parseCarts(read('demo/demo_Cart_edge_cases.txt'))).map(r => [r.orderer, r.id, r.name, r.totalNet]), [
    ['Ana Ribeiro', '1000873341', 'Office supplies December', '1248,90'],
    ['Tiago Lopes', '1000873500', 'Lab consumables', 'Not found'],
    ['Rita Gomes', '1000873402', 'Spare parts line 4', '7530,00'],
    ['Hugo Martins', '1000874010', 'Workshop tools Q1', '2340,50'],
  ]);
});
test('amount formats', () => {
  const cases = { '€1,248.90': '1248,90', '1.248,90 €': '1248,90', '€ 560.25': '560,25',
    '12,5': '12,5', '1,248': '1248', '1.000.000': '1000000', '$99': '99' };
  for (const [input, want] of Object.entries(cases)) assert.strictEqual(ctx.formatAmount(input), want, input);
});

console.log(failed ? `\n${failed} test(s) failed` : '\nAll tests passed');
process.exit(failed ? 1 : 0);
