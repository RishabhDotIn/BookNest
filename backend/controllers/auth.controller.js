import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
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
    const { search, role, limit = 50 } = req.query;
    const query = {};

    if (role && ['member', 'librarian', 'admin'].includes(role)) {
      query.role = role;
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
      .limit(Math.min(100, Math.max(1, parseInt(limit, 10))));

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
