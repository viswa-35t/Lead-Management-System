const Lead = require('../models/Lead');
const User = require('../models/User');

const ALL_STATUSES = ['New', 'Contacted', 'Qualified', 'Converted', 'Lost'];
const ALL_CATEGORIES = ['Hot', 'Warm', 'Cold'];

exports.getDashboardAnalytics = async (req, res, next) => {
  try {
    const [
      totalLeads,
      statusGroups,
      sourceGroups,
      scoreGroups,
      unassignedLeads,
      avgScoreAgg,
      recentLeads,
      assigneeGroups,
      monthlyGroups,
      users,
    ] = await Promise.all([
      Lead.countDocuments(),
      Lead.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Lead.aggregate([
        {
          $group: {
            _id: '$source',
            count: { $sum: 1 },
            converted: {
              $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, 1, 0] },
            },
          },
        },
        { $sort: { count: -1 } },
      ]),
      Lead.aggregate([
        {
          $group: {
            _id: '$scoreCategory',
            count: { $sum: 1 },
            converted: {
              $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, 1, 0] },
            },
            avgScore: { $avg: '$score' },
          },
        },
      ]),
      Lead.countDocuments({ assignedTo: null }),
      Lead.aggregate([
        { $group: { _id: null, avgScore: { $avg: '$score' } } },
      ]),
      Lead.find()
        .populate('assignedTo', 'name email role')
        .sort({ createdAt: -1 })
        .limit(6),
      Lead.aggregate([
        { $match: { assignedTo: { $ne: null } } },
        {
          $group: {
            _id: '$assignedTo',
            assignedCount: { $sum: 1 },
            convertedCount: {
              $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, 1, 0] },
            },
            activeCount: {
              $sum: {
                $cond: [{ $in: ['$status', ['New', 'Contacted', 'Qualified']] }, 1, 0],
              },
            },
            hotCount: {
              $sum: { $cond: [{ $eq: ['$scoreCategory', 'Hot'] }, 1, 0] },
            },
          },
        },
      ]),
      Lead.aggregate([
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            total: { $sum: 1 },
            converted: {
              $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, 1, 0] },
            },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 },
      ]),
      User.find({ isActive: true }).select('name email role department').sort({ name: 1 }),
    ]);

    const statusMap = new Map(statusGroups.map((s) => [s._id, s.count]));
    const newLeads = statusMap.get('New') || 0;
    const contactedLeads = statusMap.get('Contacted') || 0;
    const qualifiedLeads = statusMap.get('Qualified') || 0;
    const convertedLeads = statusMap.get('Converted') || 0;
    const lostLeads = statusMap.get('Lost') || 0;
    const pendingLeads = newLeads + contactedLeads + qualifiedLeads;

    const scoreMap = new Map(scoreGroups.map((g) => [g._id, g]));
    const hotLeads = scoreMap.get('Hot')?.count || 0;
    const warmLeads = scoreMap.get('Warm')?.count || 0;
    const coldLeads = scoreMap.get('Cold')?.count || 0;

    const conversionRate =
      totalLeads > 0 ? Number(((convertedLeads / totalLeads) * 100).toFixed(1)) : 0;
    const avgScore =
      avgScoreAgg.length > 0 && avgScoreAgg[0].avgScore !== null
        ? Math.round(avgScoreAgg[0].avgScore)
        : 0;

    const statusChart = ALL_STATUSES.map((status) => ({
      status,
      count: statusMap.get(status) || 0,
    }));

    const sourceChart = sourceGroups.map((item) => ({
      source: item._id || 'Other',
      count: item.count,
      converted: item.converted,
      conversionRate:
        item.count > 0 ? Number(((item.converted / item.count) * 100).toFixed(1)) : 0,
    }));

    const scoreCategoryChart = ALL_CATEGORIES.map((category) => {
      const entry = scoreMap.get(category);
      const count = entry?.count || 0;
      const converted = entry?.converted || 0;
      return {
        category,
        count,
        converted,
        avgScore: entry?.avgScore ? Math.round(entry.avgScore) : 0,
        conversionRate: count > 0 ? Number(((converted / count) * 100).toFixed(1)) : 0,
      };
    });

    const assigneeStatsMap = new Map(
      assigneeGroups.map((item) => [String(item._id), item])
    );

    const employeePerformance = users.map((user) => {
      const stats = assigneeStatsMap.get(String(user._id));
      const assignedCount = stats?.assignedCount || 0;
      const convertedCount = stats?.convertedCount || 0;
      return {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        assignedCount,
        activeCount: stats?.activeCount || 0,
        convertedCount,
        hotCount: stats?.hotCount || 0,
        conversionRate:
          assignedCount > 0
            ? Number(((convertedCount / assignedCount) * 100).toFixed(1))
            : 0,
      };
    });

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyTrend = monthlyGroups.map((m) => ({
      label: `${monthNames[(m._id.month - 1) % 12]} ${m._id.year}`,
      total: m.total,
      converted: m.converted,
    }));

    res.json({
      success: true,
      summary: {
        totalLeads,
        newLeads,
        contactedLeads,
        qualifiedLeads,
        convertedLeads,
        lostLeads,
        pendingLeads,
        hotLeads,
        warmLeads,
        coldLeads,
        unassignedLeads,
        conversionRate,
        avgScore,
      },
      statusChart,
      sourceChart,
      scoreCategoryChart,
      recentLeads,
      employeePerformance,
      monthlyTrend,
    });
  } catch (error) {
    next(error);
  }
};
