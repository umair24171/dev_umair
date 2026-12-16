---
title: "n8n says Success. Why is a lead missing from my CRM?"
excerpt: "Three form submissions and three CRM rows can still hide a missing lead. Compare the IDs, trace the missing inquiry and check what happened before you retry."
date: "2026-12-16"
intentKey: "n8n-success-missing-lead"
keywords: ["n8n successful but no data", "n8n missing CRM lead", "n8n zero items"]
status: published
reviewed: true
tags: ["Integrations", "n8n", "Automation repair"]
---

A successful n8n run can end before the CRM write. For example, a lookup might find no owner for an inquiry and pass nothing to the next step. **Follow one submission ID from the form to the saved record before replaying the run.** A retry could create a second copy of an inquiry that already arrived.

## Which inquiry is missing?

Suppose each eligible form submission should create one inquiry record. Both systems store the form’s original `submission_id`. Here are two fictional exports for the same afternoon.

| Export | First row | Second row | Third row |
| --- | --- | --- | --- |
| Eligible form submissions | A | B | C |
| CRM inquiry records | A | B | B |

Both exports have three rows. A appears once, B appears twice and C is missing from the tracker. The counts alone hide both discrepancies.

Try the example in the free [Form Delivery Check](/tools/form-delivery-check). Add C once at the end of the tracker list and compare again. Only B still needs review. That’s what you’d see if C arrived late.

For your own comparison, use the same form, time zone and submission window. Allow time for queued work. Exclude test entries and requests deliberately held for review. Use anonymized IDs and apply the same replacements to both lists.

If the workflow updates one contact for several inquiries, compare the submission or activity history. One person can make two requests with the same email address. Without an ID that survives the trip, you can’t tell which request arrived from a contact count.

## Where did C disappear?

1. **Check the sender.** Look for C in the form’s delivery history. If the form sent it but you can’t locate a matching execution, check how long n8n keeps those records and follow the [webhook troubleshooting guide](/blog/n8n-webhook-not-working).
2. **Trace the execution.** Inspect the input and output of each filter and lookup. Did C reach the owner lookup? Did a record with the expected owner come out? Check whether a rule deliberately sent C to a different branch.
3. **Verify the write.** Look for the record ID returned by the CRM. Open the destination account and check beyond the current filtered view. If the write timed out, search for the original submission ID before trying again.

For B, compare the two destination record IDs and creation times. Two rows in an export might refer to the same record. If there are two distinct records, check which one triggered follow-up actions before changing either.

## How can the next missing lead trigger an alert?

For a lookup that should always return an owner, n8n’s [Always Output Data setting](https://docs.n8n.io/workflows/components/nodes/) can pass an empty item to the next step when the lookup finds nothing. Check for the required owner ID. Simply counting the items would count the empty placeholder too.

Route a missing owner to a named reviewer or use [Stop And Error](https://docs.n8n.io/flow-logic/error-handling/) to trigger a configured error workflow. Test the alert with a controlled automatic run in an isolated workflow. The [Error Trigger](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.errortrigger/) does not fire during a manual run.

A request that never reaches n8n cannot trigger that alert. Give someone responsibility for comparing the source and destination logs. The [sample operating notes](/samples/inquiry-pilot-operating-notes) show how to assign that review.

## When should you bring in help?

For one missing lead, [automation repair](/services/automation-repair) starts with the last step you can verify and the result you expected. A fictional example is enough for the initial conversation. Leave customer details and credentials out of your message.

If the same gap keeps returning, discuss [monthly maintenance](/services/automation-repair#monthly-maintenance). Agree which events to check, how long to allow for delays and who investigates unresolved cases.
