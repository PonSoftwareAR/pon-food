import bcrypt from 'bcryptjs';
import { z } from 'zod';

import type { User } from '../../../models/user';

import { createAdminToken, setAdminSession } from '../../../utils/admin-auth';
import { getDatabase } from '../../../utils/mongodb';

const loginSchema = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(200),
});

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const result = loginSchema.safeParse(body);

  if (!result.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Completá el usuario y la contraseña.',
    });
  }

  const { username, password } = result.data;

  const db = await getDatabase();

  const user = await db.collection<User>('users').findOne({
    username,
  });

  if (!user || !user.isActive) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Usuario o contraseña incorrectos.',
    });
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);

  if (!passwordMatches) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Usuario o contraseña incorrectos.',
    });
  }

  const token = createAdminToken(
    user._id.toString(),
    user.role,
    user.sessionVersion ?? 0,
  );

  setAdminSession(event, token);

  return {
    success: true,
    user: {
      id: user._id.toString(),
      username: user.username,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
    },
  };
});
