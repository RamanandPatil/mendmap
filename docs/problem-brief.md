# MendMap problem brief

## Why this problem

“Ten years” sounds useful until support asks which part failed. Someone
preparing the call needs to connect the part to a term, locate a contact
and read out the right identifiers. That is the [idea behind MendMap](../README.md#why-mendmap).
The smallest useful starting point is a name the household will recognize.

The evidence below comes from one person's recollection. The demo washer,
receipt and [usability exercise](#how-we-will-judge-usefulness) are fictional.
The exercise deliberately leaves the whole-item end date blank. The demo
washer has a date so that it also appears in the dashboard's upcoming list.
Use a new fictional item for the exercise.

## Target user and problem

The working target user is the household member who takes responsibility for getting a broken item serviced. Look for people who personally arranged or attempted a recent repair, including someone whose request was easy or who stopped before contacting support.

**Problem statement.** When a household item breaks, the person arranging service may have to inspect the appliance for its model, search old messages for its purchase date, and work out which warranty term applies to the failed part. They need to prepare the request with the facts they have and see what still needs checking.

## Recorded evidence

| Source | What it establishes |
| --- | --- |
| Interview 01, reported search and support call | The participant found the model on a sticker on a back corner of the machine. They searched email, SMS, and transaction history around the approximate purchase month to recover the date. On the call they supplied the part number, model, purchase date, and how the machine was bought. |
| Interview 01, reported warranty outcome | The repair was covered. The ten years shown on the panel sticker applied to the motor alone. The failed PCB control board fell under the one-year term for other parts. |
| Interview 01, preferred time to save details | Looking back, the participant would have saved the details at purchase or by installation at the latest, when the technician could explain the machine and its use. |
| Collaborator's suggestions and December 9 feature request | The collaborator suggested saving other support routes and requested optional receipt or warranty import. Phone was the route used in the reported repair. The suggestions establish a preference from this collaborator. |

The participant also wanted model and serial numbers, the purchase date, and support phone, ticket, or chat routes available together. They suggested pairing each warranty duration with a free-text **Applies to** field and keeping all fields editable in the first release. These are design suggestions from this one interview. Serial-number capture is a candidate for the next planning review because the current MVP plan excludes it. [Interview 01](evidence-pack/README.md#interview-01--washing-machine-repair) · [MVP scope](plan.md#out-of-scope-for-the-first-release)

## Assumptions to test

- Other household repair requests involve enough searching to interrupt the request. Look for the last concrete interruption and for cases where the person's existing method worked in one step.
- Whether people actually start a record at purchase or installation and return to fill gaps remains untested. Ask when they last saved an item detail and whether they retrieved it later.
- A saved support route, model, and purchase details cover enough of the next conversation to be useful. Compare the fields actually requested across incidents. Leave room for a provider to ask for something else.
- Seeing each term beside the parts it covers helps someone identify the relevant term and decide what to check with support. The provider confirms whether a particular repair qualifies.

Repair history and cost comparison are implemented. The reported incident
leaves open whether either would have changed the person's next step.
Before expanding them, ask for a case where a prior outcome or a quote
changed someone's decision. [Research priorities](roadmap.md#questions-to-test)

## Short interview guide

Allow about ten minutes. Start with the person's experience before showing MendMap. Ask permission to keep a brief anonymous paraphrase. Explain that they can skip questions, use general descriptions, and keep their documents and devices closed.

1. Think of the last time you tried to get a household item repaired. What happened from the moment you noticed the fault until you got help or stopped trying?
2. How did you decide whom to contact? What information, if any, did you need to provide?
3. Pick one of those details. Where did you look first? What happened next? Which parts went smoothly, and where, if anywhere, did you get stuck?
4. Did warranty coverage come up? If so, how did you check it, and what was still uncertain?
5. Which details had you kept before the fault, if any? When did you save them? What did you keep or need again after that contact?

## Record actual feedback

With permission, copy the blank entry below into a local note for each session. Use a sequence number with no identity key. Record categories such as “purchase date” or “inbox.” Omit actual values, names, contact details, addresses, account or ticket identifiers, and distinctive personal details. Skip audio, screenshots, files, and verbatim quotes. If someone volunteers a sensitive detail, leave it out. Add only a de-identified summary to the [Understand evidence log](evidence-pack/README.md#understand).

| Blank session entry | Notes |
| --- | --- |
| Session number and broad item category | |
| Reported by participant — steps, source types, details needed, outcome | |
| Observed during fictional task — actions, prompts needed, point of difficulty | |
| Participant feedback — what helped, added effort, or was unnecessary, paraphrased | |
| Researcher's interpretation and question to check next | |

Mark an unasked question or an untried task as such. Keep accounts where the person encountered no difficulty.

## How we will judge usefulness

For a future usability check, give the person only a fictional washing-machine name at first. Later, hand them a fictional service card with a model, purchase date, purchase channel, support route, and two terms: ten years for the motor and one year for other parts. Leave the whole-item end date absent. Ask them to prepare a simulated service call about a control-board fault.

| Look for | Record for each attempt |
| --- | --- |
| A partial record is worth starting | Can the person save the name alone, find the item again, and add the card details when they arrive? |
| The item page helps prepare the call | After putting the card aside, can they find the contact route and give the correct model and purchase facts? Note each extra lookup or prompt. |
| Missing information is clear | When asked what they can tell about the warranty, do they recognize the date is unknown and identify what to check? |
| The right term is easy to find | Can they identify the one-year term for the control board and explain what the ten-year term covers? |
| The effort pays off for this person | Ask which step from their own repair this would have saved, if any, and what work keeping the record would add. Capture their reason. |

Mark each task **independent**, **needed help**, or **blocked**, with the step that determined the outcome. Count the MVP as promising for a participant when they can prepare the call independently, identify the applicable part warranty and missing whole-item date, and name a specific search this would spare them at an acceptable entry effort. If they complete the exercise but prefer their existing method, record why. If they need help, revise the step that blocked them and try it again. Compare accounts before drawing conclusions about the working audience.
