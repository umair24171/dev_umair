---
title: "How to check a CSV for existing HubSpot contacts before import"
excerpt: "Compare emails and Record IDs against a HubSpot export. Try two sample CSVs to separate new contacts, possible updates and rows that need review."
date: "2026-12-15"
updated: "2026-12-16"
intentKey: "hubspot-csv-pre-import"
keywords: ["check contacts before HubSpot import", "compare CSV with HubSpot contacts", "HubSpot duplicate email import"]
status: published
reviewed: true
tags: ["CRM", "Contacts", "Integrations"]
---

Before importing contacts into HubSpot, compare each incoming email with a fresh export from the destination account. Look up any Record ID separately. **Set aside rows where the two lookups disagree.** Then decide which contacts you want to create and which existing fields you’re willing to update.

## Will HubSpot update an existing contact?

Yes, if the import allows updates. Suppose Maya has a new job title in HubSpot. An older trade show list still has her previous title. Even with the right email address, mapping the old title could undo a change your team already made. Leave that column unmapped if you only want to update phone numbers.

[HubSpot’s deduplication guide](https://knowledge.hubspot.com/records/deduplication-of-records) explains the role of email and Record ID. Its [import error guide](https://knowledge.hubspot.com/import-and-export/troubleshoot-import-errors) also covers what happens when a create-only import encounters an identifier that already exists. Decide whether the job allows updates before preparing the file.

## How do you compare the two lists?

1. **Save a fresh export.** Include contacts outside the marketing list you normally work from. Keep the unedited file and note when you exported it. A filtered export can make an existing contact look new.
2. **Count occurrences within the incoming file.** Use a separate comparison column to trim outer spaces and ignore differences in email capitalization. Preserve the original spelling. Keep dots and plus tags unless you know how that particular mailbox works.
3. **Look up each email in the export.** Count matches before accepting a result. A lookup returning the first of two possible records hides a conflict.
4. **Check the ID when present.** It must come from the same CRM account and identify the same contact as the email. Hold [disagreements between ID and email](/blog/crm-record-id-email-conflict) for review.
5. **Choose only the fields you intend to change.** Keep the original export for comparison. Test a small batch first and inspect the resulting contacts and any import errors.

## How can you verify the comparison with two CSVs?

The sample IDs are fictional. Use these files only for offline comparison. For a HubSpot update, use the Record IDs from a fresh export of the destination account.

Download the [existing export](/products/existing-contacts.csv) and [incoming contacts](/products/incoming-contacts.csv). Both use fictional records. The export has three contacts and the incoming file has eight. Count the first contact under the header as row 1. Here’s what [CRM Import Preflight](/products/crm-import-preflight) found with email and Record ID mapped in both files.

| Result | Incoming rows | Decision |
| --- | --- | --- |
| New candidate | 1 | Check Noor against the live CRM before creating a record |
| Existing match | 2 and 8 | Compare the proposed updates for Maya and Sam |
| Repeated email | 3 and 4 | Check which of Imani’s two entries to retain |
| Missing or invalid email | 5 and 6 | Obtain a usable address from the source |
| Conflicting identifiers | 7 | Verify Luis’s Record ID |

The totals should add up to eight. There’s **one new candidate, two matches and five rows to review**. If you get three new candidates, check whether you counted Imani twice. Her email is absent from the export but appears twice in the incoming list.

## What are the limits of an exported contact list?

An export that contains only primary email addresses can miss a contact’s secondary address. A contact created after the export will also be absent. Finally, two people can share a team mailbox. Even an exact email match needs context before you replace a name or title.

For a one-off import, separate spreadsheet columns for email counts and ID lookups may be enough. The [offline comparison report](/products/crm-import-preflight#sample-report) lets you export the new candidates, review queue and full results separately. It never connects to HubSpot.

After a small test import, compare the contacts HubSpot created or updated with the rows you selected. Open a matched contact and check both a field you meant to change and one you meant to leave alone. Resolve any unexpected changes before importing the rest.

If the contact is present but the expected company is missing, [check the contact and company associations](/blog/hubspot-import-missing-company-associations) before uploading another batch.
