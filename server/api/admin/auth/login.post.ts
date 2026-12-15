import bcrypt from 'bcryptjs';
import { z } from 'zod';

import { createAdminToken, setAdminSession } from '../../../utils/admin-auth';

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

  const config = useRuntimeConfig();
  const { username, password } = result.data;

  if (!config.adminUsername || !config.adminPasswordHash) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Credenciales administrativas no configuradas.',
    });
  }

  const usernameMatches = username === config.adminUsername;

  const passwordMatches = await bcrypt.compare(
    password,
    config.adminPasswordHash,
  );

  if (!usernameMatches || !passwordMatches) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Usuario o contraseña incorrectos.',
    });
  }

  const token = createAdminToken();

  setAdminSession(event, token);

  return {
    success: true,
    user: {
      id: 'admin',
      role: 'admin' as const,
    },
  };
});
