import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { IssueRecord } from '../models/IssueRecord.js';
import { signToken } from '../services/token.service.js';

/**
 * Public User Registration
 * POST /api/auth/register
 */
export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Full name must be at least 2 characters long.',
        },
      });
    }

    if (!email || typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'A valid institutional email address is required.',
        },
      });
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Password must be at least 6 characters long.',
        },
      });
    }

    // Enforce bcrypt's 72-byte input limit
    if (Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Password exceeds maximum length of 72 bytes.',
        },
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Check for existing user with this email
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: {
          code: 'EMAIL_ALREADY_EXISTS',
          message: 'An account with this email address is already registered.',
        },
      });
    }

    // Hash password with bcryptjs work factor 10
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Auto-generate unique institutional member ID
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const memberId = `BN-M-${randomSuffix}`;

    // Security Guard: Public registration strictly assigns role: 'member'.
    // Client-supplied 'role', 'memberId', or 'isActive' in req.body are strictly ignored.
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'member',
      memberId,
      isActive: true,
    });

    // Generate JWT authentication token
    const token = signToken(user);

    return res.status(201).json({
      success: true,
      message: 'Account successfully registered.',
      data: {
        user,
        token,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        error: {
          code: 'EMAIL_ALREADY_EXISTS',
          message: 'An account with this email address is already registered.',
        },
      });
    }
    next(error);
  }
};

/**
 * User Login
 * POST /api/auth/login
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Email and password are required.',
        },
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Generic error helper to prevent email enumeration attacks
    const invalidCredentialsResponse = () =>
      res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Incorrect email address or password.',
        },
      });

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return invalidCredentialsResponse();
    }

    // Reject deactivated accounts
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'ACCOUNT_INACTIVE',
          message: 'This account has been deactivated. Please speak with library administration.',
        },
      });
    }

    // Verify password hash
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return invalidCredentialsResponse();
    }

    const token = signToken(user);

    return res.status(200).json({
      success: true,
      message: 'Authentication successful.',
      data: {
        user,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Fetch Current Authenticated User (Session Restoration)
 * GET /api/auth/me
 */
export const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    data: {
      user: req.user,
    },
  });
};

/**
 * Librarian & Admin: List / Search User Accounts
 * GET /api/auth/users
 */
export const getAllUsers = async (req, res, next) => {
  try {
    const { search, role, status, limit = 100 } = req.query;
    const query = {};

    if (role && ['member', 'librarian', 'admin'].includes(role)) {
      query.role = role;
    }

    if (status === 'active') {
      query.isActive = true;
    } else if (status === 'suspended' || status === 'inactive') {
      query.isActive = false;
    }

    if (search && typeof search === 'string') {
      const term = search.trim();
      query.$or = [
        { name: { $regex: term, $options: 'i' } },
        { email: { $regex: term, $options: 'i' } },
        { memberId: { $regex: term, $options: 'i' } },
      ];
    }

    const users = await User.find(query)
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .limit(Math.min(200, Math.max(1, parseInt(limit, 10))));

    const count = await User.countDocuments(query);

    return res.status(200).json({
      success: true,
      data: {
        users,
        total: count,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Create User Account (Librarian, Member, or Admin)
 * POST /api/auth/users
 */
export const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role = 'member', memberId } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Full name must be at least 2 characters long.',
        },
      });
    }

    if (!email || typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'A valid email address is required.',
        },
      });
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Password must be at least 6 characters long.',
        },
      });
    }

    if (!['member', 'librarian', 'admin'].includes(role)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Role must be member, librarian, or admin.',
        },
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Check for existing account
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: {
          code: 'EMAIL_ALREADY_EXISTS',
          message: 'An account with this email address already exists.',
        },
      });
    }

    // Hash password with bcryptjs
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Generate prefix-based member ID if not explicitly provided
    let finalMemberId = memberId ? memberId.trim() : null;
    if (!finalMemberId) {
      const randomSuffix = Math.floor(100000 + Math.random() * 900000);
      const prefix = role === 'librarian' ? 'BN-LIB' : role === 'admin' ? 'BN-ADM' : 'BN-MEM';
      finalMemberId = `${prefix}-${randomSuffix}`;
    }

    // Check memberId uniqueness
    const existingId = await User.findOne({ memberId: finalMemberId });
    if (existingId) {
      finalMemberId = `${finalMemberId}-${Math.floor(100 + Math.random() * 900)}`;
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role,
      memberId: finalMemberId,
      isActive: true,
    });

    const userJson = user.toJSON();

    return res.status(201).json({
      success: true,
      message: `${role.charAt(0).toUpperCase() + role.slice(1)} account created successfully.`,
      data: {
        user: userJson,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        error: {
          code: 'DUPLICATE_KEY',
          message: 'Email address or Member ID is already registered.',
        },
      });
    }
    next(error);
  }
};

