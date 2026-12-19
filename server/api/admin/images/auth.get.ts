import { requireAdmin } from '../../../utils/admin-auth';
import { getImageKitClient } from '../../../utils/imagekit';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const config = useRuntimeConfig();
  console.log(config);

  if (!config.public.imagekitPublicKey) {
    throw createError({
      statusCode: 500,
      statusMessage: 'ImageKit Public Key no configurada.',
    });
  }

  const imagekit = getImageKitClient();

  const { token, expire, signature } =
    imagekit.helper.getAuthenticationParameters();

  return {
    token,
    expire,
    signature,
    publicKey: config.public.imagekitPublicKey,
  };
});
