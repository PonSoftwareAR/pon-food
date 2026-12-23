import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';
import type { JwtPayload } from 'jsonwebtoken';
import type { H3Event } from 'h3';

import type { User, UserRole } from '../models/user';
import { getDatabase } from './mongodb';

const COOKIE_NAME = 'ponfood_admin_token';
const SESSION_DURATION = 60 * 60 * 8;

export type AdminRole = UserRole;

export interface AdminSession {
  id: string;
  username: string;
  role: AdminRole;
  mustChangePassword: boolean;
}

interface AdminTokenPayload extends JwtPayload {
  role: AdminRole;
  sessionVersion?: number;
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

export function createAdminToken(
  userId: string,
  role: AdminRole,
  sessionVersion = 0,
): string {
  return jwt.sign(
    {
      role,
      sessionVersion,
    },
    getJwtSecret(),
    {
      subject: userId,
      expiresIn: '8h',
    },
  );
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

export async function getAdminSession(
  event: H3Event,
): Promise<AdminSession | null> {
  const token = getCookie(event, COOKIE_NAME);

  if (!token) {
    return null;
  }

  let payload: AdminTokenPayload;

  try {
    payload = jwt.verify(token, getJwtSecret()) as AdminTokenPayload;
  } catch {
    return null;
  }

  if (
    !payload.sub ||
    !ObjectId.isValid(payload.sub) ||
    (payload.role !== 'admin' && payload.role !== 'seller')
  ) {
    return null;
  }

  const db = await getDatabase();

  const user = await db.collection<User>('users').findOne({
    _id: new ObjectId(payload.sub),
  });

  if (!user || !user.isActive) {
    return null;
  }

  const currentSessionVersion = user.sessionVersion ?? 0;
  const tokenSessionVersion = payload.sessionVersion ?? 0;

  if (
    user.role !== payload.role ||
    currentSessionVersion !== tokenSessionVersion
  ) {
    return null;
  }

  return {
    id: user._id.toString(),
    username: user.username,
    role: user.role,
    mustChangePassword: user.mustChangePassword ?? false,
  };
}

export async function requireSession(event: H3Event): Promise<AdminSession> {
  const session = await getAdminSession(event);

  if (!session) {
    throw createError({
      statusCode: 401,
      statusMessage: 'No autorizado.',
    });
  }

  return session;
}

export async function requireAdmin(event: H3Event): Promise<AdminSession> {
  const session = await requireSession(event);

  if (session.role !== 'admin') {
    throw createError({
      statusCode: 403,
      statusMessage: 'No tenés permisos para realizar esta operación.',
    });
  }

  if (session.mustChangePassword) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Debés cambiar tu contraseña para continuar.',
    });
  }

  return session;
}
