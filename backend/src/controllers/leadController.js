const Lead = require('../models/Lead');
const User = require('../models/User');
const scoringConfig = require('../config/scoringConfig');
const { normalizePhone } = require('../utils/leadScoring');

const POPULATE_FIELDS = [
  { path: 'assignedTo', select: 'name email role department' },
  { path: 'assignedBy', select: 'name email' },
  { path: 'createdBy', select: 'name email' },
];

async function findDuplicateLead(email, phone, excludeId = null) {
  const conditions = [];
  if (email) {
    conditions.push({ email: String(email).trim().toLowerCase() });
  }
  const cleanPhone = normalizePhone(phone);
  if (cleanPhone) {
    conditions.push({ normalizedPhone: cleanPhone });
  }
  if (conditions.length === 0) return null;

  const query = { $or: conditions };
  if (excludeId) {
    query._id = { $ne: excludeId };
  }
  return Lead.findOne(query).select('email phone customerName');
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

exports.getScoringConfig = (req, res) => {
  res.json({
    success: true,
    config: scoringConfig,
  });
};

exports.createLead = async (req, res, next) => {
  try {
    const {
      customerName,
      email,
      phone,
      companyName,
      companySize,
      industry,
      jobTitle,
      source,
      requirements,
      budget,
      budgetRange,
      interestLevel,
      engagementLevel,
      assignedTo,
    } = req.body;

    if (!customerName || !email || !phone || !requirements) {
      return res.status(400).json({
        success: false,
        message: 'Customer name, email, phone number, and requirements are required.',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const cleanPhone = normalizePhone(phone);
    if (cleanPhone.length < 7) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid phone number with at least 7 digits.',
      });
    }

    const duplicate = await findDuplicateLead(normalizedEmail, phone);
    if (duplicate) {
      const sameEmail = duplicate.email === normalizedEmail;
      return res.status(409).json({
        success: false,
        message: sameEmail
          ? `Duplicate lead detected: a lead with email "${normalizedEmail}" already exists (${duplicate.customerName}).`
          : `Duplicate lead detected: a lead with phone number "${phone}" already exists (${duplicate.customerName}).`,
      });
    }

    let validAssignee = null;
    if (assignedTo && req.user.role === 'admin') {
      const assigneeUser = await User.findById(assignedTo);
      if (!assigneeUser || !assigneeUser.isActive) {
        return res.status(400).json({
          success: false,
          message: 'Selected employee is invalid or inactive.',
        });
      }
      validAssignee = assigneeUser._id;
    }

    const lead = await Lead.create({
      customerName,
      email: normalizedEmail,
      phone,
      companyName: companyName || '',
      companySize: companySize || 'unknown',
      industry: industry || '',
      jobTitle: jobTitle || '',
      source: source || 'Website',
      requirements,
      budget: budget !== undefined && budget !== '' ? Number(budget) : 0,
      budgetRange: budgetRange || 'unspecified',
      interestLevel: interestLevel || 'medium',
      engagementLevel: engagementLevel || 'low',
      assignedTo: validAssignee,
      assignedBy: validAssignee ? req.user._id : null,
      assignedAt: validAssignee ? new Date() : null,
      createdBy: req.user._id,
      activities: [
        {
          action: 'Lead Created',
          description: `Lead captured from ${source || 'Website'}`,
          performedBy: req.user._id,
          performedByName: req.user.name,
        },
      ],
    });

    const populated = await Lead.findById(lead._id).populate(POPULATE_FIELDS);

    res.status(201).json({
      success: true,
      message: 'Lead created successfully.',
      lead: populated,
    });
  } catch (error) {
    next(error);
  }
};

exports.getLeads = async (req, res, next) => {
  try {
    const {
      search,
      status,
      scoreCategory,
      minScore,
      maxScore,
      assignedTo,
      source,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 10,
    } = req.query;

    const filter = {};

    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [
        { customerName: regex },
        { email: regex },
        { phone: regex },
        { companyName: regex },
        { requirements: regex },
      ];
    }

    if (status && status !== 'all') {
      filter.status = status;
    }

    if (scoreCategory && scoreCategory !== 'all') {
      filter.scoreCategory = scoreCategory;
    }

    if (minScore !== undefined || maxScore !== undefined) {
      filter.score = {};
      if (minScore !== undefined && minScore !== '') {
        filter.score.$gte = Number(minScore);
      }
      if (maxScore !== undefined && maxScore !== '') {
        filter.score.$lte = Number(maxScore);
      }
    }

    if (assignedTo && assignedTo !== 'all') {
      if (assignedTo === 'unassigned') {
        filter.assignedTo = null;
      } else {
        filter.assignedTo = assignedTo;
      }
    }

    if (source && source !== 'all') {
      filter.source = source;
    }

    const allowedSortFields = ['createdAt', 'updatedAt', 'score', 'customerName', 'status'];
    const resolvedSortField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const resolvedSortOrder = sortOrder === 'asc' ? 1 : -1;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [leads, total] = await Promise.all([
      Lead.find(filter)
        .populate(POPULATE_FIELDS)
        .sort({ [resolvedSortField]: resolvedSortOrder })
        .skip(skip)
        .limit(limitNum),
      Lead.countDocuments(filter),
    ]);

    res.json({
      success: true,
      leads,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getLeadById = async (req, res, next) => {
  try {
    const lead = await Lead.findById(req.params.id).populate(POPULATE_FIELDS);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found.',
      });
    }

    res.json({
      success: true,
      lead,
    });
  } catch (error) {
    next(error);
  }
};

exports.updateLead = async (req, res, next) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found.',
      });
    }

    const nextEmail =
      req.body.email !== undefined ? String(req.body.email).trim().toLowerCase() : lead.email;
    const nextPhone = req.body.phone !== undefined ? String(req.body.phone).trim() : lead.phone;

    const duplicate = await findDuplicateLead(nextEmail, nextPhone, lead._id);
    if (duplicate) {
      const sameEmail = duplicate.email === nextEmail;
      return res.status(409).json({
        success: false,
        message: sameEmail
          ? `Another lead already uses email "${nextEmail}".`
          : `Another lead already uses phone number "${nextPhone}".`,
      });
    }

    const editableFields = [
      'customerName',
      'email',
      'phone',
      'companyName',
      'companySize',
      'industry',
      'jobTitle',
      'source',
      'requirements',
      'budget',
      'budgetRange',
      'interestLevel',
      'engagementLevel',
    ];

    editableFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        if (field === 'budget') {
          lead.budget = req.body.budget === '' ? 0 : Number(req.body.budget);
        } else if (field === 'email') {
          lead.email = nextEmail;
        } else {
          lead[field] = req.body[field];
        }
      }
    });

    lead.activities.push({
      action: 'Lead Updated',
      description: 'Lead details and scoring attributes updated',
      performedBy: req.user._id,
      performedByName: req.user.name,
    });

    await lead.save();

    const populated = await Lead.findById(lead._id).populate(POPULATE_FIELDS);

    res.json({
      success: true,
      message: 'Lead updated successfully.',
      lead: populated,
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteLead = async (req, res, next) => {
  try {
    const lead = await Lead.findByIdAndDelete(req.params.id);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found.',
      });
    }

    res.json({
      success: true,
      message: 'Lead deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

exports.assignLead = async (req, res, next) => {
  try {
    const { assignedTo } = req.body;
    const lead = await Lead.findById(req.params.id);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found.',
      });
    }

    const wasPreviouslyAssigned = Boolean(lead.assignedTo);

    if (!assignedTo) {
      lead.assignedTo = null;
      lead.assignedBy = null;
      lead.assignedAt = null;
      lead.activities.push({
        action: 'Lead Unassigned',
        description: 'Lead assignment cleared',
        performedBy: req.user._id,
        performedByName: req.user.name,
      });
    } else {
      const targetUser = await User.findById(assignedTo);
      if (!targetUser) {
        return res.status(404).json({
          success: false,
          message: 'Target team member not found.',
        });
      }
      if (!targetUser.isActive) {
        return res.status(400).json({
          success: false,
          message: 'Cannot assign lead to an inactive user.',
        });
      }

      lead.assignedTo = targetUser._id;
      lead.assignedBy = req.user._id;
      lead.assignedAt = new Date();
      lead.activities.push({
        action: wasPreviouslyAssigned ? 'Lead Reassigned' : 'Lead Assigned',
        description: `${wasPreviouslyAssigned ? 'Reassigned' : 'Assigned'} to ${targetUser.name}`,
        performedBy: req.user._id,
        performedByName: req.user.name,
      });
    }

    await lead.save();
    const populated = await Lead.findById(lead._id).populate(POPULATE_FIELDS);

    res.json({
      success: true,
      message: assignedTo
        ? `Lead ${wasPreviouslyAssigned ? 'reassigned' : 'assigned'} successfully.`
        : 'Lead unassigned successfully.',
      lead: populated,
    });
  } catch (error) {
    next(error);
  }
};

