export const LEAD_SOURCES = [
  'Website',
  'Referral',
  'Social Media',
  'Email Campaign',
  'Cold Call',
  'Event',
  'Partner',
  'Other',
];

export const LEAD_STATUSES = ['New', 'Contacted', 'Qualified', 'Converted', 'Lost'];

export const COMPANY_SIZES = [
  { value: 'unknown', label: 'Unspecified' },
  { value: 'solo', label: 'Solo / Freelancer' },
  { value: 'startup', label: 'Startup (2-10)' },
  { value: 'smb', label: 'Small Business (11-50)' },
  { value: 'mid_market', label: 'Mid-Market (51-250)' },
  { value: 'enterprise', label: 'Enterprise (250+)' },
];

export const BUDGET_RANGES = [
  { value: 'unspecified', label: 'Unspecified' },
  { value: 'under_1k', label: 'Under $1,000' },
  { value: '1k_5k', label: '$1,000 - $4,999' },
  { value: '5k_15k', label: '$5,000 - $14,999' },
  { value: '15k_50k', label: '$15,000 - $49,999' },
  { value: '50k_plus', label: '$50,000+' },
];

export const INTEREST_LEVELS = [
  { value: 'low', label: 'Low (Exploring)' },
  { value: 'medium', label: 'Medium (Comparing)' },
  { value: 'high', label: 'High (Ready Soon)' },
  { value: 'urgent', label: 'Urgent (Immediate Need)' },
];

export const ENGAGEMENT_LEVELS = [
  { value: 'none', label: 'None (No response yet)' },
  { value: 'low', label: 'Low (Initial inquiry)' },
  { value: 'medium', label: 'Medium (Replied / Call booked)' },
  { value: 'high', label: 'High (Demo completed / Active)' },
];

const DEFAULT_WEIGHTS = {
  thresholds: { hot: 70, warm: 40 },
  weights: {
    budget: {
      maxPoints: 30,
      ranges: {
        '50k_plus': 30,
        '15k_50k': 24,
        '5k_15k': 18,
        '1k_5k': 10,
        under_1k: 5,
        unspecified: 0,
      },
    },
    interestLevel: {
      maxPoints: 30,
      levels: { urgent: 30, high: 24, medium: 14, low: 5 },
    },
    companyDetails: {
      maxPoints: 20,
      companySizes: {
        enterprise: 12,
        mid_market: 10,
        smb: 8,
        startup: 6,
        solo: 3,
        unknown: 0,
      },
      hasCompanyName: 4,
      hasIndustry: 2,
      hasJobTitle: 2,
    },
    engagementLevel: {
      maxPoints: 20,
      levels: { high: 20, medium: 13, low: 6, none: 0 },
    },
  },
};

export function previewLeadScore(form, config = DEFAULT_WEIGHTS) {
  const { weights, thresholds } = config || DEFAULT_WEIGHTS;

  let resolvedRange = form.budgetRange || 'unspecified';
  const numericBudget = Number(form.budget) || 0;
  if (resolvedRange === 'unspecified' && numericBudget > 0) {
    if (numericBudget >= 50000) resolvedRange = '50k_plus';
    else if (numericBudget >= 15000) resolvedRange = '15k_50k';
    else if (numericBudget >= 5000) resolvedRange = '5k_15k';
    else if (numericBudget >= 1000) resolvedRange = '1k_5k';
    else resolvedRange = 'under_1k';
  }

  const budgetPoints = Math.min(
    weights.budget.maxPoints,
    weights.budget.ranges[resolvedRange] ?? 0
  );
  const interestPoints = Math.min(
    weights.interestLevel.maxPoints,
    weights.interestLevel.levels[form.interestLevel || 'medium'] ?? 0
  );

  let companyPoints = weights.companyDetails.companySizes[form.companySize || 'unknown'] ?? 0;
  if (form.companyName?.trim()) companyPoints += weights.companyDetails.hasCompanyName;
  if (form.industry?.trim()) companyPoints += weights.companyDetails.hasIndustry;
  if (form.jobTitle?.trim()) companyPoints += weights.companyDetails.hasJobTitle;
  companyPoints = Math.min(weights.companyDetails.maxPoints, companyPoints);

  const engagementPoints = Math.min(
    weights.engagementLevel.maxPoints,
    weights.engagementLevel.levels[form.engagementLevel || 'low'] ?? 0
  );

  const score = Math.min(100, budgetPoints + interestPoints + companyPoints + engagementPoints);
  const scoreCategory =
    score >= thresholds.hot ? 'Hot' : score >= thresholds.warm ? 'Warm' : 'Cold';

  return {
    score,
    scoreCategory,
    breakdown: { budgetPoints, interestPoints, companyPoints, engagementPoints },
  };
}
