import jwt from 'jsonwebtoken';
import type { JwtPayload } from 'jsonwebtoken';

const COOKIE_NAME = 'ponfood_admin_token';
const SESSION_DURATION = 60 * 60 * 8;

export type AdminRole = 'admin' | 'seller';

export interface AdminSession {
  id: string;
  role: AdminRole;
}

interface AdminTokenPayload extends JwtPayload {
  role: AdminRole;
}

function getJwtSecret(): string {
  const config = useRuntimeConfig();

  if (!config.jwtSecret) {
    throw createError({
      statusCode: 500,
      statusMessage: 'JWT secret no configurado.',
    });
  }

  return config.jwtSecret;
}

export function createAdminToken(): string {
  return jwt.sign({ role: 'admin' }, getJwtSecret(), {
    subject: 'admin',
    expiresIn: '8h',
  });
}

export function setAdminSession(event: H3Event, token: string) {
  setCookie(event, COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DURATION,
  });
}

export function clearAdminSession(event: H3Event) {
  deleteCookie(event, COOKIE_NAME, {
    path: '/',
  });
}

export function getAdminSession(event: H3Event): AdminSession | null {
  const token = getCookie(event, COOKIE_NAME);

  if (!token) {
    return null;
  }

  try {
    const payload = jwt.verify(token, getJwtSecret()) as AdminTokenPayload;

    if (payload.sub !== 'admin' || payload.role !== 'admin') {
      return null;
    }

    return {
      id: payload.sub,
      role: payload.role,
    };
  } catch {
    return null;
  }
}

export function requireAdmin(event: H3Event): AdminSession {
  const session = getAdminSession(event);

  if (!session) {
    throw createError({
      statusCode: 401,
      statusMessage: 'No autorizado.',
    });
  }

  return session;
}
