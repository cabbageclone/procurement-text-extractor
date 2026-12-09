# Procurement Text Extractor

A small browser tool that turns text copied out of procurement systems into clean,
sortable tables, ready to paste into an Excel tracker. No build step, no server, no
dependencies: open `index.html` in a browser.

I built it to replace a daily copy-and-retype routine. It has three extractors:

| Tab | Input | Output columns |
| --- | --- | --- |
| **PR Extraction** | Purchase requisition notifications copied from IBM Lotus Notes with its copy-to-clipboard button (fixed-width, `\|`-framed blocks) | Number, Supplier ID, Supplier name, Description, Username |
| **Request Extraction** | A procurement request worklist view copied from IBM Lotus Notes (tab-separated, grouped by applicant) | Applicant, Procurement no., Description |
| **Cart Extraction** | Shopping cart details selected with the mouse and copied from the Easy2Buy procurement platform | Orderer, Shopping cart ID, Shopping cart, Total net |

## How to use

1. Open `index.html` and pick a tab.
2. Paste the copied text and press **Create List**. To try it, use the files in [`demo/`](demo):
   each tab has a clean sample and an edge-case sample, explained in [`demo/README.md`](demo/README.md).
3. Click a column header to sort; click again to reverse.
4. **Copy Table to Clipboard** produces tab-separated rows laid out for the tracker sheet
   (column mapping in `EXPORT_LAYOUTS` in `scripts/main.js`), so they paste straight into Excel.

## What the parsers handle

- **PR**: merges items of the same requisition and vendor (`10045871/10/20`) and skips
  `ZSRV` documents. An item with no "Desired Vendor" line (no vendor chosen yet) is kept,
  with Supplier ID `NoVendor` and an empty Supplier Name. Each field is read only
  from its own item's block, so a missing line never borrows data from a neighbour.
  Works with or without trailing spaces and the closing `|`.
- **Request**: one row per request under the most recent applicant line, so several requests
  per applicant work, and names such as `Sá-Pereira, Inês` or `Costa Silva, Rui` become
  `Inês Sá-Pereira` and `Rui Costa Silva`.
- **Cart**: each cart is parsed on its own, so a missing field shows `Not found` for that
  cart only. Labels with or without `:`, values on the same or the next line. Amounts in
  `€1,248.90`, `1.248,90 €` or `EUR 2 340,50` style all become `1248,90`.
- Pasted text is rendered with `textContent`, never as HTML.

## Tests

```
node tests/run-tests.js
```

The tests load the parser files in a Node `vm` context and check them against every
file in `demo/`, plus a few extra cases in `tests/fixtures/`.

## Sample data

Everything in `demo/` and `tests/fixtures/` is synthetic: names, part numbers, suppliers
and requisition numbers are invented. The layouts were reconstructed from the parsers.

## Structure

```
index.html              page and tabs
scripts/main.js         panel switching, rendering, sorting, clipboard export
scripts/prExtraction.js parsePR()  + PR tab
scripts/requestExtraction.js parseRequests() + Request tab
scripts/cartExtraction.js parseCarts() + Cart tab
styles/styles.css       styles, plus seasonal Halloween and Christmas themes
```

## License

[MIT](LICENSE)
