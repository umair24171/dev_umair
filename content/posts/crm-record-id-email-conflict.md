---
title: "How to resolve a CRM record ID and email conflict"
excerpt: "An incoming row names Luis but carries Maya’s CRM record ID. Compare both lookups, preserve the original row and verify the correction before importing."
date: "2026-12-15"
updated: "2026-12-16"
intentKey: "contact-id-email-conflict"
keywords: ["CRM record ID email conflict", "HubSpot wrong contact ID", "CSV update contacts safely"]
status: published
reviewed: true
tags: ["CRM", "Contacts", "Data quality"]
---

**Hold the row.** If a CRM record ID points to one person and the email belongs to another, either value could be wrong. Look up both records in the destination account and check the original request. If you can’t establish who requested the change, leave the row out of the import.

## How can a valid ID be wrong?

The sample IDs are fictional. Use these files only for offline comparison. For a HubSpot update, use the Record IDs from a fresh export of the destination account.

Open the [fictional incoming list](/products/incoming-contacts.csv). Count seven contacts down from the header. Luis Hart’s row looks complete.

`10001,Luis Hart,luis@example.com`

Now open the [existing contact export](/products/existing-contacts.csv). The two lookups disagree.

| Lookup | Existing contact | Email | Record ID |
| --- | --- | --- | --- |
| Incoming ID | Maya Chen | maya@example.com | 10001 |
| Incoming email | Luis Hart | luis@example.com | 10002 |

The email and the name agree, so changing the ID to `10002` looks tempting. But what if the request was for Maya and someone pasted Luis’s details into her row? Both explanations fit the CSV.

## What are the limits of trusting a record ID?

A record ID is useful when it comes from the destination account and you can trace it back to the correct person. An email can help match a list from another system, but it can change or be shared. A customer number from a billing platform should never become a CRM Record ID simply because both columns contain numbers.

[HubSpot’s import documentation](https://knowledge.hubspot.com/import-and-export/understand-the-import-tool) explains how a unique identifier connects incoming data to stored records. Its [deduplication guidance](https://knowledge.hubspot.com/records/deduplication-of-records) describes a specific risk when using a secondary email as the identifier alongside Record ID. That combination can replace a primary email. Check the mapping before treating an address change as routine.

## How do you correct the file without losing the evidence?

1. Preserve the incoming row and give it a source reference. In the example, that reference is data row 7. Save the original file before sorting.
2. Open both CRM records. Compare the source of the request, previous addresses and any other stable identifier your organization uses. If the email is shared or the ownership is unclear, ask the record owner.
3. Correct a working copy only when you can explain the conflict. If the request concerns Luis and his current ID is 10002, change just the ID. If Maya requested a new email, first find out why Luis already has it. If neither explanation checks out, keep the row on hold.
4. Repeat both lookups against a current export. Inspect the proposed field changes, then check the destination after the update. Record the decision with the source row.

## How do you verify the corrected row?

For this test, assume the request belongs to Luis. In a copy of the incoming CSV, change only the first field in his row.

`10002,Luis Hart,luis@example.com`

Run the comparison again with the same export and the same column mapping. Compare the result with the [original sample report](/products/crm-import-preflight#sample-report).

| Result | Original file | Corrected file |
| --- | --- | --- |
| Existing matches | 2 | 3 |
| Rows needing review | 5 | 4 |
| New candidates | 1 | 1 |

In the offline test, only Luis moved from conflict to match. If your new-candidate count changes, check the file versions and column mapping. A match confirms that the identifiers now agree in this export. You still need the original request to justify the change.

[CRM Import Preflight](/products/crm-import-preflight) lets you run that comparison locally and export the unresolved rows. For an entire batch, use the [pre-import checklist](/blog/check-csv-before-hubspot-import) to catch repeated emails and incomplete records as well.
