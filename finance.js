'use strict';

// Accept annual lines or clearly labeled semester tables. Never infer a layout from numbers alone.
function readAward(text, flags = [], verified = []) {
  const fields = {};
  let skipped = 0;
  const categories = [
    ['tuition', /\b(tuition|fees?)\b/i],
    ['living', /\b(housing|living|meals?|books?|travel|transportation|room|board|food)\b/i],
    ['grant', /\bgrants?\b/i],
    ['scholarship', /\bscholarships?\b/i]
  ];
  let table = false;
  let invalidHeader = false;
  const seen = new Set();
  const value = token => Number(token.replace(/[$,\s]/g,''));
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) { table=false; invalidHeader=false; continue; }
    const header = line.toLowerCase().replace(/[|:]/g,' ').trim().replace(/\s+/g,' ');
    if (!line.includes('$') && /\b(fall|spring)\b/.test(header)) {
      table = /^(?:(?:description|item|category|award|cost|type) )?fall spring (?:annual(?: total)?|total|year total)$/.test(header);
      invalidHeader = !table;
      if(table) continue;
    }
    const matches = categories.filter(([,pattern])=>pattern.test(line));
    const dollars = line.match(/\$\s*(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.00)?(?![\w,.])/g) || [];
    const label = line.split('$')[0].trim().toLowerCase().replace(/[|:\s]+/g,' ').trim();
    const normalized=label.replace(/[–—-]+$/, '').trim();
    const unique = !seen.has(normalized);
    // Strip only a recognized timing qualifier. Keep ambiguous amounts for manual review.
    const firstOnly=/\b(?:first[- ]year(?: only)?|year (?:one|1) only|one[- ]time|non[- ]?renewable|not renewable|one[- ]year only|freshman year only)\b/i;
    const monthly=/\b(?:monthly|each month|per month|a month)\b|\/\s*(?:mo|month)\b/i;
    const once=matches[0]?.[0]==='grant' && firstOnly.test(line);
    const periodic=monthly.test(line);
    const charge=periodic && ['tuition','living'].includes(matches[0]?.[0]);
    const cleaned=(once ? line.replace(firstOnly,'') : charge ? line.replace(monthly,'') : line).replace(/\(\s*\)/g,'');
    const ambiguous=/\b(?:weekly|daily|week|weeks|day|days|month|months|biweekly|fortnight|second year|third year|fourth year|night|nightly|nights|bimonthly|quarterly|years|(?:two|three|four)[- ]year|multi[- ]?year)\b/i.test(cleaned);
    const safe = matches.length===1 && (!periodic || charge) && !ambiguous && !(charge && table) && !/loan|work.study|semester|quarter|term|total|subtotal|fall|spring|summer|winter|per credit|up to|estimated aid|\(|-\s*\$/i.test(cleaned);
    const validTable = table && dollars.length===3 && safe &&
      /^[a-zA-Z &/,'-]+$/.test(label) &&
      line.slice(line.indexOf('$')).replace(/\$\s*[\d,.]+/g,'').replace(/[|\s]/g,'')==='' &&
      value(dollars[0])+value(dollars[1])===value(dollars[2]);
    const validSingle = !table && !invalidHeader && safe && dollars.length===1 &&
      !/\d|\$/.test(cleaned.replace(dollars[0], ''));
    if (!unique || !(validTable || validSingle)) {
      const reason = /loan|work.study/i.test(line) ? 'Excluded financing' :
        !unique ? 'Repeated label — check for duplicates' :
        periodic || ambiguous ? 'Verify billing period and enter the correct amount manually' :
        table ? 'Check the semester amounts and annual total' :
        invalidHeader ? 'Unrecognized term layout' :
        dollars.length>1 ? 'Multiple amounts — verify the annual total' :
        /gpa|renew|credits?/i.test(line) ? 'Verify amount and renewal terms' :
        'Check manually';
      flags.push({line:line.trim(),reason});
      skipped++;
      continue;
    }
    const key=once?'firstGrant':charge?'monthlyFee':matches[0][0];
    const annual=value(dollars.at(-1));
    fields[key]=(fields[key]||0)+annual;
    if(validTable) verified.push({label:line.split('$')[0].replace(/[|:]/g,'').trim(),annual});
    seen.add(normalized);
  }
  return {fields,skipped};
}

function repayment(annual, contribution, rate, years) {
  const principal = annual.reduce((sum, cost) => sum + Math.max(0, cost - contribution), 0);
  const months = years * 12;
  const r = rate / 1200;
  const monthly = r ? principal * r / -Math.expm1(-months * Math.log1p(r)) : principal / months;
  return {principal, monthly, interest: r ? Math.max(0, monthly * months - principal) : 0};
}

function payShare(monthly, salary) {
  return salary > 0 ? monthly * 1200 / salary : null;
}

// Find the smallest whole-dollar annual award that brings costs down to the target.
// Unused aid cannot roll forward to cover a more expensive year.
function matchingAid(annual, target) {
  let low = 0;
  let high = Math.max(...annual);
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    const net = annual.reduce((sum, n) => sum + Math.max(0, n - mid), 0);
    if (net <= target) high = mid;
    else low = mid + 1;
  }
  return low;
}


// Track end-of-month balances. Cap the last payment at the amount due.
function schedule(loan, apr, years, extra = 0) {
  const balances = [loan.principal];
  const payment = loan.monthly + extra;
  let interest = 0;
  let balance = loan.principal;
  const count = years * 12;
  for (let n=1; n<=count && balance>0; n++) {
    const charge = balance * apr / 1200;
    interest += charge;
    balance = Math.max(0, balance + charge - payment);
    if (balance < 0.000001 || n === count) balance = 0;
    balances.push(balance);
  }
  return { balances, interest, months: balances.length-1, payment: Math.min(payment,loan.principal*(1+apr/1200)) };
}

if (typeof module !== 'undefined') module.exports = {readAward, repayment, payShare, matchingAid, schedule};
