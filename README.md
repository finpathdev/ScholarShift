# ScholarShift

Compare up to four college offers, then see whether the least expensive school changes if a renewable scholarship ends after the first year.

Open index.html in a browser. No install, account or API key is required. Run the calculation checks with `node --test model.test.js finance.test.js pages.test.js install.test.js labs.test.js trial.test.js explore.test.js family.test.js planner.test.js upgrades.test.js`.

[Open ScholarShift](https://finpathdev.github.io/ScholarShift/) and choose **Install app** in the header for mobile and desktop instructions. Start online. The service worker caches only the local application files. Use Save & resume in Compare to keep one browser-local copy. When updating the offline shell, bump the cache version and asset URLs together.

## Try the demo

With tuition growth at zero, Oakridge costs $68,000 over four years. Choose Oakridge University in the scholarship menu. Its total rises by $36,000 and Cedar State becomes the lowest at $80,000. All sample names and numbers are fictional.

## How it works

Each year starts with tuition and fees compounded at the selected annual rate, plus flat living costs. Add any monthly charges multiplied by the confirmed months billed per year. Subtract recurring grants, first-year grants in year one only, and any scholarship still in effect, round to whole dollars and floor at zero. Sum four years. Loans and work-study are excluded from discounts. This estimate omits interest and changes in living costs or grant eligibility. Confirm actual aid conditions with the college.

Editing or removing an unrelated offer preserves the selected scholarship scenario. Reset demo restores calculator defaults. Refreshing restores the examples. Saved offers only load when you choose Resume. Print the comparison to keep a copy.

## AI assistance

OpenAI ChatGPT / Codex helped brainstorm the project and generated the initial interface, calculation logic, tests and documentation. The calculator uses deterministic arithmetic. No AI service processes student data.

## Import and review

Choose **Import letter** and **Try text**, then **Review**. The example yields $21,000 tuition, $10,900 living costs, $4,000 grants and $8,000 scholarship. Give the offer a name and confirm how long aid lasts. The local parser uses English labels and one whole-dollar amount per line. Remove personal details and subtotals. It cannot reliably interpret tables, multiple scholarship durations or every award format. Check every field before saving. Pasted text is discarded when the import dialog closes.

Explicit monthly costs require confirmation of the billing period. For different billing periods, combine the annual amounts manually and set extra monthly charges to zero. Check earlier saved offers against the letter before using them. Old copies contain the original annual numbers without the source text, so the app cannot recover missing billing periods or grant durations. Codex helped fix offer timing, validation, reporting, scenario selection and accessibility.

## Repayment scenario

Set an annual contribution, fixed interest rate and repayment term. Each year's shortfall adds to the assumed starting balance. Monthly payment equals principal times the monthly rate divided by one minus the discount factor over the term. At zero interest, divide principal by the number of months. Figures are rounded for display. No lender eligibility checks, in-school interest or fees are modeled. Inputs are hypothetical.

Background reading from [Federal Student Aid](https://studentaid.gov/articles/evaluating-financial-aid-offers/) and the [Consumer Financial Protection Bureau](https://www.consumerfinance.gov/ask-cfpb/what-are-the-interest-rates-on-my-student-loans-en-571/).

Codex also generated the local parser, repayment simulator and related tests.

## Compare pay, request a review and save a report

Change the example gross salary to see how much of each month's pretax pay would go to the estimated payment. This is a hypothetical salary, not a career forecast. Select a college under Negotiating aid. A binary search finds the smallest whole-dollar annual award that would match or beat the lowest four-year estimate. Each year's discount is capped at that year's remaining cost.

The editable request uses a local template. Nothing is emailed. Report opens a preview for printing or saving as a self-contained HTML file. Keep downloaded reports private. ChatGPT / Codex helped implement and test these features.

## Try the readers

Use Scanner → Try PDF, Try scanned PDF or Try image. The examples generate fictional files in memory. PDF.js reads selectable text on up to five pages. Image-only pages trigger local OCR automatically. For mixed pages with a typed header and scanned body, enable “Read every PDF page as an image” before selecting the file. English OCR can misread figures even with high confidence. Check the original preview against every amount. Clear removes the preview and text. Contrast and sharpening can be switched off. Tesseract.js runs English optical character recognition locally. This requires an internet connection to load libraries, worker code and language data from jsDelivr. The app does not upload documents. Redact personal information before use. Paste text if scripts are unavailable.

Check every digit and remove duplicated subtotals before continuing. Text extraction can misread columns, dollar signs or digits. Award categorization still uses label matching. Codex generated the new landing page, illustration, reader integration and fictional samples. Libraries include Mozilla PDF.js and Tesseract.js (Apache-2.0).

## Explore the comparison

Choose a year or select a bar for an annual breakdown. Open Payoff simulator to compare a standard payment with a monthly overpayment. Choose the school, adjust the extra amount, then play or scrub the timeline. The report includes the selected payoff scenario. Monthly interest is computed on the outstanding balance before payment. The last payment is capped at the remaining balance plus interest. Verify how your servicer applies extra funds. See [CFPB guidance](https://www.consumerfinance.gov/ask-cfpb/can-i-make-additional-payments-on-my-student-loan-en-607/).

Codex implemented the interactive charts, animation and related tests.

## Navigation and career assumptions

The seven hash routes run on GitHub Pages and share the current comparison while the tab stays open. Refresh resets offers. The theme and any explicitly saved comparison stay in browser storage. The scanner displays potential renewal conditions using local keyword matching. Always verify the terms with the college.

Careers links to six BLS Occupational Outlook Handbook pages with May 2025 U.S. median wages. These are context for a separate user-entered pay scenario. The simple return calculation includes the four-year net cost and four years of forgone pay. It excludes taxes, earnings during study, loan interest, discounting and expenses outside college. Codex implemented the navigation, theme, risk and career features and tests.

## Suggested 2 minute 30 second demo

- 0:00–0:15 — Start with “Middle/High School division.” Introduce the team and ask whether the cheapest freshman year stays cheapest through graduation.
- 0:15–0:40 — Show the three fictional offers. Oakridge starts at $68,000 over four years. Choose Try scholarship loss on Home. Explain why three missing $12,000 awards add $36,000 and Cedar State now costs less.
- 0:40–1:00 — Open Financial Aid. Show the $24,000 gap and $6,000 per year needed to match Cedar State. Explain the aid request is an editable draft.
- 1:00–1:25 — Open Simulator. Compare standard payments and an extra $100 per month. Explain how the monthly balance changes and which assumptions are adjustable.
- 1:25–1:50 — Use Scanner with a fictional sample. Show the review step. Explain local text extraction, keyword matching and why loans are excluded. Cancel before saving to keep the original comparison.
- 1:50–2:15 — Explain a technical decision in your own words. For example, describe why the matching-aid calculation caps discounts at each year's cost. Explain what Codex generated and what you personally designed, tested or changed.
- 2:15–2:30 — Show the report and the install guide. Mention a limitation and how you would test the tool with students.

Codex helped implement the installation guide, manifest, icons, offline cache and tests, and suggested this demo outline.

## Renewal and monthly budget

Financial Aid models a credit-weighted GPA threshold on a 4.0 scale. The next-term target rounds up to a hundredth. Enter the award's actual requirements. Testing loss is a separate choice because policies vary. In Simulator, use Jump to monthly budget to compare take-home pay, living expenses and first-month loan payments. The deduction rate and expenses are illustrative inputs. The report includes the budget for the selected payoff college.

Codex helped implement the projections, interface, report and tests.

## Guided demo and semester tables

Open Guided demo on Home to explore the cost, loan and monthly budget consequences of a fictional offer. Demo changes stay separate from your offers. In Scanner, choose Try table. Annual figures are accepted when a recognized Fall / Spring / Annual Total header is present and both terms add up to the total. Review flagged lines and repeated labels manually. Codex helped implement and test these features.

## Beginner mode

Tap an underlined word for its definition. Open the illustrated bill and toggle the scholarship to see why loans still count toward cost. Mode preference stays in this browser. Codex helped build and test the guide and guided retries.

## Student usability study

[Open the optional test](https://finpathdev.github.io/ScholarShift/?test=1#home) · [Timed recording script](DEMO.md)

Invite volunteers to open the test link in a fresh tab. Ask them to use the fictional examples and work independently. The three tasks measure cost comparison, understanding the aid gap and finding a standard monthly payment. The guided v5 test presents neutral costs, a blank calculator and a monthly factor per $1,000 borrowed. Solved amounts are explained after each challenge. Version 5 changes the loan task from reading a payment to computing it. Hints are optional. Results include hint use and active time, excluding hidden tabs and paused sessions. Keep each version’s results separate. Version 4 keeps costs visible, pauses timing for review and feedback, and summarizes first answers and final outcomes in short rows. Version 3 adds definitions, comparison bars and coaching. The score uses first responses. Retry outcomes are reported separately and time includes active attempts. Earlier progress does not transfer.

The browser saves only the task state, answers, timing, hints and rating for resuming within 24 hours of last activity. Expired data is discarded on the next test visit. Participants can clear results or start over. No automatic upload. If storage is blocked, keep the tab open. Ask participants to copy results only if they want to share them.

For a small pilot, invite five students. Count correct, incorrect and skipped answers separately. Report the number of participants, median time for each task, and the most common point of confusion. Do not count practice runs, automated tests or repeated attempts as separate participants. Keep individual responses out of this public repository. No student results are claimed here.

Codex helped create the test workflow, scoring checks and recording script.

## Find the break-even point

Open Guided demo and choose Find the break-even point. With the sample offers, three funded years tie at $80,000. One year puts Oakridge $24,000 above Cedar State. In Compare, choose any renewable award to check the minimum duration that matches or beats the cheapest alternative. This uses the current tuition growth rate and entered durations independently of the loss toggle. Reports include the threshold and a question for the aid office. Codex helped implement and test this comparison.

## Explore uncertainty

In Financial Aid, set tuition growth and loss to zero, then raise loss to 100%. The risk simulator runs 1,000 reproducible hypothetical trials using the four-year model. Each school shares the same tuition growth draw each run, with independent scholarship loss draws. Ties count for each school. These are illustrative inputs, not forecasts.

In Simulator, change housing and the years after graduation. The future comparison tracks income minus expenses and actual scheduled payments, including smaller final payments. Break-even rent leaves no first-month surplus.

Scanner highlights possible loan, work-study, duration, renewal, total, timing and estimate issues using English text patterns. Verify every line. Save & resume stores one unencrypted comparison with financing and budget settings in localStorage, excluding scanned text and grades. Avoid shared browsers. Deleting the saved copy leaves the open session intact. Codex helped implement and test these tools.

## Family comparison
Open Family comparison on Home or Compare. English, Spanish, Telugu, Arabic, Hindi, Simplified Chinese, Vietnamese, French, Portuguese and Korean are available inside the family tool. Only the language preference is stored by this tool. Use the current offers or enter two temporary examples. For each uncertain renewable scholarship, enumerate keeping its entered duration or ending it after year one. In each combination subtract the cheapest total from each school’s four-year cost. Show each school’s largest difference and highlight the smallest of these differences, including ties. The question prioritizes the largest unresolved change in one school’s cost. This is a comparison of endpoints, not a probability model. No translation service receives student data. Codex assisted with implementation, translation and testing.

## Planning tools

From Home or Compare, try College Decision DNA. Set the yearly family contribution and expected starting salary for each college. Goal selections keep distinct pay assumptions for each career during the session. National BLS medians are context only. The ranking divides a weighted mix of four-year funding gaps by monthly gross pay. Early-loss weights are 0%, 50%, and 100%. No renewal probability is inferred. The recommendation measures affordability alone. It does not assess admissions or academic fit.

In Scholarship Survival Timeline, choose Oakridge and set the last funded year to 1. At zero growth this adds $36,000. Enter $8,000 in replacement aid each affected year to bring the total to $80,000. Recovery is limited to the incremental loss. Planner edits are temporary and do not change saved offers. Parent Mode summarizes the same offers in ten languages, including first-year cost and remaining gaps after the annual budget. Verify translated terms against the original award.

Find tuition queries the [College Scorecard](https://collegescorecard.ed.gov/) schools API using the public, rate-limited DEMO_KEY. Only enter a college name in the search box. Only the search query and fixed API parameters are sent, never offer data or uploaded letters. A click imports a school name and the latest reported in-state or out-of-state tuition and fees into the editor for review. Reporting years can differ and figures may lag current offers. Check the campus, residency and award letter. If offline or rate limited, the app can display labeled recent matches from this tab’s last 60 public college records. Enter amounts manually if no match is available. For higher traffic, use a server-side proxy with a registered key and rate limits. Never put private keys into the static website.

ChatGPT and Codex implemented these planning tools, translations and regression tests with user direction.

## Offline college search

Use Find tuition and type a college name or city. The packaged colleges.json file contains public College Scorecard API records. The app checks the public main branch for a newer copy and caches it when available. The coverage count shows how many schools are indexed out of the operating schools reported by the API. Incomplete coverage is expected while the first batches download. Retrieval dates are not reporting years. Selecting Search online sends the college query to the public API and may be rate limited. The offline index and manual tuition entry work independently of that action.

The scheduled GitHub Action uses scripts/scorecard.py to refresh the index in batches. It preserves the previous data during partial monthly updates. The optional SCORECARD_API_KEY Actions secret is read only by the background job. Without a registered key it uses the public demo quota. Do not put a private key in browser files. Each row contains the nine fields in catalog.js in order, followed by the date retrieved. Missing rates, debt or earnings are marked unavailable. The completion rate describes the reported cohort. Earnings are ten years after entry, not a starting salary.
