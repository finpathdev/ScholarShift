'use strict';

function project(offer, growth = 0, loseAward = false) {
  const { tuition, living, grant, scholarship, years } = offer;
  const duration = loseAward ? 1 : years;
  const annual = Array.from({ length: 4 }, (_, i) => {
    const costs = tuition * (1 + growth / 100) ** i + living;
    const giftAid = grant + (i < duration ? scholarship : 0);
    return Math.max(0, Math.round(costs - giftAid));
  });
  return { annual, total: annual.reduce((sum, cost) => sum + cost, 0) };
}

if (typeof module !== 'undefined') module.exports = project;
