---
title: "How to fix a blank column header in a HubSpot CSV import"
excerpt: "Find the unnamed column behind HubSpot’s “Incorrect number of columns” error and repair the CSV without shifting data into the wrong fields."
date: "2026-12-18"
updated: "2026-12-18"
intentKey: "hubspot-csv-blank-column-header"
keywords: ["HubSpot blank header", "HubSpot incorrect number of columns", "CSV empty column header"]
status: published
reviewed: true
tags: ["CRM", "HubSpot", "Data quality"]
---

Open the **exported CSV** in a text editor and inspect the first line. In a comma-separated file, two adjacent commas outside quotes can reveal an unnamed column. A comma at the very end can mean an extra empty field. Check the records underneath before removing anything.

[HubSpot’s import error guide](https://knowledge.hubspot.com/import-and-export/troubleshoot-import-errors) says **Incorrect number of columns** can mean a column has no header. HubSpot skips the data in that column. If you already ran the import, check which other fields arrived before you retry.

## Why does a five-column file still fail?

Imagine a supplier changed a contact export. Open the free [AI CSV Column Mapper](/tools/csv-column-mapper) and choose **Changed export**. You can also paste this header row by itself.

```csv
Company Name,Contact Email,,Contact Email,Job Title
```

Choose **Map headers**. The mapper flags three columns for review. There are five positions but only four labels. The third position is blank and the second and fourth share one name. Fixing the blank alone leaves two plausible destinations for the contact’s email.

Now look at this fictional data row in your own editor. Keep contact rows out of the mapper.

```csv
"Acorn Paper, Ltd",maya@example.com,Leeds,rep@example.com,Buyer
```

The comma inside the quoted company name belongs to the value. [CSV quoting rules](https://datatracker.ietf.org/doc/html/rfc4180#section-2) explain why counting every comma would give the wrong answer.

## Which column should you remove?

Suppose the supplier confirms the third column holds the contact’s city and the fourth holds the sales rep’s email. You only want to update the city and job title. In a copy, make these decisions by column position.

| Position | Source | Decision |
| --- | --- | --- |
| A | Company Name | Omit from this update |
| B | First Contact Email | Keep as Email to identify the contact |
| C | Blank header | Name it City and keep Leeds |
| D | Second Contact Email | Omit the rep’s address |
| E | Job Title | Keep as Job Title |

**Deleting a comma from the header alone** would move the second Contact Email label over Leeds. Instead, copy the three columns you need, including their values, into a clean sheet. Preserve the original row order. The repaired sample should look like this.

```csv
Email,City,Job Title
maya@example.com,Leeds,Buyer
```

Paste just `Email,City,Job Title` into the mapper and map the headers again. Check that all three suggestions agree with the fields you picked before you save the plan.

If the unnamed column looks empty, inspect the whole column, including rows below the preview. If it’s empty throughout, omit it. If you can’t identify a field you need, stop and ask the source for its definition.

## What if every used column already has a name?

Export just the intended range from a fresh sheet. Reopen the saved CSV and check the first and last fields. If every header has a name but HubSpot can’t match one, use the [mapping guide](https://knowledge.hubspot.com/import-and-export/understand-the-import-tool) to select the correct contact property or skip it. A named column can still point to the wrong property.

Before an update, [compare the selected email with a fresh export](/blog/check-csv-before-hubspot-import). The [CRM Import Preflight sample](/products/crm-import-preflight#sample) shows a separate problem that clean headers can hide. Two incoming rows can still share one address.

For the first approved update, confirm the city and job title on the contact, then verify the owner stayed the same. Save the approved headers with the export instructions so you can spot a changed layout next time.
