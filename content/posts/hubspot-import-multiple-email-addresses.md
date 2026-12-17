---
title: "How to import two email addresses for one HubSpot contact"
excerpt: "Map work and personal addresses to one contact, keep the sales rep’s address separate and check which email will stay primary."
date: "2026-12-18"
updated: "2026-12-18"
intentKey: "hubspot-import-multiple-email-addresses"
keywords: ["import multiple email addresses HubSpot", "HubSpot additional email addresses CSV", "contact owner email mapping"]
status: published
reviewed: true
tags: ["CRM", "HubSpot", "Contacts"]
---

Put both addresses **on one row**. Map the primary address to **Email** and the second to **Additional email addresses**. If you have several secondary addresses, separate those with semicolons in the additional addresses cell. Keep just one address in Email.

First check who owns each mailbox. Two addresses on a customer’s order might belong to the buyer and the sales rep. Adding the rep as a secondary address would tie a staff mailbox to a customer’s record.

## Which email should be primary?

Suppose Maya’s current HubSpot contact already uses `maya@example.com`. She has confirmed a second address, and you want her work email to stay primary. Your event registration system exports these five columns.

| CSV column | Fictional value | What to do |
| --- | --- | --- |
| Given Name | Maya | Skip for this email-only update |
| Surname | Chen | Skip for the same reason |
| Work Email | `maya@example.com` | Map to Email |
| Personal Email | `maya.home@example.com` | Map to Additional email addresses |
| External ID | EVENT-42 | Skip the registration ID |

Try **Two emails** in the free [AI CSV Column Mapper](/tools/csv-column-mapper). The model suggests First name and Last name. Those labels fit, but we’re leaving both names alone, so change them to **Skip**. Review rules flag the two email columns and external ID. Choose the destinations in the table, confirm your choices and download the plan. Only you can check which address Maya uses in HubSpot.

If your export also includes `Owner Email`, leave it out unless you intend to change the owner. For a deliberate assignment, verify the user in the destination account and map that address to **Contact owner** in HubSpot. [HubSpot’s file format guide](https://knowledge.hubspot.com/import-and-export/set-up-your-import-file) covers both owner assignments and additional addresses.

## What should the finished CSV look like?

For this update, you need only the two email fields. Here’s a fictional offline example with one secondary address.

```csv
Email,Additional email addresses
maya@example.com,maya.home@example.com
```

If Maya confirms another address too, the second cell could read `maya.home@example.com;maya.other@example.com`. Keep both secondary addresses in that one cell. Make the change in a working copy of your contact file. The mapper’s exported plan is a checklist for the person preparing the import.

## Could this replace the current primary email?

Yes, with a different mapping. [HubSpot warns](https://knowledge.hubspot.com/records/deduplication-of-records) that if you use a secondary email as the unique identifier and include Record ID, the secondary email replaces the primary. For Maya’s update, match on the verified current primary and leave Record ID out of this import.

If work email is primary for some contacts and personal email is primary for others, split the file by that decision or build a verified primary column row by row. Mapping the entire Work Email column to Email would be wrong for the second group.

## How do you check that both addresses arrived?

1. Compare your chosen primary column with a recent contact export. The [CRM Import Preflight sample](/products/crm-import-preflight#sample) shows how repeated and conflicting matches surface. The offline tool compares one selected email column per file. Check secondary addresses separately in HubSpot.
2. For an update, test one approved existing contact first. Open the result and check the primary, the added address and the owner.
3. Review the import errors even if the contact appears. [Invalid additional email](https://knowledge.hubspot.com/import-and-export/troubleshoot-import-errors) can mean the address was malformed or another contact already uses it. HubSpot can import the contact while omitting the extra address. Verify ownership before retrying that row.