/**
 * Admin: Update User Role (Promote / Demote)
 * PATCH /api/auth/users/:id/role
 */
export const updateUserRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!['member', 'librarian', 'admin'].includes(role)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Role must be member, librarian, or admin.',
        },
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Account not found.',
        },
      });
    }

    // Security guard: Admin cannot alter their own role to prevent accidental lockout
    if (req.user._id.toString() === id) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'CANNOT_MODIFY_SELF',
          message: 'Administrators cannot alter their own account role.',
        },
      });
    }

    // Guard: Prevent demoting the last active administrator
    if (user.role === 'admin' && role !== 'admin') {
      const activeAdminCount = await User.countDocuments({ role: 'admin', isActive: true });
      if (activeAdminCount <= 1) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'LAST_ADMIN',
            message: 'Cannot demote the only remaining active administrator.',
          },
        });
      }
    }

    user.role = role;
    await user.save();

    return res.status(200).json({
      success: true,
      message: `Role updated to ${role}.`,
      data: {
        user: user.toJSON(),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Update User Status (Activate / Suspend)
 * PATCH /api/auth/users/:id/status
 */
export const updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'isActive must be a boolean value.',
        },
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Account not found.',
        },
      });
    }

    // Security guard: Admin cannot deactivate their own account
    if (req.user._id.toString() === id && isActive === false) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'CANNOT_DEACTIVATE_SELF',
          message: 'Administrators cannot deactivate their own account.',
        },
      });
    }

    // Guard: Prevent deactivating the last active administrator
    if (user.role === 'admin' && isActive === false) {
      const activeAdminCount = await User.countDocuments({ role: 'admin', isActive: true });
      if (activeAdminCount <= 1) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'LAST_ADMIN',
            message: 'Cannot suspend the only remaining active administrator.',
          },
        });
      }
    }

    user.isActive = isActive;
    await user.save();

    return res.status(200).json({
      success: true,
      message: `Account has been ${isActive ? 'activated' : 'suspended'}.`,
      data: {
        user: user.toJSON(),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Delete User Account
 * DELETE /api/auth/users/:id
 */
export const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Security guard: Cannot delete yourself
    if (req.user._id.toString() === id) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'CANNOT_DELETE_SELF',
          message: 'Administrators cannot delete their own account.',
        },
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Account not found.',
        },
      });
    }

    // Check for active unreturned loans
    const activeLoans = await IssueRecord.countDocuments({
      userId: id,
      returnedAt: null,
    });

    if (activeLoans > 0) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'ACTIVE_LOANS_EXIST',
          message: `Cannot delete account: patron has ${activeLoans} active physical book loan(s) pending return.`,
        },
      });
    }

    // Check for outstanding unpaid fines
    const unpaidFines = await IssueRecord.countDocuments({
      userId: id,
      finePaid: false,
      fineAmount: { $gt: 0 },
    });

    if (unpaidFines > 0) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'UNPAID_FINES_EXIST',
          message: 'Cannot delete account with outstanding unpaid library fines.',
        },
      });
    }

    await User.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'Account permanently removed from system.',
    });
  } catch (error) {
    next(error);
  }
};