exports.updateLeadStatus = async (req, res, next) => {
  try {
    const { status, lostReason } = req.body;
    const validStatuses = ['New', 'Contacted', 'Qualified', 'Converted', 'Lost'];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed values: ${validStatuses.join(', ')}`,
      });
    }

    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found.',
      });
    }

    const previousStatus = lead.status;
    lead.status = status;

    if (status === 'Converted') {
      lead.convertedAt = lead.convertedAt || new Date();
      lead.lostReason = '';
    } else if (status === 'Lost') {
      lead.convertedAt = null;
      lead.lostReason = lostReason ? String(lostReason).trim() : lead.lostReason || '';
    } else {
      lead.convertedAt = null;
      if (lostReason !== undefined) {
        lead.lostReason = String(lostReason).trim();
      }
    }

    lead.activities.push({
      action: 'Status Changed',
      description:
        previousStatus === status
          ? `Status confirmed as ${status}`
          : `Status updated from ${previousStatus} to ${status}`,
      performedBy: req.user._id,
      performedByName: req.user.name,
    });

    await lead.save();
    const populated = await Lead.findById(lead._id).populate(POPULATE_FIELDS);

    res.json({
      success: true,
      message: `Lead status updated to ${status}.`,
      lead: populated,
    });
  } catch (error) {
    next(error);
  }
};

exports.recalculateScore = async (req, res, next) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found.',
      });
    }

    const scoringFields = [
      'budget',
      'budgetRange',
      'interestLevel',
      'engagementLevel',
      'companySize',
      'companyName',
      'industry',
      'jobTitle',
    ];

    scoringFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        lead[field] = field === 'budget' ? Number(req.body[field]) || 0 : req.body[field];
      }
    });

    await lead.validate();
    lead.activities.push({
      action: 'Score Recalculated',
      description: `Lead score calculated as ${lead.score}/100 (${lead.scoreCategory})`,
      performedBy: req.user._id,
      performedByName: req.user.name,
    });

    await lead.save();
    const populated = await Lead.findById(lead._id).populate(POPULATE_FIELDS);

    res.json({
      success: true,
      message: `Score recalculated: ${lead.score}/100 (${lead.scoreCategory}).`,
      lead: populated,
    });
  } catch (error) {
    next(error);
  }
};

exports.addLeadNote = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text || !String(text).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Note content is required.',
      });
    }

    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found.',
      });
    }

    lead.notes.unshift({
      text: String(text).trim(),
      author: req.user._id,
      authorName: req.user.name,
    });

    lead.activities.push({
      action: 'Note Added',
      description: 'Added follow-up note',
      performedBy: req.user._id,
      performedByName: req.user.name,
    });

    await lead.save();
    const populated = await Lead.findById(lead._id).populate(POPULATE_FIELDS);

    res.status(201).json({
      success: true,
      message: 'Note added successfully.',
      lead: populated,
    });
  } catch (error) {
    next(error);
  }
};
