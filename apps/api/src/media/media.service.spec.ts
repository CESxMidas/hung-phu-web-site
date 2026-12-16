import { createHash } from 'node:crypto';
import { ServiceUnavailableException } from '@nestjs/common';
import { MediaService } from './media.service';

describe('MediaService', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('throws 503 when Cloudinary env variables are missing', () => {
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;

    const service = new MediaService();
    expect(() => service.createAvatarUploadSignature(1700000000)).toThrow(
      ServiceUnavailableException
    );
  });

  it('returns valid Cloudinary SHA-1 signature without exposing API_SECRET', () => {
    process.env.CLOUDINARY_CLOUD_NAME = 'hungphu-cloud';
    process.env.CLOUDINARY_API_KEY = '123456';
    process.env.CLOUDINARY_API_SECRET = 'super_secret_value';

    const service = new MediaService();
    const result = service.createAvatarUploadSignature(1700000000);

    const expectedSig = createHash('sha1')
      .update('folder=hungphu/avatars&timestamp=1700000000super_secret_value')
      .digest('hex');

    expect(result).toEqual({
      signature: expectedSig,
      timestamp: 1700000000,
      cloudName: 'hungphu-cloud',
      apiKey: '123456',
      folder: 'hungphu/avatars',
    });
    expect(JSON.stringify(result)).not.toContain('super_secret_value');
  });
});
