# ScholarShift

Compare up to four college offers, then see whether the least expensive school changes if a renewable scholarship ends after the first year.

Open index.html in a browser. No install, account or API key is required. Run the calculation checks with `node --test model.test.js`.

## Try the demo

With tuition growth at zero, Oakridge costs $68,000 over four years. Choose Oakridge University in the scholarship menu. Its total rises by $36,000 and Cedar State becomes the lowest at $80,000. All sample names and numbers are fictional.

## How it works

Each year starts with tuition and fees compounded at the selected annual rate, plus flat living costs. Subtract annual grants and any scholarship still in effect, round to whole dollars and floor at zero. Sum four years. Loans and work-study are excluded from discounts. This estimate omits interest and changes in living costs or grant eligibility. Confirm actual aid conditions with the college.

Editing offers resets the scholarship scenario. Refreshing restores the examples. No offer data is uploaded or saved. Print the comparison to keep a copy.

## AI assistance

OpenAI ChatGPT / Codex helped brainstorm the project and generated the initial interface, calculation logic, tests and documentation. The calculator uses deterministic arithmetic. No AI service processes student data.
