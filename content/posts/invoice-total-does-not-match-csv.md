---
title: "Why doesn’t the invoice total match the CSV?"
excerpt: "Follow a 2.00 difference from a CSV row back to the source invoice. Learn how to separate a missing charge from a parsing error or an unreadable tax field."
date: "2026-12-15"
intentKey: "invoice-total-csv-discrepancy"
keywords: ["invoice total does not match CSV", "subtotal plus tax mismatch", "invoice exception report"]
status: published
reviewed: true
tags: ["Documents", "Invoices", "Operations"]
---

When a CSV total differs from the invoice, compare the original document with the raw row before editing a cell. Check whether the export includes freight, discounts and rounding adjustments. Then confirm that the file reader interpreted the amounts correctly. Record the difference and leave the row open until you can explain it.

## What does a difference of 2.00 tell you?

Open the [sample batch](/products/sample-invoices.csv) and find Birch Logistics, invoice BL-19. The row lists a subtotal of 80.00, tax of 8.00 and a total of 90.00. A simple check gives 80.00 + 8.00 = 88.00. Subtracting that expected amount from the reported total leaves **+2.00**.

There are several ways to get that same result. Here is how to distinguish them.

| What you find on the source | Likely explanation | Next check |
| --- | --- | --- |
| A separate 2.00 delivery line and 90.00 due | The export left out a charge | Include delivery in the reconciliation |
| 88.00 due and no adjustments | The CSV total differs from the source | Inspect the total field mapping and extraction |
| 90.00 due and no visible explanation | The difference is unresolved | Ask the document owner for the calculation |

The fictional file contains no underlying bill. Choosing a cause from that row alone would be a guess. The sample report leaves it flagged.

## How can you tell whether the CSV reader is at fault?

Open a copy in a plain-text editor. Compare the header and the first affected record with the columns shown in your spreadsheet. Check these three things before changing the arithmetic.

1. **Column separator.** The sample supplier `"Acorn Paper, Ltd"` contains a comma inside quotes. It belongs in one field. If “Ltd” lands in the invoice ID column, fix the import settings first. The [CSV format description in RFC 4180](https://www.rfc-editor.org/rfc/rfc4180#section-2) explains quoted fields.
2. **Decimal mark.** A semicolon-separated file might contain `80,00;8,00;90,00`. Choose the correct delimiter and decimal convention. Avoid removing all commas across the file.
3. **Missing values.** Cedar Labs has `TBD` in its tax column. Substituting zero makes the numbers appear to balance. Keep the row open until the source confirms the tax amount.

## Is a balanced row enough to approve a bill?

A balanced row passes an arithmetic check. It says nothing about whether the supplier sent the invoice twice, whether the amount matches a purchase order or whether the goods arrived. [Microsoft’s invoice matching guide](https://learn.microsoft.com/en-us/dynamics365/finance/accounts-payable/accounts-payable-invoice-matching) explains which comparisons include purchase orders and receipts.

In the sample, both Juniper entries balance at 275.00. They still need a [supplier and invoice number check](/blog/find-duplicate-invoices-in-excel). The small Oak Books invoice also balances. Expressed as whole hundredths, its calculation is simply 10 + 20 = 30.

## What should the reviewer receive?

Keep the original CSV and a separate list of exceptions. Include the source row, supplier, invoice number, reported and expected totals, and a short note about what remains unresolved. A useful note for BL-19 would be “Check whether a delivery line explains the extra 2.00.”

[Download the five flagged sample rows](/products/sample-flagged-report.csv) to see the report format. [Invoice Batch Checker](/products/invoice-batch-checker) produces this report locally and lets you add review notes. It suits one-currency batches with one row per invoice and a simple subtotal-plus-tax rule. If other adjustments are routine, include them in a [custom validation workflow](/services/workflow-automation) so a valid charge doesn’t trigger the same exception every week.
