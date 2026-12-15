---
title: "How to find duplicate invoices in Excel without deleting rows"
excerpt: "Compare supplier and invoice number together. Test the formula on eight sample invoices and see why one repeated number belongs to a different supplier."
date: "2026-12-15"
intentKey: "duplicate-invoices-excel"
keywords: ["find duplicate invoices in Excel", "duplicate invoice number by supplier", "COUNTIFS invoice check"]
status: published
reviewed: true
tags: ["Documents", "Invoices", "Automation"]
---

To find possible duplicate invoices in Excel, count how often each **supplier and invoice number appear together**. Flag every row in a repeated pair, then check the original bills. An invoice number alone can send you looking at two unrelated suppliers. Deleting repeated rows can hide the evidence you need.

## Why does the supplier matter?

In this [eight-invoice sample CSV](/products/sample-invoices.csv), three rows use some version of `JS-103`. If you highlight that number alone, Oak Books gets caught in a problem that belongs to Juniper Studio.

| Data row | Supplier | Invoice ID | What to do |
| --- | --- | --- | --- |
| 2 | Juniper Studio | JS-103 | Compare with row 3 |
| 3 | juniper  studio | js-103 | Compare with row 2 |
| 7 | Oak Books | JS-103 | Leave out of this pair |

The third row also contains extra spaces. You can see them in the raw CSV. [Oracle’s guidance on duplicate invoices](https://docs.oracle.com/cd/A60725_05/html/comnls/us/ap/duplinv.htm) describes how a change in letter case or supplier naming can let another copy slip through. Use a stable vendor ID when your source system provides one.

## Which Excel formula flags both copies?

Start with a copy of the export. In Excel, import the CSV with the invoice ID column set to **Text**. Otherwise, a reference such as `0017` can lose its first two characters. [Microsoft explains how to preserve leading zeros](https://support.microsoft.com/en-us/excel/keeping-leading-zeros-and-large-numbers) during import.

In the sample, column A holds the supplier and B holds the invoice ID. The header occupies worksheet row 1, so the first invoice is in worksheet row 2. Leave columns A through E untouched. Add these three helper columns and fill them down through worksheet row 9.

| Cell | Heading | Formula |
| --- | --- | --- |
| F2 | Supplier key | `=UPPER(TRIM(A2))` |
| G2 | Invoice key | `=UPPER(TRIM(B2))` |
| H2 | Decision | `=IF(OR(F2="",G2=""),"Missing key",IF(COUNTIFS($F$2:$F$9,F2,$G$2:$G$9,G2)>1,"Review",""))` |

Filter H to **Review**. Both Juniper rows should appear. Filter to **Missing key** and you should see Harbor Print, which has no invoice ID. A blank result only means this particular duplicate check found no reason to stop. These formulas were checked against the sample in LibreOffice Calc.

For a larger file, change both ending row numbers to the last worksheet row. The formula assumes ordinary spaces and simple alphanumeric references with hyphens. Excel’s [COUNTIFS criteria](https://support.microsoft.com/en-us/excel/functions/countifs-function) interpret question marks and asterisks as wildcards. If your IDs contain those characters, use a literal comparison or escape them first. Keep the original values alongside the comparison keys.

## Should you remove the second invoice?

Read both source documents first. Check the supplier account, invoice date, amount, revision history and payment record. One copy may be a correction. Two lines may also belong to the same bill if the export contains one row per item. Convert that kind of export to one record per invoice before running this check.

Excel’s [Remove Duplicates command](https://support.microsoft.com/en-us/excel/get-started/filter-for-unique-values-or-remove-duplicate-values) keeps the first occurrence. File order tells you nothing about which version your team approved.

## When is a separate checker useful?

For a single list, the helper columns may be enough. When a team repeats the review, it can help to hand over one file with every exception and a note beside each decision.

Running the fictional sample through [BuildZn Invoice Batch Checker](/products/invoice-batch-checker#sample-report) flagged five rows. Two belonged to the repeated pair. The others had a missing ID, invalid tax and [a total that was off by 2.00](/blog/invoice-total-does-not-match-csv). The tool runs locally and compares one batch at a time. A separate check against earlier payments is still necessary.
