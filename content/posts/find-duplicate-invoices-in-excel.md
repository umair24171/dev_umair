---
title: "How to find duplicate invoices in Excel with COUNTIFS"
excerpt: "Flag repeated supplier and invoice number pairs without deleting rows. Try the Excel formula on eight invoices and check which three rows need attention."
date: "2026-12-15"
updated: "2026-12-16"
intentKey: "duplicate-invoices-excel"
keywords: ["find duplicate invoices in Excel", "duplicate invoice number by supplier", "COUNTIFS invoice check"]
status: published
reviewed: true
tags: ["Documents", "Invoices", "Automation"]
---

Use **COUNTIFS** to count rows that share both a supplier and an invoice number. Flag every match when the count exceeds one. Keep the rows until you’ve compared the original bills. In this example, three invoices share a number, but only two need a closer look for duplication.

## Why does the supplier matter?

Open the [eight-invoice sample CSV](/products/sample-invoices.csv). Juniper Studio and Oak Books both use `JS-103`. A search for the number alone pulls in an unrelated bill from Oak Books.

| CSV record | Excel row | Supplier | Invoice ID |
| --- | --- | --- | --- |
| 2 | 3 | Juniper Studio | JS-103 |
| 3 | 4 | juniper  studio | js-103 |
| 7 | 8 | Oak Books | JS-103 |

The third row also contains extra spaces. You can see them in the raw CSV. [Oracle’s guidance on duplicate invoices](https://docs.oracle.com/cd/A60725_05/html/comnls/us/ap/duplinv.htm) describes how a change in letter case or supplier naming can let another copy slip through. Use a stable vendor ID when your source system provides one.

## Which Excel formula flags both copies?

Start with a copy of the export. In Excel, import the CSV with the invoice ID column set to **Text**. Otherwise, a reference such as `0017` can lose its first two characters. [Microsoft explains how to preserve leading zeros](https://support.microsoft.com/en-us/excel/keeping-leading-zeros-and-large-numbers) during import.

In the sample, column A holds the supplier and B holds the invoice ID. The header occupies worksheet row 1, so the first invoice is in worksheet row 2. Leave columns A through E untouched. Add these three helper columns and fill them down through worksheet row 9.

| Cell | Heading | Formula |
| --- | --- | --- |
| F2 | Supplier key | `=UPPER(TRIM(A2))` |
| G2 | Invoice key | `=UPPER(TRIM(B2))` |
| H2 | Decision | `=IF(OR(F2="",G2=""),"Missing key",IF(COUNTIFS($F$2:$F$9,F2,$G$2:$G$9,G2)>1,"Review",""))` |

## How do you check the formula?

Filter column H to **Review**. You should see Juniper Studio in worksheet rows 3 and 4. Oak Books in row 8 should stay blank. Switch the filter to **Missing key** and you’ll see Harbor Print in row 6. These results were checked in LibreOffice Calc using the sample CSV.

If only one Juniper row appears, check the dollar signs in H2. The two ranges must stay fixed as you fill down. Only the criteria should move from F2 and G2 to F3 and G3 and so on.

For a larger file, change both ending row numbers to the last worksheet row. The formula assumes ordinary spaces and simple alphanumeric references with hyphens. Excel’s [COUNTIFS criteria](https://support.microsoft.com/en-us/excel/functions/countifs-function) interpret question marks and asterisks as wildcards. If your IDs contain those characters, use a literal comparison or escape them first. Keep the original values alongside the comparison keys.

## What are the limits of a duplicate check?

A repeated pair is a reason to review both bills. Compare dates, amounts, revision notes and payment records before deciding which copy to keep. If the export lists individual items, several lines may belong to one invoice. Group the lines by bill before using this formula.

Excel’s [Remove Duplicates command](https://support.microsoft.com/en-us/excel/get-started/filter-for-unique-values-or-remove-duplicate-values) keeps the first occurrence. File order tells you nothing about which version your team approved.

## When is a separate checker useful?

For a single list, the helper columns may be enough. When a team repeats the review, it can help to hand over one file with every exception and a note beside each decision.

[Invoice Batch Checker](/products/invoice-batch-checker) flagged **five** records in the [sample report](/products/invoice-batch-checker#sample-report). The spreadsheet catches the duplicate pair and the missing ID. The tool also flags an unreadable tax amount and [a total that’s off by 2.00](/blog/invoice-total-does-not-match-csv). Both checks cover only the current file. Check earlier payments separately.
