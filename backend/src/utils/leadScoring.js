const scoringConfig = require('../config/scoringConfig');

/**
 * Derive budgetRange from numeric budget when budget > 0 and range is unspecified.
 */
function inferBudgetRange(budget, budgetRange) {
  if (budgetRange && budgetRange !== 'unspecified') {
    return budgetRange;
  }
  const numericBudget = Number(budget) || 0;
  if (numericBudget >= 50000) return '50k_plus';
  if (numericBudget >= 15000) return '15k_50k';
  if (numericBudget >= 5000) return '5k_15k';
  if (numericBudget >= 1000) return '1k_5k';
  if (numericBudget > 0) return 'under_1k';
  return 'unspecified';
}

/**
 * Calculate lead score (0-100), category (Hot/Warm/Cold), and point breakdown.
 */
function calculateLeadScore(leadData = {}) {
  const { weights, thresholds, maxScore } = scoringConfig;

  const resolvedBudgetRange = inferBudgetRange(leadData.budget, leadData.budgetRange);
  const budgetPoints = Math.min(
    weights.budget.maxPoints,
    weights.budget.ranges[resolvedBudgetRange] ?? 0
  );

  const interestKey = leadData.interestLevel || 'medium';
  const interestPoints = Math.min(
    weights.interestLevel.maxPoints,
    weights.interestLevel.levels[interestKey] ?? 0
  );

  const sizeKey = leadData.companySize || 'unknown';
  let companyPoints = weights.companyDetails.companySizes[sizeKey] ?? 0;
  if (leadData.companyName && String(leadData.companyName).trim().length > 0) {
    companyPoints += weights.companyDetails.hasCompanyName;
  }
  if (leadData.industry && String(leadData.industry).trim().length > 0) {
    companyPoints += weights.companyDetails.hasIndustry;
  }
  if (leadData.jobTitle && String(leadData.jobTitle).trim().length > 0) {
    companyPoints += weights.companyDetails.hasJobTitle;
  }
  companyPoints = Math.min(weights.companyDetails.maxPoints, companyPoints);

  const engagementKey = leadData.engagementLevel || 'low';
  const engagementPoints = Math.min(
    weights.engagementLevel.maxPoints,
    weights.engagementLevel.levels[engagementKey] ?? 0
  );

  const rawTotal = budgetPoints + interestPoints + companyPoints + engagementPoints;
  const score = Math.max(0, Math.min(maxScore, Math.round(rawTotal)));

  let scoreCategory = 'Cold';
  if (score >= thresholds.hot) {
    scoreCategory = 'Hot';
  } else if (score >= thresholds.warm) {
    scoreCategory = 'Warm';
  }

  return {
    score,
    scoreCategory,
    resolvedBudgetRange,
    scoreBreakdown: {
      budgetPoints,
      interestPoints,
      companyPoints,
      engagementPoints,
    },
  };
}

/**
 * Normalize a phone string to digits only for duplicate detection.
 */
function normalizePhone(phone) {
  if (!phone) return '';
  return String(phone).replace(/\D/g, '');
}

module.exports = {
  calculateLeadScore,
  inferBudgetRange,
  normalizePhone,
};
