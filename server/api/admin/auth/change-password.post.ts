import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { ObjectId } from 'mongodb';

import type { User } from '../../../models/user';

import {
  createAdminToken,
  requireSession,
  setAdminSession,
} from '../../../utils/admin-auth';
import { getDatabase } from '../../../utils/mongodb';

const changePasswordSchema = z
  .object({
    password: z.string().min(8).max(200),
    confirmPassword: z.string().min(8).max(200),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Las contraseñas no coinciden.',
    path: ['confirmPassword'],
  });

export default defineEventHandler(async (event) => {
  const session = await requireSession(event);

  const body = await readBody(event);
  const result = changePasswordSchema.safeParse(body);

  if (!result.success) {
    throw createError({
      statusCode: 400,
      statusMessage: result.error.issues[0]?.message ?? 'Datos inválidos.',
    });
  }

  const db = await getDatabase();
  const users = db.collection<User>('users');

  const user = await users.findOne({
    _id: new ObjectId(session.id),
    isActive: true,
  });

  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Usuario no encontrado o desactivado.',
    });
  }

  const passwordHash = await bcrypt.hash(result.data.password, 12);
  const currentSessionVersion = user.sessionVersion ?? 0;
  const nextSessionVersion = currentSessionVersion + 1;
  const sessionVersionFilter =
    user.sessionVersion === undefined
      ? { sessionVersion: { $exists: false } }
      : { sessionVersion: user.sessionVersion };

  const updateResult = await users.updateOne(
    {
      _id: user._id,
      isActive: true,
      ...sessionVersionFilter,
    },
    {
      $set: {
        passwordHash,
        mustChangePassword: false,
        updatedAt: new Date(),
      },
      $inc: {
        sessionVersion: 1,
      },
    },
  );

  if (updateResult.modifiedCount !== 1) {
    throw createError({
      statusCode: 409,
      statusMessage:
        'La sesión cambió o el usuario fue modificado. Volvé a iniciar sesión.',
    });
  }

  const token = createAdminToken(
    user._id.toString(),
    user.role,
    nextSessionVersion,
  );

  setAdminSession(event, token);

  return {
    success: true,
    message: 'Contraseña actualizada correctamente.',
  };
});
