---
title: "Why aren’t Meta leads showing up in my CRM?"
excerpt: "Trace a Facebook Lead Ads submission from the Instant Form to the CRM. Check lead access, contact updates and routing before you retry."
date: "2026-12-16"
intentKey: "meta-leads-not-showing-in-crm"
keywords: ["Meta leads not reaching CRM", "Facebook lead ads not syncing", "HubSpot lead syncing", "Meta Instant Form leads missing from CRM"]
status: published
reviewed: true
tags: ["CRM", "Meta Lead Ads", "Integrations", "Automation repair"]
---

If Meta shows a lead and your sales queue is empty, **open one submission and look for its original lead ID in the sync history**. Then check which CRM record the integration wrote to. A returning customer can submit a new request without appearing in a list of new contacts.

## What did the CRM actually receive?

Imagine someone asks for a quote on Monday and books a consultation on Thursday using the same email address. The sales team sees one contact. Did the Thursday request get through?

Here’s a fictional example from a workflow that logs each inquiry against a contact.

| Submission | CRM activity |
| --- | --- |
| Monday · `LEAD-21` | Contact `C-81` created. Quote requested. |
| Thursday · `LEAD-38` | Contact `C-81` updated. Consultation requested. |

Both requests reached the CRM. If the sales alert runs only when someone creates a contact, Thursday’s request won’t trigger it. Check whether the second activity has an owner and a follow-up task before sending the lead again.

[HubSpot explains how it handles matching email addresses](https://knowledge.hubspot.com/records/deduplication-of-records). Your integration may use a different rule. Check whether it creates a record, updates one or logs a separate activity. A contact’s last modified date alone can’t tell you which inquiry arrived.

## Where does the trail stop?

Start with an individual Meta Instant Form submission. Record its Page, form ID, lead ID and submission time with the time zone. If all you have is a campaign total, find the underlying submission first. If you can’t see the form, ask the Page owner to confirm your access.

1. **No matching run.** Compare the Page and form ID on the ad with the ones your integration watches. Two forms can share a name. If the problem began when you switched ads, check the first missing submission against the last one that worked.
2. **The run started but skipped the CRM step.** Read the filter result. A rule that routes inquiries by location might send an unfamiliar postcode to a review queue. Check that queue before changing the rule.
3. **The CRM rejected the write.** Read the error and compare the submitted value with the field’s allowed values. For example, a form might send “Within a month” to a dropdown that accepts “30 days.” Verify the intended mapping with the sales team.
4. **The CRM returned a record ID.** Open that record directly. Look for the submission in its activity history, then check the owner, pipeline and filters on the sales view. If you find the inquiry, follow the assignment or notification step next.

## Why does a test lead work when live leads don’t?

A sample in an integration editor shows what the fields look like. To check live delivery, find a recent eligible submission made while the integration was active and look for a corresponding run.

**If you use Zapier**, check whether the Zap is on, whether it points to the current form ID and whether Zapier has CRM access for that Page. [Zapier’s Facebook Lead Ads guide](https://help.zapier.com/hc/en-us/articles/25377944537997-Facebook-Lead-Ads-Zap-not-triggering) explains why a Page admin can see test data while live submissions fail to start the Zap.

**If you use HubSpot’s built-in sync**, open **Settings → Marketing → Ads → Lead syncing**. Check the specific Facebook Page and whether the sync covers earlier leads. [HubSpot’s lead syncing guide](https://knowledge.hubspot.com/ads/manage-facebook-pages-syncing-leads-to-hubspot) also lists the permissions to verify. Record the current settings before changing anything that could bring in older leads.

## How many inquiries need follow-up?

Use the free [Meta Lead Delivery Audit](/tools/meta-lead-delivery-audit) to compare one form’s lead IDs with a CRM activity export for the same period. Include the original Meta lead ID on both sides. If your CRM only stores the latest ID on each contact, use the integration’s delivery log instead. That log can show a handoff, but you’ll still need the CRM record to confirm the save.

Leave out names, emails and phone numbers. Allow for queued deliveries and check for an existing task or message before retrying a missing ID. If your team tracks inquiries in a spreadsheet, [check for missing Google Sheets rows](/blog/meta-leads-not-showing-in-google-sheets).

## Need help tracing one lead?

The [$99 investigation](/tools/meta-lead-delivery-audit#investigation) covers one submission from one Meta form to one CRM, with up to 90 minutes of read-only review. You’ll get a written timeline, the last step the evidence confirms and what to check next. Repairs are quoted separately. You can describe the issue without sharing customer data or passwords.
