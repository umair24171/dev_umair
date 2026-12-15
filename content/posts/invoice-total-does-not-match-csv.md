---
title: "Why doesn’t the invoice total match the CSV?"
excerpt: "Trace a 2.00 invoice discrepancy from the raw CSV to the original bill. Check for shifted columns, missing charges and unreadable tax before changing a total."
date: "2026-12-15"
updated: "2026-12-16"
intentKey: "invoice-total-csv-discrepancy"
keywords: ["invoice total does not match CSV", "subtotal plus tax mismatch", "invoice exception report"]
status: published
reviewed: true
tags: ["Documents", "Invoices", "Operations"]
---

Compare the **original invoice, raw CSV row and imported spreadsheet** in that order. If the raw row is correct but the spreadsheet differs, check the import settings. If the CSV itself differs from the bill, trace the exported fields and any adjustments before changing the total.

## What does a difference of 2.00 tell you?

Find Birch Logistics in the [sample batch](/products/sample-invoices.csv). Here’s the entire record for invoice BL-19.

`Birch Logistics,BL-19,80.00,8.00,90.00`

The last three fields are subtotal, tax and reported total. The simplest check is **reported total − (subtotal + tax)**. For BL-19 that’s 90.00 − (80.00 + 8.00) = **+2.00**. The positive sign tells you the reported amount is higher.

The next step depends on what you find on the original bill.

| What you find on the source | Likely explanation | Next check |
| --- | --- | --- |
| A separate 2.00 delivery line and 90.00 due | The export left out a charge | Include delivery in the reconciliation |
| 88.00 due and no adjustments | The CSV total differs from the source | Inspect the total field mapping and extraction |
| 90.00 due and no visible explanation | The difference is unresolved | Ask the document owner for the calculation |

The fictional file contains no underlying bill. Choosing a cause from that row alone would be a guess. The sample report leaves it flagged.

## How do you check whether the CSV imported correctly?

Open a copy in a plain-text editor. Compare the header and the first affected record with the columns shown in your spreadsheet. Check these three things before changing the arithmetic.

1. **Column separator.** The sample supplier `"Acorn Paper, Ltd"` contains a comma inside quotes. It belongs in one field. If “Ltd” lands in the invoice ID column, fix the import settings first. The [CSV format description in RFC 4180](https://www.rfc-editor.org/rfc/rfc4180#section-2) explains quoted fields.
2. **Decimal mark.** A semicolon-separated file might contain `80,00;8,00;90,00`. Choose the correct delimiter and decimal convention. Avoid removing all commas across the file.
3. **Missing values.** Cedar Labs has text in the tax column. Entering zero would make the row balance, even though nobody has established how much tax was due. Keep the expected total blank until you can verify it.

## What are the limits of a subtotal-plus-tax check?

A balanced row passes an arithmetic check. It says nothing about whether the supplier sent the invoice twice, whether the amount matches a purchase order or whether the goods arrived. [Microsoft’s invoice matching guide](https://learn.microsoft.com/en-us/dynamics365/finance/accounts-payable/accounts-payable-invoice-matching) explains which comparisons include purchase orders and receipts.

In the sample, both Juniper entries balance at 275.00. They still need a [supplier and invoice number check](/blog/find-duplicate-invoices-in-excel). The small Oak Books invoice also balances. Expressed as whole hundredths, its calculation is simply 10 + 20 = 30.

## How can you verify the exception report?

[Open the five flagged sample rows](/products/sample-flagged-report.csv). Look for **record 4**. Its reported total should be 90.00, its expected total 88.00 and its status Flagged. Compare that with record 6, where the expected total is blank because the tax is unreadable. Those two records need different follow-up.

For BL-19, a useful review note is “Check whether a delivery line explains the extra 2.00.” Save that note alongside the original record number and keep the source file intact.

[Invoice Batch Checker](/products/invoice-batch-checker) creates the report locally for single-currency batches with one row per invoice. If freight or discounts regularly appear in separate fields, include those fields in your [validation workflow](/services/workflow-automation) so reviewers don’t have to explain the same difference every week.
