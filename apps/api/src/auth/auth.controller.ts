import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  type ActivateAccountRequest,
  ActivateAccountRequestSchema,
  type AuthUser,
  type ChangePasswordRequest,
  ChangePasswordRequestSchema,
  type CompleteProfileRequest,
  CompleteProfileRequestSchema,
  type ForgotPasswordRequest,
  ForgotPasswordRequestSchema,
  type LoginRequest,
  LoginRequestSchema,
  type ResetPasswordRequest,
  ResetPasswordRequestSchema,
  type UpdateProfileRequest,
  UpdateProfileRequestSchema,
} from '@hungphu/shared';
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

function extractClientIp(request: Request): string {
  return request.ip || request.socket.remoteAddress || 'unknown';
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ description: 'Authenticated and set httpOnly access token cookie' })
  @ApiUnauthorizedResponse({ description: 'Invalid credentials or inactive account' })
  async login(
    @Body(new ZodValidationPipe(LoginRequestSchema)) body: LoginRequest,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response
  ): Promise<{ user: AuthUser }> {
    const { accessToken, user } = await this.authService.login(body, extractClientIp(request));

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

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ description: 'Password reset link sent to active user email' })
  forgotPassword(
    @Body(new ZodValidationPipe(ForgotPasswordRequestSchema)) body: ForgotPasswordRequest,
    @Req() request: Request
  ): Promise<{ message: string }> {
    return this.authService.forgotPassword(body, extractClientIp(request));
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ description: 'Password reset using valid token' })
  @ApiBadRequestResponse({ description: 'Invalid or expired reset token' })
  async resetPassword(
    @Body(new ZodValidationPipe(ResetPasswordRequestSchema)) body: ResetPasswordRequest,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response
  ): Promise<{ message: string }> {
    const result = await this.authService.resetPassword(body, extractClientIp(request));
    // Xóa cookie phiên cũ trên cùng trình duyệt để tránh tự đăng nhập nhầm tài khoản trước đó
    const nodeEnv = process.env.NODE_ENV ?? 'development';
    response.clearCookie(ACCESS_TOKEN_COOKIE_NAME, buildAuthCookieOptions(nodeEnv));
    return result;
  }

  @Post('activate')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ description: 'Account activated and password set using invite token' })
  @ApiBadRequestResponse({ description: 'Invalid or expired invite token' })
  async activateAccount(
    @Body(new ZodValidationPipe(ActivateAccountRequestSchema)) body: ActivateAccountRequest,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response
  ): Promise<{ message: string; email: string }> {
    const result = await this.authService.activateAccount(body, extractClientIp(request));
    // Xóa cookie phiên cũ trên cùng trình duyệt khi nhân viên kích hoạt tài khoản mới
    const nodeEnv = process.env.NODE_ENV ?? 'development';
    response.clearCookie(ACCESS_TOKEN_COOKIE_NAME, buildAuthCookieOptions(nodeEnv));
    return result;
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard)
  @ApiCookieAuth(ACCESS_TOKEN_COOKIE_NAME)
  @ApiOkResponse({ description: 'Changed password and refreshed session cookie for current device' })
  @ApiBadRequestResponse({ description: 'Invalid current password' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid authentication cookie' })
  async changePassword(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(ChangePasswordRequestSchema)) body: ChangePasswordRequest,
    @Res({ passthrough: true }) response: Response
  ): Promise<{ message: string }> {
    const { message, accessToken } = await this.authService.changePassword(user.id, body);

    const nodeEnv = process.env.NODE_ENV ?? 'development';
    const maxAgeMs = parseExpiresInToMs(process.env.JWT_EXPIRES_IN ?? '1d');

    response.cookie(
      ACCESS_TOKEN_COOKIE_NAME,
      accessToken,
      buildAuthCookieOptions(nodeEnv, maxAgeMs)
    );

    return { message };
  }

  @Post('complete-profile')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard)
  @ApiCookieAuth(ACCESS_TOKEN_COOKIE_NAME)
  @ApiOkResponse({ description: 'Completed staff onboarding profile' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid authentication cookie' })
  completeProfile(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(CompleteProfileRequestSchema)) body: CompleteProfileRequest
  ): Promise<{ user: AuthUser }> {
    return this.authService.completeProfile(user.id, body);
  }

  @Patch('profile')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard)
  @ApiCookieAuth(ACCESS_TOKEN_COOKIE_NAME)
  @ApiOkResponse({ description: 'Updated authenticated user profile' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid authentication cookie' })
  updateProfile(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(UpdateProfileRequestSchema)) body: UpdateProfileRequest
  ): Promise<{ user: AuthUser }> {
    return this.authService.updateProfile(user.id, body);
  }
}
