'use strict';

// Only one dollar amount on a labeled annual line is eligible for import.
function readAward(text, flags = []) {
  const fields = {};
  let skipped = 0;
  const categories = [
    ['tuition', /\b(tuition|fees?)\b/i],
    ['living', /\b(housing|living|meals?|books?|travel|transportation|room|board|food)\b/i],
    ['grant', /\bgrants?\b/i],
    ['scholarship', /\bscholarships?\b/i]
  ];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const matches = categories.filter(([, pattern]) => pattern.test(line));
    const dollars = line.match(/\$\s*(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.00)?(?![\w,.])/g) || [];
    if (matches.length !== 1 || dollars.length !== 1 ||
        /loan|work.study|semester|monthly|quarter|term|total|subtotal|fall|spring|summer|winter|per credit|up to|estimated aid|\(|-\s*\$/i.test(line) ||
        /\d|\$/.test(line.replace(dollars[0], ''))) {
      const reason = /loan|work.study/i.test(line) ? 'Excluded financing' :
        dollars.length>1 ? 'Multiple amounts — verify the annual total' :
        /gpa|renew|credits?/i.test(line) ? 'Verify amount and renewal terms' :
        'Check manually';
      flags.push({line:line.trim(),reason});
      skipped++;
      continue;
    }
    const key = matches[0][0];
    fields[key] = (fields[key] || 0) + Number(dollars[0].replace(/[$,\s]/g, ''));
  }
  return {fields, skipped};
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
