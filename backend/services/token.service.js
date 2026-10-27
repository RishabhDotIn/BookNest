import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.js';

export const signToken = (user) => {
  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
      email: user.email,
      name: user.name,
      memberId: user.memberId,
    },
    ENV.JWT_SECRET,
    { expiresIn: ENV.JWT_EXPIRES_IN }
  );
};

export const verifyToken = (token) => {
  return jwt.verify(token, ENV.JWT_SECRET);
};

