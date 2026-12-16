import { Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { AuthGuard } from '../auth/guards/auth.guard';
import { ACCESS_TOKEN_COOKIE_NAME } from '../common/cookies';
import { type CloudinaryUploadSignature, MediaService } from './media.service';

@ApiTags('media')
@ApiCookieAuth(ACCESS_TOKEN_COOKIE_NAME)
@ApiUnauthorizedResponse({ description: 'Authentication cookie is missing or invalid' })
@Controller('media')
@UseGuards(AuthGuard)
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload-signature')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ description: 'Return signed Cloudinary parameters for avatar upload' })
  createUploadSignature(): CloudinaryUploadSignature {
    return this.mediaService.createAvatarUploadSignature();
  }
}
