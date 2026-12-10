# Procurement Text Extractor

A small browser tool that turns text copied out of procurement systems into clean,
sortable tables, ready to paste into an Excel tracker. No build step, no server, no
dependencies: open `index.html` in a browser.

## Background

I built this on my own, without AI assistance, while working in procurement. Purchase
requisitions arrived in IBM Lotus Notes, and the team logged them in an Excel tracker.
To do that, someone had to read each notification and split it by hand: find the
requisition number, work out which items belonged to the same PO and vendor, write them as
one entry such as `10045871/10/20`, then retype supplier, description and requester into
the right columns. The team of three to four people usually spent half a day on this. It
was slow, repetitive and easy to get wrong.

Lotus has a feature that copies a notification's text to the clipboard, so I wrote a page
that takes that text and does the splitting. I collected real notifications, mapped the
layouts and their variations, and wrote and refined regular expressions against them in an
online regex tester until they handled the edge cases (missing vendor lines, trimmed lines,
document types to skip). Colleagues then only had to paste the text in, press a button and
paste the result into the tracker. I later added the same for procurement request
worklists and for shopping carts from the Easy2Buy platform.

## What it does

It has three extractors:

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

## Example

All data below is fictional. This is part of what you get when copying a notification out
of Lotus (the full file is [`demo/demo_PR.txt`](demo/demo_PR.txt)):

```
|   Torque wrench 20-100 Nm, calibrated                                        |
|  0010045871 00010    1 PC       Plant 1000   Deliv. 15.01.2027               |
|PR Type ZMRO      Purch.Grp P12   Acct.Assgmt K                                |
| Desired Vendor     300145     Ferramentas Norte Lda                          |
|Changed  D 08.12.2026   JSILVA   1                                            |
|------------------------------------------------------------------------------|
|   Socket set 1/2 inch, 24 pcs                                                |
|  0010045871 00020    2 PC       Plant 1000   Deliv. 15.01.2027               |
|PR Type ZMRO      Purch.Grp P12   Acct.Assgmt K                                |
| Desired Vendor     300145     Ferramentas Norte Lda                          |
|Changed  D 08.12.2026   JSILVA   1                                            |
|------------------------------------------------------------------------------|
|   Safety gloves EN388 size 9                                                 |
|  0010045902 00010    50 PR      Plant 1000   Deliv. 15.01.2027               |
|PR Type ZSTD      Purch.Grp P12   Acct.Assgmt K                                |
| Desired Vendor     300377     ProtecSafe Iberia SA                           |
|Changed  D 08.12.2026   AMARTINS   1                                          |
```

After **Create List**, the two items of requisition 10045871 share a vendor, so they
become one row:

| Number | Supplier ID | Supplier name | Description | Username |
| --- | --- | --- | --- | --- |
| 10045871/10/20 | 300145 | Ferramentas Norte Lda | Torque wrench 20-100 Nm, calibrated / Socket set 1/2 inch, 24 pcs | JSILVA |
| 10045902/10 | 300377 | ProtecSafe Iberia SA | Safety gloves EN388 size 9 | AMARTINS |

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

Everything in `demo/`, `tests/fixtures/` and this README is fictional: names, part
numbers, suppliers and requisition numbers are invented. No real company data is included.
The layouts were reconstructed from the parsers.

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
