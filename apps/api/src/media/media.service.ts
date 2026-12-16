import { createHash } from 'node:crypto';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';

export interface CloudinaryUploadSignature {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
}

const AVATAR_FOLDER = 'hungphu/avatars';

@Injectable()
export class MediaService {
  createAvatarUploadSignature(nowSeconds: number = Math.floor(Date.now() / 1000)): CloudinaryUploadSignature {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

    if (!cloudName || !apiKey || !apiSecret) {
      throw new ServiceUnavailableException(
        'Cloudinary is not configured. Please provide an avatar URL directly.'
      );
    }

    // Chuẩn ký SHA-1 của Cloudinary: sắp xếp tham số theo bảng chữ cái rồi nối apiSecret
    const payloadToSign = `folder=${AVATAR_FOLDER}&timestamp=${nowSeconds}${apiSecret}`;
    const signature = createHash('sha1').update(payloadToSign).digest('hex');

    return {
      signature,
      timestamp: nowSeconds,
      cloudName,
      apiKey,
      folder: AVATAR_FOLDER,
    };
  }
}
