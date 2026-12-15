---
title: "How to check a CSV for existing HubSpot contacts before import"
excerpt: "Compare an incoming list with a fresh contact export, set aside possible updates and see which records still need a person to check them."
date: "2026-12-15"
intentKey: "hubspot-csv-pre-import"
keywords: ["check contacts before HubSpot import", "compare CSV with HubSpot contacts", "HubSpot duplicate email import"]
status: published
reviewed: true
tags: ["CRM", "Contacts", "Integrations"]
---

To check which contacts already exist in HubSpot, export your current contacts with their email addresses and Record IDs. Compare the incoming emails with that export, then check any supplied IDs independently. Separate new candidates, existing matches and ambiguous rows before choosing which fields to import.

## Will HubSpot update an existing contact?

It can. In an import that permits updates, a matching email can cause mapped properties on an existing contact to change. That matters if a trade show list contains last year’s job titles, a temporary phone number or an owner field from another system.

[HubSpot’s deduplication guide](https://knowledge.hubspot.com/records/deduplication-of-records) explains the role of email and Record ID. Its [import error guide](https://knowledge.hubspot.com/import-and-export/troubleshoot-import-errors) also covers what happens when a create-only import encounters an identifier that already exists. Decide whether the job allows updates before preparing the file.

## How do you compare the two lists?

1. **Save a fresh export.** Include contacts outside the marketing list you normally work from. Keep the unedited file and note when you exported it. A filtered export can make an existing contact look new.
2. **Count occurrences within the incoming file.** Use a separate comparison column to trim outer spaces and ignore differences in email capitalization. Preserve the original spelling. Keep dots and plus tags unless you know how that particular mailbox works.
3. **Look up each email in the export.** Count matches before accepting a result. A lookup returning the first of two possible records hides a conflict.
4. **Check the ID when present.** It must come from the same CRM account and identify the same contact as the email. Hold [disagreements between ID and email](/blog/crm-record-id-email-conflict) for review.
5. **Choose only the fields you intend to change.** Keep the original export for comparison. Test a small batch first and inspect the resulting contacts and any import errors.

## What does a real comparison report look like?

You can repeat this test with two fictional files, the [existing CRM export](/products/existing-contacts.csv) and the [incoming contacts](/products/incoming-contacts.csv). The first has three records. The second has eight. The numbers below come from running those files through BuildZn’s offline checker with email and Record ID mapped on both sides.

| Result | Incoming rows | Decision |
| --- | --- | --- |
| New candidate | 1 | Check Noor against the live CRM before creating a record |
| Existing match | 2 and 8 | Compare the proposed updates for Maya and Sam |
| Repeated email | 3 and 4 | Check which of Imani’s two entries to retain |
| Missing or invalid email | 5 and 6 | Obtain a usable address from the source |
| Conflicting identifiers | 7 | Verify Luis’s Record ID |

Only **one of eight** rows is a new candidate. Two rows match, and five need investigation. These counts describe the example files. They say nothing about the quality of a typical contact list.

## What can a CSV comparison miss?

An export that contains only primary email addresses can miss a contact’s secondary address. A contact created after the export will also be absent. Finally, two people can share a team mailbox. Even an exact email match needs context before you replace a name or title.

For occasional imports, you can do these checks in a spreadsheet using separate count and lookup columns. For repeat work, [CRM Import Preflight](/products/crm-import-preflight#sample-report) creates a new-candidate file, a review queue and a full comparison report in your browser. It never connects to HubSpot. You keep control of the actual import.
