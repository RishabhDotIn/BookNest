/**
 * Role-Based Access Control (RBAC) middleware generator.
 * Enforces server-side permissions based on the authenticated user's database role.
 *
 * @param  {...(string|string[])} roles - Allowed roles (e.g. 'admin', 'librarian')
 */
export const requireRole = (...roles) => {
  // Support both requireRole(['admin', 'librarian']) and requireRole('admin', 'librarian')
  const allowedRoles = roles.flat();

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required for this operation',
        },
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: `Operation restricted to [${allowedRoles.join(', ')}] roles. Your current role is '${req.user.role}'.`,
        },
      });
    }

    next();
  };
};
