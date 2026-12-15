import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { type AuthUser, type LoginRequest, LoginRequestSchema } from '@hungphu/shared';
import type { Request, Response } from 'express';
import {
  ACCESS_TOKEN_COOKIE_NAME,
  buildAuthCookieOptions,
  parseExpiresInToMs,
} from '../common/cookies';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthService } from './auth.service';
import { CurrentUser } from './decorators/current-user.decorator';
import { AuthGuard } from './guards/auth.guard';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ZodValidationPipe(LoginRequestSchema))
  @ApiOkResponse({ description: 'Authenticated and set httpOnly access token cookie' })
  @ApiUnauthorizedResponse({ description: 'Invalid credentials or inactive account' })
  async login(
    @Body() body: LoginRequest,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response
  ): Promise<{ user: AuthUser }> {
    const clientIp = request.ip || request.socket.remoteAddress || 'unknown';
    const { accessToken, user } = await this.authService.login(body, clientIp);

    const nodeEnv = process.env.NODE_ENV ?? 'development';
    const maxAgeMs = parseExpiresInToMs(process.env.JWT_EXPIRES_IN ?? '1d');

    response.cookie(
      ACCESS_TOKEN_COOKIE_NAME,
      accessToken,
      buildAuthCookieOptions(nodeEnv, maxAgeMs)
    );

    return { user };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ description: 'Cleared httpOnly access token cookie' })
  logout(@Res({ passthrough: true }) response: Response): { message: string } {
    const nodeEnv = process.env.NODE_ENV ?? 'development';
    response.clearCookie(ACCESS_TOKEN_COOKIE_NAME, buildAuthCookieOptions(nodeEnv));
    return { message: 'Logged out' };
  }

  @Get('me')
  @UseGuards(AuthGuard)
  @ApiCookieAuth(ACCESS_TOKEN_COOKIE_NAME)
  @ApiOkResponse({ description: 'Current authenticated user profile' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid authentication cookie' })
  me(@CurrentUser() user: AuthUser): { user: AuthUser } {
    return { user };
  }
}
