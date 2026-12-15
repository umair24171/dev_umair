---
title: "What if a CRM record ID and email point to different people?"
excerpt: "Follow a conflicting contact through two CSV files. Learn when to correct an ID, when to verify an email change and when to leave the row out."
date: "2026-12-15"
intentKey: "contact-id-email-conflict"
keywords: ["CRM record ID email conflict", "HubSpot wrong contact ID", "CSV update contacts safely"]
status: published
reviewed: true
tags: ["CRM", "Contacts", "Data quality"]
---

If a contact’s record ID points to one person and their email points to another, leave that row out of the import. Look up both values independently in the destination CRM. Correct the source only after you establish which person the change belongs to and which fields should change.

## How can a valid ID be wrong?

Look at row 7 of this [fictional incoming list](/products/incoming-contacts.csv). Luis Hart arrives with `luis@example.com` and ID `C101`. Every field looks plausible. A check for blank cells would let the row through.

Now open the [existing contact export](/products/existing-contacts.csv). The two lookups disagree.

| Lookup | Existing contact | Email | Record ID |
| --- | --- | --- | --- |
| Incoming ID | Maya Chen | maya@example.com | C101 |
| Incoming email | Luis Hart | luis@example.com | C102 |

That is enough evidence to **hold the row**. It is still too little evidence to replace C101 with C102. A copied ID, a stale email and an accidental sort of a single column can all produce plausible rows. Check the original request before deciding which field is wrong.

## Which identifier should you trust?

A record ID is useful when it comes from the destination account and you can trace it back to the correct person. An email can help match a list from another system, but it can change or be shared. A customer number from a billing platform should never become a CRM Record ID simply because both columns contain numbers.

[HubSpot’s import documentation](https://knowledge.hubspot.com/import-and-export/understand-the-import-tool) explains how a unique identifier connects incoming data to stored records. Its [deduplication guidance](https://knowledge.hubspot.com/records/deduplication-of-records) describes a specific risk when using a secondary email as the identifier alongside Record ID. That combination can replace a primary email. Check the mapping before treating an address change as routine.

## How do you correct the file without losing the evidence?

1. Preserve the incoming row and give it a source reference. In the example, that reference is data row 7. Save the original file before sorting.
2. Open both CRM records. Compare the source of the request, previous addresses and any other stable identifier your organization uses. If the email is shared or the ownership is unclear, ask the record owner.
3. Make the smallest verified correction in a working copy. If the request genuinely concerns Luis and the CRM confirms C102, correct just the ID. If Maya is changing her email, investigate why that address is already attached to Luis.
4. Repeat both lookups against a current export. Inspect the proposed field changes, then check the destination after the update. Record the decision with the source row.

## What should change after the correction?

In the original [sample report](/products/crm-import-preflight#sample-report), five rows need review. To run a controlled test, change only Luis’s ID to `C102` in a copy of the fictional incoming file. Keep the existing export unchanged. Compare both files again with IDs mapped.

The expected result is three existing matches, four rows needing review and one new candidate. If the number of new candidates increases, check whether you mapped the same columns on both runs. The correction should resolve an identity conflict without creating a person.

[CRM Import Preflight](/products/crm-import-preflight) lets you run that comparison locally and export the unresolved rows. For an entire batch, use the [pre-import checklist](/blog/check-csv-before-hubspot-import) to catch repeated emails and incomplete records as well.
