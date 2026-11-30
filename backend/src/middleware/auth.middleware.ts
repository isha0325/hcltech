import { NextFunction, Request, Response } from 'express';
import { verifyToken } from '@clerk/express';
import { env } from '../config/env';
import { AppError } from './error.middleware';

export type UserRole = 'customer' | 'admin' | 'reviewer';

export interface AuthenticatedUser {
  userId: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

/**
 * Verifies the Clerk Bearer JWT and attaches `req.user`.
 * In development without CLERK_SECRET_KEY configured, allows `x-dev-user-id` and `x-dev-role` headers.
 */
export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.header('authorization');
    const hasBearerToken = Boolean(authHeader && authHeader.startsWith('Bearer '));

    if (!hasBearerToken && env.NODE_ENV === 'development') {
      const devUserId = req.header('x-dev-user-id');
      if (devUserId) {
        const rawRole = (req.header('x-dev-role') || 'customer').toLowerCase();
        const role: UserRole =
          rawRole === 'admin' || rawRole === 'reviewer' ? rawRole : 'customer';
        req.user = { userId: devUserId, role };
        next();
        return;
      }
    }

    if (!env.CLERK_SECRET_KEY) {
      throw new AppError(503, 'AUTH_NOT_CONFIGURED', 'Clerk authentication is not configured');
    }

    if (!hasBearerToken || !authHeader) {
      throw new AppError(401, 'UNAUTHORIZED', 'Missing or invalid Authorization header');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    const payload = await verifyToken(token, { secretKey: env.CLERK_SECRET_KEY });

    if (!payload.sub) {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid authentication token');
    }

    const metadata = (payload.public_metadata || payload.metadata || {}) as Record<
      string,
      unknown
    >;
    const rawRole = typeof metadata.role === 'string' ? metadata.role.toLowerCase() : 'customer';
    const role: UserRole =
      rawRole === 'admin' || rawRole === 'reviewer' ? rawRole : 'customer';

    req.user = {
      userId: payload.sub,
      role,
    };
    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }
    next(new AppError(401, 'UNAUTHORIZED', 'Authentication failed'));
  }
}

/**
 * Restricts route access to admin or reviewer roles.
 */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
    return;
  }

  if (
    env.NODE_ENV !== 'development' &&
    req.user.role !== 'admin' &&
    req.user.role !== 'reviewer'
  ) {
    next(new AppError(403, 'FORBIDDEN', 'Admin or reviewer permissions required'));
    return;
  }

  next();
}
