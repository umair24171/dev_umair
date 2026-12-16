---
title: "How to find missing Meta leads in Google Sheets"
excerpt: "Check where your Facebook Lead Ads automation wrote a row. Try a COUNTIF formula with two sample files to spot missing and repeated lead IDs."
date: "2026-12-16"
intentKey: "meta-leads-not-showing-in-google-sheets"
keywords: ["Meta leads not reaching Google Sheets", "Facebook Lead Ads not showing in Google Sheets", "Zapier missing rows", "compare lead IDs"]
status: published
reviewed: true
tags: ["Google Sheets", "Meta Lead Ads", "Integrations", "Automation repair"]
---

Open the spreadsheet linked in your automation and **search every tab for one missing Meta lead ID**. If you find the row, check what keeps it out of the team’s view. If you can’t find it, use the delivery history to see whether the automation ever tried to write it.

## Is the row in another tab?

Say your team works in a tab called **Today**. The automation adds every submission to **Intake**, and a formula displays only assigned leads in **Today**. A lead with a blank owner can sit in Intake all morning without appearing on the sales list. Replaying it could add a second row with the same problem.

1. Open the destination from the step that writes to Google Sheets. Compare the file URL and tab name with the ones your team uses. A copy of last month’s tracker may have the same title.
2. On a computer, open **Edit → Find and replace**. Enter the original lead ID, search all sheets and choose **Find**. Leave the replacement field alone. [Google’s search instructions](https://support.google.com/docs/answer/9331279?hl=en) cover exact matches and searching formulas.
3. If you find the ID, check its column, assignment and timestamp. Inspect the sales view’s filter and the range its formula reads. A formula ending at row 500 won’t include a new entry on row 501.

## Did the automation write a row?

Find the run for that Facebook Lead Ads submission. If there’s no run, check the active Page, Instant Form ID and lead access first. The [guide to tracing Meta leads into a CRM](/blog/meta-leads-not-showing-in-crm) covers those checks before the destination step.

If there is a run, open the Sheets step. Did it add a row, update an existing one or stop at a filter? Look for a returned row number or range. If the sheet has been sorted since then, confirm the lead ID in the row you open.

If the write failed, read the error before reconnecting anything. For a permissions error, check whether the connected account can edit the target tab and range. If the problem began after someone renamed a column, compare the current header with the field selected in the automation.

[Zapier’s Google Sheets guide](https://help.zapier.com/hc/en-us/articles/8496276985101-Work-with-Google-Sheets-in-Zap-workflows) explains why changing headers or moving columns can disrupt a Zap. Keep the live sheet intact while you investigate.

## How can 100 rows hide two missing leads?

Try this with the fictional data in the free [Meta Lead Delivery Audit](/tools/meta-lead-delivery-audit). Select **Check my files**, then **Download Meta example** and **Download log example**. Each file has 100 data rows.

In a separate spreadsheet, import the Meta example into a tab called `Meta` and the destination example into `Log`. Keep the headers in row 1. Column A in each tab contains the same kind of ID. Leave the timestamps in column B.

In `Meta!C2`, enter this formula and fill it down through `C101`.

```
=COUNTIF(Log!$A$2:$A$101,A2)
```

The dollar signs keep the destination range fixed as the source ID changes on each line. Here’s what you should see.

| Meta lead ID | Rows in Log | What to check |
| --- | --- | --- |
| `ML-0017` | 0 | Missing from this export |
| `ML-0042` | 3 | Two extra entries |
| `ML-0063` | 0 | Missing from this export |
| `ML-0086` | 1 | Check the arrival time |

The two extra entries for `ML-0042` bring the total back to 100. Only 98 distinct source IDs appear in the log. Now look at column B for `ML-0086`. Meta recorded it at 15:05 UTC and the log recorded it at 15:52 UTC. It appears once, but the 47-minute delay exceeds the audit’s 15-minute sample limit.

This formula is for the sample’s prefixed IDs. [Google documents how COUNTIF matches text](https://support.google.com/docs/answer/3093480?hl=en). It ignores case and treats certain characters as wildcards. For real exports, preserve IDs as text from the start, keep leading zeros and include the entire log range. If the sheet already rounded an ID, return to the original export.

## Which rows should you recover?

Compare the same form and time window on both sides. Allow for queued deliveries. Check each missing ID again in the original intake tab before adding a row. A manual entry could trigger a follow-up email, so confirm whether anyone has already contacted that person.

You can also compare the two files directly in the audit with just the IDs and optional timestamps. It runs in your browser. Use the time the row first arrived to measure delay. A later edit time answers a different question.

If you still can’t account for a row, the [$99 investigation](/tools/meta-lead-delivery-audit#investigation) traces one submission from one Meta form to one Google Sheet. It includes up to 90 minutes of read-only review, a written timeline and the next check. Inquiring is free. Any repair is quoted separately.
