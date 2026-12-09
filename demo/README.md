# Demo inputs

Open the file in a text editor, copy everything, paste it into the matching tab and press
**Create List**. All names, numbers and suppliers are invented.

Each tab has two files: a clean one, where every record is complete, and an edge-case
one, which shows what the tool does with incomplete or unusual input.

## PR Extraction

**`demo_PR.txt`**: five complete items become four rows. Items 10 and 20 of requisition
10045871 share a vendor, so they merge into `10045871/10/20`. Items 10 and 20 of
10045948 have different vendors, so they stay as two rows.

**`demo_PR_edge_cases.txt`**: three items become two rows.

| Item | What's unusual | Result |
| --- | --- | --- |
| Oscilloscope probe | No "Desired Vendor" line (no vendor chosen yet) | Supplier ID `NoVendor`, Supplier Name empty |
| Annual maintenance | Document type `ZSRV`, which the tool is set to skip | No row |
| Bench vice | Lines have no trailing spaces or closing `\|` | Read normally |

The vendor of the skipped item is not given to the Oscilloscope item before it.

## Request Extraction

**`demo_Request.txt`**: four applicants with one request each. Names are turned from
"Surname, Given names" into "Given names Surname".

**`demo_Request_edge_cases.txt`**:

| Case | Result |
| --- | --- |
| A request copied without its applicant line (first line) | Applicant `Not found` |
| Surnames with a hyphen, a space or an apostrophe (`Sá-Pereira`, `Costa Silva`, `D'Almeida`) | Each stays with its own request |
| Two requests under one applicant (Sara Nunes) | Both get the applicant |

## Cart Extraction

**`demo_Cart.txt`**: three complete carts, amounts like `€1,248.90`.

**`demo_Cart_edge_cases.txt`**:

| Case | Result |
| --- | --- |
| Amount written `1.248,90 €` or `EUR 2 340,50` | Read as `1248,90` and `2340,50` |
| "Lab consumables" has no Total net line | Total `Not found`; the next cart is not affected |
| Last cart has each label and value on separate lines, under a "Shopping cart" heading | Read normally; the heading is ignored |
