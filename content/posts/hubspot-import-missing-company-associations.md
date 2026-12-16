---
title: "Why did HubSpot import contacts without linking their companies?"
excerpt: "A contact can show a company name without a link to the company record. Check the import error and compare contact and company IDs before trying again."
date: "2026-12-16"
intentKey: "hubspot-import-missing-company-associations"
keywords: ["HubSpot failed to create association", "HubSpot contacts not associated with companies", "HubSpot import associations"]
status: published
reviewed: true
tags: ["CRM", "HubSpot", "Data quality"]
---

Open one affected contact and inspect its **associated companies**. The Company name field can contain the right text even when the link to the company record is missing.

If the import report says **Failed to create association**, [HubSpot’s error guide](https://knowledge.hubspot.com/import-and-export/troubleshoot-import-errors) explains that the records came through but HubSpot couldn’t link them. Check which relationships are missing before you upload the whole list again.

## Did the import ask HubSpot to create a link?

Look at the original file and the import mapping. If you imported contacts alone and mapped a column to the contact’s Company name property, that mapping described the contact. To request a specific association, identify both records and show how they connect.

- **One file.** Put the two identifiers on the same row. For existing records, you can map one Record ID column to contacts and another to companies. Take both IDs from the destination HubSpot account.
- **Two files.** Check the common column you selected to connect them. Pick one affected contact and find its value in the company file. An empty value or a key shared by several companies needs investigation.

[HubSpot’s import file requirements](https://knowledge.hubspot.com/import-and-export/set-up-your-import-file) explain both layouts. If you’re unsure which contact an ID identifies, [compare the contact list with a recent export](/blog/check-csv-before-hubspot-import) first.

## Which links are actually missing?

Suppose a consultant works with two companies. The table shows three expected relationships and what a reviewer found in the CRM. These IDs are fictional. Keep them out of a live import.

| Contact ID | Expected company ID | CRM observation | Decision |
| --- | --- | --- | --- |
| 101 | 700 | Linked to 700 | Keep this link |
| 101 | 800 | No link to 800 | Verify the second relationship |
| 102 | 900 | Linked to 901 instead | Check both company records |

Contact 101 appears twice for a reason. Removing duplicates by contact ID would discard a valid relationship. Compare the **contact ID and company ID together**. A contact can have [several associated companies](https://knowledge.hubspot.com/records/associate-records). Check which company is primary separately.

For contact 102, ask the person who owns the list whether 901 is also a legitimate relationship. Leave that link untouched while you investigate 900.

If you use an export, [check its settings](https://knowledge.hubspot.com/import-and-export/export-records). By default, HubSpot includes associations in the selected view and up to 1,000 associated IDs per association column. Include the relevant company associations and select **All associated records** in a CSV export for a complete comparison. A missing column leaves the result unknown.

## How do you verify a correction?

Save the original file and error report. For one confirmed exception, adding the association manually may be enough. For a batch, test one approved pair using the existing records. Open both records, verify the link from each side and check that unrelated fields and existing relationships stayed intact.

[CRM Import Preflight](/products/crm-import-preflight) checks contact emails and IDs. It cannot verify company associations. If a form feeds the CRM, the free [Form Delivery Check](/tools/form-delivery-check) can help answer an earlier question. Did the submission reach the tracker? You’ll need the same submission ID in both logs. Even a perfect match leaves the company link to check.

## What if the link disappears after the next sync?

Record the time you verified the link and the first sync after which it disappeared. Identify which system owns the relationship. An [automation repair review](/services/automation-repair) can trace one example through that sync. Start with fictional IDs and leave private records out of your inquiry.

If imports run every month, consider [monthly maintenance](/services/automation-repair#monthly-maintenance). Agree on the relationships to sample, what counts as an exception and who will review any unexpected changes.
