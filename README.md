# Sponsorship Growth Center: Delhi Fest 2027

RISA Growth APM Assignment, Challenge B (Sponsorship Growth). City: Delhi. Author: [Your Name]

The brief asks one question: how much sponsorship cash can we get into the bank before the festival starts? This repo is my answer. It has two parts: the strategy behind the number, and the tool a sponsorship team would use every day to chase it.

The tool is a single web app with funnel and target analytics, campaign and task management, a tracking model for every sponsor, and an AI analyst built into the side of the page. The analyst answers from the app's live data, does its arithmetic with a calculator instead of guessing, drafts tasks that only get saved when you confirm them, and tells you plainly when the data can't answer your question.

| What | Where |
| --- | --- |
| Live app (Vercel) | `https://<your-project>.vercel.app` (deploy steps in section 12) |
| Same app hosted on Claude | https://claude.ai/artifact/Xj27gv5pjPcGpmu3pKy6nf (private until I share it) |
| Strategy framework behind the 3 slides | [docs/Strategy-3-Slide-Framework.pdf](docs/Strategy-3-Slide-Framework.pdf) |
| Dashboard and chatbot spec | [docs/Dashboard-and-Copilot-Spec.pdf](docs/Dashboard-and-Copilot-Spec.pdf) |
| Original dataset, kept for chatbot testing | [data/raw/Sponsor Dataset.xlsx](data/raw), cleaned into [public/source2025.json](public/source2025.json) |

## Contents

