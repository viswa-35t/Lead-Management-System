const mongoose = require('mongoose');
const { calculateLeadScore, normalizePhone } = require('../utils/leadScoring');

const noteSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: [true, 'Note text is required'],
      trim: true,
      maxlength: [1000, 'Note cannot exceed 1000 characters'],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    authorName: {
      type: String,
      trim: true,
      default: 'System',
    },
  },
  { timestamps: true }
);

const activitySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    performedByName: {
      type: String,
      trim: true,
      default: 'System',
    },
  },
  { timestamps: true }
);

const leadSchema = new mongoose.Schema(
  {
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
      minlength: [2, 'Customer name must be at least 2 characters'],
      maxlength: [120, 'Customer name cannot exceed 120 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      validate: {
        validator: (value) => normalizePhone(value).length >= 7,
        message: 'Phone number must contain at least 7 digits',
      },
    },
    normalizedPhone: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },
    companyName: {
      type: String,
      trim: true,
      default: '',
      maxlength: [120, 'Company name cannot exceed 120 characters'],
    },
    companySize: {
      type: String,
      enum: ['solo', 'startup', 'smb', 'mid_market', 'enterprise', 'unknown'],
      default: 'unknown',
    },
    industry: {
      type: String,
      trim: true,
      default: '',
      maxlength: [80, 'Industry cannot exceed 80 characters'],
    },
    jobTitle: {
      type: String,
      trim: true,
      default: '',
      maxlength: [80, 'Job title cannot exceed 80 characters'],
    },
    source: {
      type: String,
      required: [true, 'Lead source is required'],
      enum: {
        values: [
          'Website',
          'Referral',
          'Social Media',
          'Email Campaign',
          'Cold Call',
          'Event',
          'Partner',
          'Other',
        ],
        message: 'Invalid lead source',
      },
      default: 'Website',
    },
    requirements: {
      type: String,
      required: [true, 'Lead requirements are required'],
      trim: true,
      minlength: [3, 'Requirements must be at least 3 characters'],
      maxlength: [3000, 'Requirements cannot exceed 3000 characters'],
    },
    budget: {
      type: Number,
      min: [0, 'Budget cannot be negative'],
      default: 0,
    },
    budgetRange: {
      type: String,
      enum: ['under_1k', '1k_5k', '5k_15k', '15k_50k', '50k_plus', 'unspecified'],
      default: 'unspecified',
    },
    interestLevel: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    engagementLevel: {
      type: String,
      enum: ['none', 'low', 'medium', 'high'],
      default: 'low',
    },
    score: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    scoreCategory: {
      type: String,
      enum: ['Hot', 'Warm', 'Cold'],
      default: 'Cold',
    },
    scoreBreakdown: {
      budgetPoints: { type: Number, default: 0 },
      interestPoints: { type: Number, default: 0 },
      companyPoints: { type: Number, default: 0 },
      engagementPoints: { type: Number, default: 0 },
    },
    status: {
      type: String,
      enum: {
        values: ['New', 'Contacted', 'Qualified', 'Converted', 'Lost'],
        message: 'Invalid lead status',
      },
      default: 'New',
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    assignedAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    convertedAt: {
      type: Date,
      default: null,
    },
    lostReason: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Lost reason cannot exceed 500 characters'],
    },
    notes: [noteSchema],
    activities: [activitySchema],
  },
  {
    timestamps: true,
  }
);

leadSchema.index({ status: 1, createdAt: -1 });
leadSchema.index({ scoreCategory: 1, score: -1 });
leadSchema.index({ assignedTo: 1, status: 1 });
leadSchema.index({ source: 1 });
leadSchema.index({ createdAt: -1 });

leadSchema.pre('validate', function prepareLeadFields(next) {
  if (this.phone) {
    this.normalizedPhone = normalizePhone(this.phone);
  }
  const scored = calculateLeadScore(this);
  this.budgetRange = scored.resolvedBudgetRange;
  this.score = scored.score;
  this.scoreCategory = scored.scoreCategory;
  this.scoreBreakdown = scored.scoreBreakdown;
  next();
});

module.exports = mongoose.model('Lead', leadSchema);
