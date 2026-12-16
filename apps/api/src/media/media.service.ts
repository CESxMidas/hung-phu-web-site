import { createHash } from 'node:crypto';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import type { MediaFolder } from '@hungphu/shared';

export interface CloudinaryUploadSignature {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: MediaFolder;
}

@Injectable()
export class MediaService {
  createUploadSignature(
    folder: MediaFolder = 'hungphu/avatars',
    nowSeconds: number = Math.floor(Date.now() / 1000)
  ): CloudinaryUploadSignature {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

    if (!cloudName || !apiKey || !apiSecret) {
      throw new ServiceUnavailableException(
        'Cloudinary is not configured. Please provide an image URL directly.'
      );
    }

    // Chuẩn ký SHA-1 của Cloudinary: sắp xếp tham số theo bảng chữ cái rồi nối apiSecret
    const payloadToSign = `folder=${folder}&timestamp=${nowSeconds}${apiSecret}`;
    const signature = createHash('sha1').update(payloadToSign).digest('hex');

    return {
      signature,
      timestamp: nowSeconds,
      cloudName,
      apiKey,
      folder,
    };
  }
}
