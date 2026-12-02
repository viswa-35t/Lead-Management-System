const User = require('../models/User');
const Lead = require('../models/Lead');

exports.getSalesTeam = async (req, res, next) => {
  try {
    const members = await User.find({ isActive: true })
      .select('name email role department phone')
      .sort({ name: 1 });

    res.json({
      success: true,
      users: members,
    });
  } catch (error) {
    next(error);
  }
};

exports.getAllUsers = async (req, res, next) => {
  try {
    const { search, role } = req.query;
    const filter = {};

    if (role && role !== 'all') {
      filter.role = role;
    }

    if (search && String(search).trim()) {
      const regex = new RegExp(
        String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i'
      );
      filter.$or = [{ name: regex }, { email: regex }, { department: regex }];
    }

    const [users, leadStats] = await Promise.all([
      User.find(filter).select('-password').sort({ createdAt: -1 }),
      Lead.aggregate([
        { $match: { assignedTo: { $ne: null } } },
        {
          $group: {
            _id: '$assignedTo',
            assignedCount: { $sum: 1 },
            convertedCount: {
              $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, 1, 0] },
            },
          },
        },
      ]),
    ]);

    const statsMap = new Map(leadStats.map((s) => [String(s._id), s]));

    const enrichedUsers = users.map((user) => {
      const stats = statsMap.get(String(user._id));
      return {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        department: user.department,
        isActive: user.isActive,
        lastLogin: user.lastLogin,
        createdAt: user.createdAt,
        assignedCount: stats?.assignedCount || 0,
        convertedCount: stats?.convertedCount || 0,
      };
    });

    res.json({
      success: true,
      users: enrichedUsers,
    });
  } catch (error) {
    next(error);
  }
};

exports.createUser = async (req, res, next) => {
  try {
    const { name, email, password, role, phone, department } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required.',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email already exists.',
      });
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: role === 'admin' ? 'admin' : 'sales',
      phone: phone ? String(phone).trim() : '',
      department: department ? String(department).trim() : 'Sales',
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: 'Team member created successfully.',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        department: user.department,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const isSelf = String(user._id) === String(req.user._id);

    if (isSelf && req.body.isActive === false) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own account.',
      });
    }

    if (isSelf && req.body.role && req.body.role !== 'admin') {
      return res.status(400).json({
        success: false,
        message: 'You cannot remove your own administrator role.',
      });
    }

    if (req.body.name !== undefined) user.name = String(req.body.name).trim();
    if (req.body.phone !== undefined) user.phone = String(req.body.phone).trim();
    if (req.body.department !== undefined) user.department = String(req.body.department).trim();
    if (req.body.role !== undefined) user.role = req.body.role === 'admin' ? 'admin' : 'sales';
    if (req.body.isActive !== undefined) user.isActive = Boolean(req.body.isActive);
    if (req.body.password && String(req.body.password).length >= 6) {
      user.password = req.body.password;
    }

    await user.save();

    res.json({
      success: true,
      message: 'User updated successfully.',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        department: user.department,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteUser = async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account.',
      });
    }

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    await Lead.updateMany(
      { assignedTo: user._id },
      { $set: { assignedTo: null, assignedAt: null, assignedBy: null } }
    );

    res.json({
      success: true,
      message: 'User deleted and their assigned leads moved to unassigned.',
    });
  } catch (error) {
    next(error);
  }
};