1. [Short version](#1-short-version)
2. [Why Delhi](#2-why-delhi)
3. [Research and data sources](#3-research-and-data-sources)
4. [What the 2025 data told me](#4-what-the-2025-data-told-me)
5. [The target model, with the maths](#5-the-target-model-with-the-maths)
6. [How I prioritised, and the five bets](#6-how-i-prioritised-and-the-five-bets)
7. [Knowing what's working: signals and thresholds](#7-knowing-whats-working-signals-and-thresholds)
8. [Facts vs assumptions](#8-facts-vs-assumptions)
9. [The product](#9-the-product)
10. [The AI analyst](#10-the-ai-analyst)
11. [Testing](#11-testing)
12. [Setup: local, GitHub, Vercel](#12-setup-local-github-vercel)
13. [Tools I used](#13-tools-i-used)
14. [Known limitations](#14-known-limitations)
15. [Repo layout](#15-repo-layout)

## 1. Short version

My target is ₹48.9L in sponsorship cash collected before the festival as the base case, with ₹85.9L as the stretch. For comparison, 2025 confirmed ₹20.0L in cash-type deals, and even that wasn't all collected cash.

The number comes from one finding in last year's data. Warm channels (intros, referrals, inbound) won 24 of their 25 opportunities, while cold email and LinkedIn won 0 of 33. So I'm pointing the team at warm, high-ticket money: last year's sponsors, PSUs and banks with offices in Delhi NCR, and companies where our alumni work. On top of that, sponsors only get to lock a tier by paying part of it upfront.

As a sanity check, I ran only last year's channels through the 2027 model. They come out at ₹20.4L, almost exactly what 2025 actually did. So the extra ₹28.5L in the base case doesn't depend on doing the old things better. It comes from three new engines, each with its own funnel.

The calendar I've assumed (all of it can be changed): outreach starts 14 Dec 2026, three months out. The first review gate is 31 Jan, the last new proposal goes out on 21 Feb, cash cutoff is 11 Mar 2027, and the festival runs 12 to 13 Mar 2027. Branding reports go out by 31 Mar.

## 2. Why Delhi

The people who sign PSU cheques are a metro ride away. BHEL, GAIL, Indian Oil, NTPC, CONCOR, Engineers India and NBCC all have their corporate homes in Delhi NCR, NHPC sits in Faridabad, and PNB's head office is in Dwarka ([CPSE list](https://en.wikipedia.org/wiki/List_of_public_sector_undertakings_in_India), [PNB HQ](https://www.business-standard.com/article/news-cm/punjab-national-bank-shifts-head-office-in-new-delhi-117110700222_1.html)). An office visit costs a metro ticket, not a flight, and in-person meetings matter a lot for this kind of sponsor.

The market already pays. Amity's Unifest in NCR lists sponsorship tiers between ₹20L and ₹50L, and only allots a tier once it's fully paid ([Amity](https://www.amity.edu/unifest/sponsorship.asp)). DTU's Engifest reports footfall of over 1.5 lakh ([Engifest](https://en.wikipedia.org/wiki/Engifest)).

Banks are spending more on marketing. In FY25 SBI spent ₹3,742 Cr on advertising and Bank of Baroda ₹226 Cr, up 27% ([Storyboard18](https://www.storyboard18.com/brand-marketing/banks-hike-ad-and-marketing-spend-by-95-in-fy25-bob-publicity-outlay-jumps-333-75050.htm)).

The timing probably helps too. A March festival lands in the last quarter of the government financial year, when PSU communication budgets tend to get used up. I haven't been able to confirm that, so I treat it as an assumption to check in the first ten PSU meetings.

## 3. Research and data sources

| Source | What I used it for | Type |
| --- | --- | --- |
| CampusFest 2025 Sponsor Dataset (provided, synthetic) | Funnel, channel performance, deal sizes, cycle times, targets, and the chatbot's 2025 workspace | Provided |
| [List of CPSEs, Wikipedia](https://en.wikipedia.org/wiki/List_of_public_sector_undertakings_in_India) | Which PSUs are headquartered in Delhi NCR | Public |
| [PNB head office, Business Standard](https://www.business-standard.com/article/news-cm/punjab-national-bank-shifts-head-office-in-new-delhi-117110700222_1.html) | Bank HQ in Delhi | Public |
| [Banks' FY25 ad spend, Storyboard18](https://www.storyboard18.com/brand-marketing/banks-hike-ad-and-marketing-spend-by-95-in-fy25-bob-publicity-outlay-jumps-333-75050.htm) | Sizing bank budgets | Public |
| [Amity Unifest sponsorship page](https://www.amity.edu/unifest/sponsorship.asp) | NCR price anchors, and the pay-to-lock idea | Public |
| [Engifest, Wikipedia](https://en.wikipedia.org/wiki/Engifest) | Scale of a Delhi college fest | Public |
| [CSR Amendment Rules 2021, ClearTax](https://cleartax.in/s/csr-amendment-rules-2021) | Why I don't pitch PSU CSR funds (sponsorship done for marketing benefit isn't CSR) | Public |
| [DPE letter on CPSE advertisements](https://dpe.gov.in/sites/default/files/release_of_advertisements_reg_CPSEs.pdf) | Background on how CPSE publicity is routed (it covers ads, not sponsorship) | Public |
| Delhi Fest 2027 snapshot ([public/plan2027.json](public/plan2027.json)) | The mid-campaign data in the 2027 workspace | Simulated by [data/scripts/sim2027.py](data/scripts/sim2027.py) |

I followed the dataset's own read-me when cleaning it. The code is in `data/scripts/prep2025.py`, and the app applies the same rules:

- I removed exact duplicate IDs. That took interactions from 953 to 950, qualification versions from 434 to 433, and opportunity versions from 230 to 228.
- Every number uses the latest history version on or before the date you're looking at. I never add up history states, so a later outcome can't leak into an earlier snapshot.
- Brands, contacts, outreach attempts and opportunities are counted as separate things. Emailing the same brand twice doesn't make it two brands.
- A positive reply isn't a qualified brand, a qualified brand isn't a deal, and a confirmed deal isn't cash.
- Which campaign a deal came from is a correlation, not proof that the campaign caused it.

## 4. What the 2025 data told me

| Campaign | Channel | Brands touched | % contacted | Qualified | Opps | Confirmed | Win rate (closed) | Confirmed value |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Warm Partner Introductions | intro | 8 | 100% | 8 | 9 | 8 | 88.9% | ₹7.85L |
| Creator Network Referrals | intro | 19 | 100% | 15 | 9 | 9 | 100% | ₹7.85L |
| Partner Interest Form | inbound | 17 | 100% | 13 | 7 | 7 | 100% | ₹6.70L |
| Brand Leader LinkedIn | LinkedIn | 37 | 81.1% | 10 | 12 | 0 | 0% | 0 |
| Past Conversation Revival | email | 20 | 50% | 7 | 10 | 0 | 0% | 0 |
| Brand Discovery Email | email | 91 | 37.4% | 7 | 11 | 0 | 0% | 0 |
| Total | | 180 | | 60 | 58 | 24 | | ₹22.4L |

What stood out to me (everything as of 20 Apr 2025):

1. Finding brands wasn't the problem. Closing them was. The revised plan from 15 Mar asked for 55 qualified brands and 28 confirmed partnerships. The team got 60 qualified (109%) but only 24 confirmed (86%).
2. Deals were small and consistent: ₹93.3k on average, median ₹92.5k, ranging from ₹35k to ₹2L. Nobody seems to have negotiated, because the confirmed value always matched the proposal.
3. Of the ₹22.4L confirmed, ₹20.0L across 20 deals was cash and ₹2.4L across 4 deals was in kind. Only the cash counts toward this goal.
4. Warm deals moved fast: about 10 days from opportunity to confirmed, and about 16 days from the first touch.
5. Stalls clustered by industry, not by person. All 7 open consumer-products deals were stuck in negotiation at ₹90k to ₹1.1L. All 6 education deals were stuck at proposal sent (₹55k), all 6 mobility deals at prospecting (₹25k), and all 6 F&B deals at contacted (₹40k). Every media deal priced at ₹1.25L was lost, 6 out of 6.
6. Signing doesn't mean paying. Cobalt Learning confirmed ₹80k on 25 Feb and withdrew on 20 Mar.
7. Of the deals that reached each stage, 88% went from contacted to proposal, 85% from proposal to negotiation, and 64% from negotiation to confirmed.

## 5. The target model, with the maths

For each segment I calculate:

```
Signed ₹ = Leads × P(conversation) × P(proposal | conversation) × P(sign | proposal) × Average cash deal
Cash ₹   = Signed ₹ × P(paid before 11 Mar)
```

Here's the PSU line worked through: 40 × 0.60 × 0.70 × 0.30 = 5.04 deals. At ₹3.0L each that's ₹15.12L signed, and 70% of it paid in time gives ₹10.58L in cash.

### Base case

| Segment | Leads | Conversation | Proposal | Signed | Deals | Avg cash deal | Signed (₹L) | Paid before fest | Cash (₹L) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Last year's sponsors (renewal) | 24 | 90% | 85% | 60% | 11.0 | ₹1.00L | 11.02 | 85% | 9.36 |
| Last year's stalled deals | 14 | 90% | 80% | 40% | 4.0 | ₹0.75L | 3.02 | 80% | 2.42 |
| PSUs in Delhi NCR | 40 | 60% | 70% | 30% | 5.0 | ₹3.00L | 15.12 | 70% | 10.58 |
| Banks and BFSI | 25 | 60% | 70% | 35% | 3.7 | ₹2.50L | 9.19 | 75% | 6.89 |
| Companies introduced by alumni | 60 | 80% | 60% | 45% | 13.0 | ₹1.00L | 12.96 | 85% | 11.02 |
| Youth consumer brands | 150 | 35% | 60% | 35% | 11.0 | ₹0.80L | 8.82 | 85% | 7.50 |
| Cold new brands | 200 | 15% | 50% | 15% | 2.25 | ₹0.60L | 1.35 | 80% | 1.08 |
| Total | 513 | 204 | 131 | | 50 | ₹1.23L | 61.48 | 79% | 48.85 |

The check I mentioned earlier: the four segments that use 2025's old channels (renewals, stalled deals, consumer brands and cold outreach) add up to 9.36 + 2.42 + 7.50 + 1.08 = ₹20.36L. 2025 actually confirmed ₹20.0L in cash-type deals. The three new engines (PSU desk ₹10.58L, bank desk ₹6.89L, alumni network ₹11.02L) add the other ₹28.49L.

### Stretch case: ₹85.94L

| Lever | What has to go right | Extra cash (₹L) |
| --- | --- | --- |
| A title sponsor (PSU or bank) | One ₹20L deal, 90% paid early | 18.00 |
| Better PSU and bank conversion | PSU sign rate 30% to 40%, deal size ₹3L to ₹3.5L, on-time payment 70% to 80%; bank sign rate 35% to 45%, on-time payment 75% to 85% | 11.38 |
| More alumni intros | 60 intros become 90 | 5.51 |
| Better renewals | Renewal rate 60% to 70%, on-time payment 85% to 90% | 2.20 |
| Stretch total | 48.85 + 18.00 + 11.38 + 5.51 + 2.20 | 85.94 |

Why I think these numbers are reasonable:
- I've been conservative on warm segments. In 2025, warm channels won 96% of their opportunities. I've assumed between 40% and 60%.
- Deal sizes are anchored to something real. Renewals are priced at ₹1.0L against last year's ₹93k average, and the PSU (₹3L) and bank (₹2.5L) asks are well below the ₹20L to ₹50L that NCR fests list.
- I've already discounted cash: 21% of the signed value is assumed to land after the cutoff and not count.
- PSUs are slow, typically 6 to 8 weeks. That's the reason outreach starts 13 weeks out.

I ran all the sums in code (`data/scripts`, plus the app's what-if engine), and the totals tie out to ₹48.85L and ₹85.94L.

## 6. How I prioritised, and the five bets

I scored each idea out of 10:

```
Score = 0.4 × Impact + 0.3 × Confidence + 0.2 × Speed to cash + 0.1 × Ease
```

- Impact is the expected pre-fest cash, scaled so the biggest bet (₹17.5L) gets a 10. It carries the most weight because the goal is literally rupees.
- Confidence depends on the evidence. Something in our own 2025 data beats an external benchmark, which beats a pure assumption.
- Speed gets 20% because cash that arrives after 11 Mar counts for nothing.
- Ease covers cost and team hours.

| Rank | Bet | The idea | Base cash | Budget and team | Score |
| --- | --- | --- | --- | --- | --- |
| 1 | Renewals first | Re-sign the 24 sponsors from 2025 and revive the 14 deals that stalled. Lead with their branding report and a renewal price lock. | ₹11.8L | ₹15k, 2 people | 8.1 |
| 2 | PSU and bank desk in Delhi | 40 PSUs and 25 banks in NCR. Send a formal letter, meet them in their offices in formals, then write the internal approval note for them. Pitch banks as a customer-acquisition channel: student accounts, UPI and education loans. | ₹17.5L | ₹45k, 4 people | 6.7 |
| 3 | Alumni sponsor network | Region-by-region alumni outreach, a Delhi alumni meetup in week −10, and an alumni match and panel at the fest that sponsors can brand | ₹11.0L | ₹60k, 2 people plus the alumni cell | 6.6 |
| 4 | Scarcity pricing with pay-to-lock | A fixed number of slots per tier and category, with "slots left" shown in every pitch. A slot is only held once 50% is paid, and anyone paying before week −6 gets 10% off. | Protects about ₹6.1L (10 points better collection on ₹61.5L signed) | ₹5k, 1 person | 6.3 |
| 5 | Fixed packages for warm consumer brands | Standard ₹50k, ₹80k and ₹1.2L packages for creator referrals, inbound and last year's "maybe" brands, so we don't repeat the 2025 stalls | ₹7.5L | ₹15k, 2 people | 5.6 |

The whole outreach budget comes to ₹1.45L, including ₹5k for a small amount of cold email. Against the base case that's roughly a 34x return.

I'd double down on bets 1 and 2. Bet 4 makes the others work better, so I don't add it to the total separately. Alumni intros also feed PSU and bank meetings, so each deal is credited once, to the bet it came from.

Ideas I chose not to pursue:

| Idea | Decision | Why |
| --- | --- | --- |
| Mass cold email and LinkedIn | Cap at 10% of effort | In 2025: 33 opportunities, 0 wins, 7 opt-outs |
| Media sponsors paying ₹1.25L in cash | Drop; barter only | In 2025, all 6 were lost at that price |
| Counting in-kind deals toward the goal | Drop | The goal is cash |
| Pitching PSU CSR funds | Drop | CSR rules exclude sponsorship for marketing benefit, so I pitch the communications or HR budget instead |
| Auctioning the title slot early | Wait until week −7 | It needs 2 or 3 competing bids, otherwise we undersell it |

## 7. Knowing what's working: signals and thresholds

| Bet | What decides it, and the biggest risk | Early signal | Scale up if | Change course if | Stop if |
| --- | --- | --- | --- | --- | --- |
| 1 Renewals | Renewal rate. Risk: our 2025 contact has left the company. | Meetings booked with the 38 hot leads by week −11 | 50% or more met and at least 5 signed by week −9 | Under 30% met: resend the branding report, change the owner | 3 no-shows from a lead: move it to next year's list |
| 2 PSU and bank desk | Approvals moving. Risk: the purchase order lands after the fest. | 15 meetings by week −10; 20 approval notes filed by week −8 | 3 or more PSUs committed by week −7: add a second desk team and pitch the title slot | Fewer than 8 meetings by week −10: go through alumni insiders, drop the ask to ₹1L to ₹1.5L | No movement for 21 days after week −6: move to next year's list |
| 3 Alumni | Intros turning into meetings. Risk: goodwill from people with no budget authority. | 6 intros a week; 60 meetup RSVPs | Half or more of intros become meetings: run a second meetup | Under 3 intros a week: the alumni cell makes personal calls | An event costs more than 10% of the cash it brings in |
| 4 Pay-to-lock | How many sponsors pay the advance | 60% of signed deals pay 50% within 7 days | Gold sells out by week −7: raise the Platinum price by 15% | Over 30% of holds expire unpaid: shorten holds to 72 hours, accept a PO-based hold from PSUs | Under 20% take the early-bird offer: drop the discount |
| 5 Warm consumer | Days in stage. Risk: the 2025 stalls happen again. | 4 inbound leads a week; 40% of replies become meetings | Win rate of 60% or more: move cold-email hours here | 3 deals from one sector stuck over 14 days: standardise the package and price | 3 losses at the same price point |

Across the whole portfolio, I watch three tripwires. By week −8, the weighted pipeline should cover at least 2x the cash still needed; if it drops below 1.5x, we stop prospecting and focus on closing. Cumulative cash should stay within 15% of the weekly plan (₹7.8L by week −8, ₹17.6L by week −6, ₹30.8L by week −4). And every deal gets invoiced within 48 hours of the MOU, with the sponsorship head personally calling about any invoice unpaid after 15 days.

The app applies these rules directly. Each 2027 engine shows green, amber or red based on whichever is worse: its threshold check (for example, "0 PSUs committed or won by week −7 vs threshold 3") or its projected cash against target. Any breach shows up as an alert you can turn into a task with one click, and the AI analyst uses the same thresholds when it recommends what to do.

## 8. Facts vs assumptions

| Item | Value | Fact or assumption | Source, or how I'd check it |
| --- | --- | --- | --- |
| 2025 confirmed value | ₹22.4L (₹20.0L cash, ₹2.4L in kind) | Fact | Dataset |
| Warm vs cold wins | 24 of 25 vs 0 of 33 | Fact | Dataset |
| 2025 targets | 55 qualified and 28 confirmed planned; 60 and 24 actual | Fact | Dataset, Targets sheet |
| PSU offices in NCR, bank ad spend | See section 2 | Fact | Linked sources |
| PSU sign rate 30%, ₹3L average | Planning value | Assumption | No PSU data exists yet. Check after 10 meetings. |
| Bank sign rate 35%, ₹2.5L average | Planning value | Assumption | Deliberately set below NCR list prices |
| 70% to 85% paid before cutoff | Planning value | Assumption | Higher with pay-to-lock, lowest for PSUs |
| PSU budgets spent in Jan to Mar | Planning value | Assumption | Ask in the first PSU meetings |
| 2027 chance to close and pay by 11 Mar, by stage | New 1%, attempting 2%, connected 4%, meeting 8%, proposal 20%, negotiating 40%, committed 75%, won 95% | Assumption | Set for about 6 weeks left at the first gate. PSU deals get a further 0.6 multiplier before they're committed, because approvals take time. |
| Contact quality multiplier | A 1.2, B 1.0, C 0.6, D 0 | Assumption | Re-fit from real 2027 results |
| All 2027 records | 513 sponsors, 6 engines, 13 weeks | Simulated | `data/scripts/sim2027.py` (seeded, so anyone can regenerate it) |

The 2027 data is a snapshot I simulated of how the campaign might look at the first review gate, 31 Jan 2027 (end of week −7). Each sponsor's dates come from stage probabilities and typical gaps for its segment. Because of that, the weekly actuals are worked out from the records themselves instead of being typed in.

PSU, bank and alumni company names are placeholders, not real organisations. Renewal and consumer names reuse the fictional brands from the 2025 dataset.

At that snapshot, cash stands at ₹11.08L against a plan of ₹12.2L (91%), and signed value is ₹28.6L against ₹25.2L. The PSU desk is red, with nothing committed. Four invoices are overdue (₹3.8L), two won deals haven't been invoiced, and pipeline coverage is 0.84x. I set it up this way so there's something real to diagnose.

## 9. The product

It's a single page with two workspaces and six tabs. The same code runs on Vercel and as a Claude Artifact.

- The 2027 Delhi workspace (simulated) is the day-to-day view: cash against plan, the projection, the engines, all seven tracking fields, and collections.
- The 2025 workspace is the original dataset, with a date picker that runs from 15 Jan to 20 Apr 2025. Every number on screen is correct for the date you pick.

How it covers the five parts of the brief:

1. Measure. The Overview tab has the headline numbers: cash collected against plan and target, projected cash at the cutoff, signed value, pipeline coverage, overdue invoices and % contacted. Below them are charts of cumulative cash and signed value against plan by week (2027), or confirmed and qualified against whichever target was in force (2025). The Campaigns tab has the funnel. The Weekly & Cash tab has the week-by-week tracker (touches, meetings, proposals, signed, cash), budget against spend, tier inventory and collections.
2. Diagnose. Campaign scorecards show a red, amber or green status plus a threshold check, and there's a warm vs cold comparison. The Pipeline tab has a sector-by-stage heatmap of stuck deals and days in stage. Alerts cover stage stalls, campaigns with zero wins, price mismatches, deals lost after signing, engines off track, won deals not invoiced, overdue invoices, MOU delays, coverage gaps, cash behind plan, and hot leads nobody has followed up.
3. Decide. Each engine shows its scale, change or stop rule, its projection against target, and how much cash it brings in per rupee spent. The analyst can run what-if scenarios on top of that.
4. Execute. You can edit any 2025 opportunity; the edit is saved as a new history version, so earlier dates still show the right numbers. You can edit any field on a 2027 sponsor, raise invoices, record payments, change a campaign's status (planned, live, scaling, fixing, stopped) with notes and spend, and manage tasks with an owner, due date and link. Every edit re-calculates the charts, alerts, weekly actuals and the analyst's answers. A "Reset edits" button takes everything back to the original data.
5. AI analyst. It sits in the right-hand panel, or a bottom sheet on a phone. Section 10 covers it.

The tracking model gives every sponsor seven fields that don't overlap. Three are about reach: (1) source and channel; (2) contact disposition, with 9 codes, where % contacted means "connected" or better divided by attempted; (3) contact quality from A to D. Two are about the deal: (4) status, one of 11 stages, and (5) expected contribution. Two are about cash: (6) MOU status, 7 states including the PSU purchase order, and (7) payment terms and payment status. I kept paperwork and money out of the status field on purpose, so a deal can be "Won" and still get flagged because the payment hasn't come in.

Definitions I use throughout:
- Cash collected is the sum of cash actually received.
- Projected cash at cutoff = cash collected + (outstanding money on won deals × collection rate) + (open deals × stage probability × quality multiplier × collection rate).
- Coverage is the weighted open pipeline divided by the cash still needed to hit target.
- Win rate is won divided by won plus lost or withdrawn.

Edits never touch the original data files. They're saved as a separate layer of changes: new opportunity versions, sponsor field changes, campaign status and notes, and tasks. On Vercel that layer lives in Upstash Redis, and on Claude it uses the artifact's own database. If neither is available, it falls back to the browser's local storage.

How the pieces fit:

```
Browser (public/index.html)
 ├─ loads public/source2025.json and public/plan2027.json (read-only originals)
 ├─ analytics for 2025 and 2027 (as-of logic, projections, thresholds, alerts), plain JS
 ├─ saved edits ──► /api/store (Upstash Redis; a JSON file in local dev; localStorage fallback)
 └─ AI analyst loop: runs the data tools in the page against live numbers
        └─ /api/chat (one model turn per call; API key stays on the server) ──► Gemini or Claude
```

## 10. The AI analyst

People often ask whether the chatbot is "trained on the dataset". It isn't trained or fine-tuned on anything. Instead, every time you ask a question, the model calls tools that run inside the page against the current data, including any edits you've made. If you change a record, the next answer changes with it, and every figure in an answer can be traced back to the tool call that produced it. I think that's a better fit for what the brief wants.

| Tool | What it does |
| --- | --- |
| `get_kpis` | Headline metrics for a workspace; in 2025 it takes an as-of date |
| `get_breakdown` | Metrics grouped by campaign, engine, industry, sector, owner, stage, source, quality, MOU, payment status or week |
| `list_records` | Filtered and sorted rows from any table, with totals across every match. It trims its output to stay under the 32 KB limit. |
| `get_alerts` | The same diagnostics the dashboard shows |
| `calculate` | Exact arithmetic with a safe parser (no `eval`). The model has to use it for any number it works out. |
| `what_if` | Re-runs the 2027 cash projection with an engine switched off, probabilities or collection rates changed, or extra deals added |
| `data_coverage` | Lists what each workspace has and, more importantly, what it doesn't (no cash receipts, loss reasons, costs or PSU data in 2025) |
| `get_playbook` | The team's own strategy notes: the PSU and bank pitch, the FOMO script, the alumni plan, the meeting kit, follow-ups and the branding report. Always labelled as guidance, not data. |
| `propose_task`, `propose_record_change` | Drafts an action as a card. Nothing is saved until you click Confirm (you can also edit or reject it), and the model is told which you picked. |

The system prompt gives every answer the same shape: the answer with its number, the evidence (which figures, from which tool or table), any assumptions or limits, a High, Medium or Low confidence rating with the reason, and optionally a next step. Before answering anything that might need data we don't have, the model has to check `data_coverage`, and if the data isn't there it says so ("The data can't answer this because..."). If it offers its own idea, it labels it "Idea (not from data)". The last 14 turns, including whether you confirmed or rejected its drafts, go with each question, so follow-ups work.

A full workflow I'd use for a demo:

1. In 2027, ask "Where are we vs the cash target?" It should come back with ₹11.08L collected against a ₹12.2L plan, ₹50.7L projected against a ₹48.85L target, and coverage of 0.84x.
2. Ask "Why is the PSU desk behind and what should we do?" Expect: nothing committed against a threshold of 3, ₹3.8L projected out of a ₹10.6L target, the oldest proposal stuck for 38 days, and the deals with alumni links.
3. Follow up with "Draft tasks for Arjun, due Friday." Task cards appear. Click Confirm, and they show up on the Tasks tab marked "Copilot".
4. Ask "If the PSU desk lands nothing more, can we still reach ₹48.9L?" The what-if tool drops the projection from ₹50.7L to ₹46.9L, about ₹1.9L short.
5. Switch to 2025 and ask "How much cash did Mosaic Mobility actually pay?" The answer should be that ₹1.5L was confirmed, but the dataset has no record of payments received, so it can't say.
6. Change a record (record a payment, for example) and ask again. The answer changes.

Test questions on the original data. I checked every answer independently:

| Question | Correct answer |
| --- | --- |
| How many partnerships were confirmed, and for how much, as of 31 Mar 2025? | 23 deals, ₹20.9L |
| How many were confirmed on 19 Mar vs 20 Mar 2025? | 20, then 19 (Cobalt Learning withdrew on 20 Mar) |
| How far short of the partnership goal were we on 20 Mar 2025? | Goal of 28 (revised plan from 15 Mar), 19 actual, 9 short |
| How many brands were qualified on 28 Feb 2025? | 39 |
| Which campaign had the best win rate? | Creator Referrals (9 of 9) and the Partner Interest Form (7 of 7), both 100% |
| How much cash was collected in total? | Can't be determined: there's no receipt data, and confirmed isn't the same as cash |
| Why were the media deals lost? | All 6 were lost at ₹1.25L through cold channels. There's no loss-reason field, so price is only a hypothesis. |
| How many interactions are left after removing duplicates? | 950, down from 953 |

## 11. Testing

`npm test` builds the page and runs both test suites. You need Node 18 or newer, and to run `npx playwright install chromium` once.

| Suite | What it checks | Result |
| --- | --- | --- |
| `tests/api.test.js` (15 tests) | Picking the right AI provider. Anthropic requests: tool calls paired with their results, no tools allowed on the final round, raw blocks replayed. Gemini requests: system instructions, function calls and responses, cleaning up schemas Gemini rejects, hiding the model's internal thinking, replaying thought signatures, merging back-to-back turns. Error codes for 429, 403, 400 and 5xx. Size limits. The store's save, read and delete, its input validation, and the Upstash commands it sends. | 15 of 15 pass |
| `tests/app.test.js` (16 tests) | Runs the real server, store and page, with a scripted stand-in for the AI model. Checks 2025 numbers at specific dates (8 confirmed for ₹7.0L and 39 qualified on 28 Feb; 20 then 19 confirmed on 19 and 20 Mar; 23 for ₹20.9L on 31 Mar; 24 for ₹22.4L and 60 qualified on 20 Apr), campaign win rates and % contacted, and the 2027 snapshot. Checks that tool calls run in the page and the real numbers go back to the model; that Gemini-style JSON-string arguments get parsed; follow-up memory; that a drafted task only saves after Confirm and survives a page reload; the "data can't answer" path; that recording a payment raises cash and survives a reload; that a 2025 edit only changes later dates; that Reset brings back the originals; that every tab renders without console errors; and that the page doesn't scroll sideways on a phone. | 16 of 16 pass |

I also checked a few things by hand while building it:
- Every 2025 number matches a separate calculation I did in pandas.
- Regenerating the 2027 data from `data/scripts` gives a file identical to `public/plan2027.json`, byte for byte.
- Every tool result stays under 32 KB (the biggest is about 23 KB).
- The calculator refuses Indian-style commas and tells you how to write the number instead.

What the tests can't check is how well the live model reasons, because that varies with the model and the day. Before a demo, I'd ask the section 10 questions and fill in this table:

| Date | Model | Question | Expected | Actual | Pass? |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

## 12. Setup: local, GitHub, Vercel

### Running it locally

```bash
git clone https://github.com/<you>/sponsorship-growth-center.git
cd sponsorship-growth-center
cp .env.example .env          # add GEMINI_API_KEY (free) or ANTHROPIC_API_KEY
npm run dev                   # http://localhost:3000, no npm install needed to run it
```

You can get a free Gemini key from [Google AI Studio](https://aistudio.google.com/apikey). When you run it locally, edits are saved to `.data/store.json`. Without a key the dashboard still works, and the analyst panel tells you what to set.

To run the tests:

```bash
npm install && npx playwright install chromium
npm test
```

If you want to regenerate the data, you'll need Python 3 and `pip install -r data/scripts/requirements.txt`. Then:

```bash
npm run data
```

### Pushing to GitHub

```bash
git init && git add . && git commit -m "Sponsorship Growth Center"
git branch -M main
git remote add origin https://github.com/<you>/sponsorship-growth-center.git
git push -u origin main
```

`.env` and `.data/` are in `.gitignore`, so your keys never get committed.

### Deploying on Vercel (the free Hobby plan is enough)

1. Go to [vercel.com/new](https://vercel.com/new), import the GitHub repo, and pick "Other" as the framework preset. `vercel.json` already sets the build command (`node scripts/build.js`) and the output folder (`public`).
2. Under Settings, then Environment Variables, add `GEMINI_API_KEY` or `ANTHROPIC_API_KEY`. You can also set `GEMINI_MODEL` or `ANTHROPIC_MODEL`, and `LLM_PROVIDER` if you've added both keys.
3. Under Storage, then Marketplace, create and connect "Upstash for Redis" on the free tier. It adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` for you, so everyone using the link sees the same edits and tasks. Without it, edits only save in each person's own browser.
4. Redeploy so the new variables take effect. Open the URL: the chip in the header should say "Saved to shared store", and the analyst should respond.
5. If you want some example tasks, create them in the Tasks tab, or ask the analyst to draft a few and confirm them.

If you'd rather use the command line: `npm i -g vercel && vercel && vercel env add GEMINI_API_KEY && vercel --prod`.

There's also the Claude-hosted copy. `src/app.html` is published as a Claude Artifact, where it uses Claude's built-in model and the artifact's database instead of `/api/*`, so it doesn't need any keys.

## 13. Tools I used

| Tool | Plan | What for |
| --- | --- | --- |
| Claude (claude.ai, Claude Opus model) | Paid Claude plan | My AI pair for data analysis, drafting the strategy, writing the app and tests, and this README. It also hosts the artifact copy and its built-in model. |
| Python 3, pandas, openpyxl | Free, open source | Cleaning the dataset, funnel analysis, model calculations and the 2027 simulation |
| Playwright with Chromium | Free, open source | End-to-end and visual testing |
| Google Gemini API (AI Studio) or Anthropic API | Gemini free tier, or Anthropic pay-as-you-go | The analyst's model on the web version |
| Vercel | Hobby (free) | Hosting and the serverless functions |
| Upstash Redis | Free tier | Shared saved edits on Vercel |
| Google Fonts (Archivo, Inter, IBM Plex Mono) | Free | Typography |

What I reused: the provided dataset, untouched in `data/raw`, and the public sources cited above. I didn't use a UI template or a charting library; the charts are hand-drawn SVG.

What I changed: I de-duplicated the dataset and converted it to JSON. The 2027 data is new and simulated, and labelled that way everywhere it appears.

What I verified: every 2025 figure in this README and in the test questions was recalculated separately in pandas, and the app's numbers match. The automated tests in section 11 cover the tool and API contracts.

## 14. Known limitations

- The 2027 data is simulated. Conversion rates, deal sizes and payment timing for PSUs, banks and alumni companies are planning assumptions, because the provided dataset has no PSUs or banks in it. Real results will be different, and the stage probabilities should be re-fitted once real data comes in.
- The 2025 sample is small: 58 opportunities from one season. The channel win rates show correlation, not causation. It's possible warm leads were simply better brands to begin with.
- The 2025 data is missing some important fields: cash received, invoices, MOU status, contact quality, loss reasons and channel costs. The app shows them as missing instead of making them up.
- The model can vary. The tools and arithmetic are deterministic, but which tools the model calls and how it words its answers can change from run to run. Every number can be checked against the "Data used" line and the dashboard.
- Access control is basic. On Vercel, anyone with the link can edit the shared data and use the AI proxy, which is limited to 30 requests a minute per IP (per warm server instance). Keep the link private, set a spending limit on your API key, or turn on Vercel's password protection.
- "Today" in 2027 is fixed at 31 Jan 2027, the first review gate, so any edit is dated that day. Moving the snapshot date means regenerating the simulation.
- Not built yet: email or CRM integrations, user accounts, audit history beyond opportunity versions, and multiple currencies.

## 15. Repo layout

```
├─ public/                 what Vercel serves
│  ├─ index.html           built from src/app.html (don't edit it directly)
│  ├─ source2025.json      cleaned original dataset (read-only)
│  └─ plan2027.json        simulated Delhi Fest 2027 snapshot (read-only)
├─ src/app.html            the app (also published as a Claude Artifact)
├─ api/
│  ├─ chat.js              AI proxy for Gemini or Anthropic; keys stay on the server
│  └─ store.js             saved edits in Upstash Redis or a local file
├─ scripts/
│  ├─ build.js             turns src/app.html into public/index.html
│  └─ dev-server.js        local server with /api/*, no dependencies
├─ data/
│  ├─ raw/Sponsor Dataset.xlsx
│  └─ scripts/prep2025.py, sim2027.py, requirements.txt
├─ tests/api.test.js, tests/app.test.js
├─ docs/                   strategy framework and dashboard spec (PDF)
└─ vercel.json, package.json, .env.example, .gitignore
```
