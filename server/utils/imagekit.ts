import ImageKit from '@imagekit/nodejs';

export function getImageKitClient() {
  const config = useRuntimeConfig();

  if (!config.imagekitPrivateKey) {
    throw createError({
      statusCode: 500,
      statusMessage: 'ImageKit Private Key no configurada.',
    });
  }

  return new ImageKit({
    privateKey: config.imagekitPrivateKey,
  });
}
