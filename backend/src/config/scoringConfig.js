/**
 * Configurable Lead Scoring Rules (Max Score = 100)
 * Adjust weights or thresholds here to tune how leads are scored and categorized.
 */
const scoringConfig = {
  maxScore: 100,
  thresholds: {
    hot: 70, // 70 - 100 => Hot
    warm: 40, // 40 - 69 => Warm
    // 0 - 39 => Cold
  },
  weights: {
    budget: {
      maxPoints: 30,
      ranges: {
        '50k_plus': 30,
        '15k_50k': 24,
        '5k_15k': 18,
        '1k_5k': 10,
        'under_1k': 5,
        unspecified: 0,
      },
    },
    interestLevel: {
      maxPoints: 30,
      levels: {
        urgent: 30,
        high: 24,
        medium: 14,
        low: 5,
      },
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
      levels: {
        high: 20,
        medium: 13,
        low: 6,
        none: 0,
      },
    },
  },
};

module.exports = scoringConfig;
