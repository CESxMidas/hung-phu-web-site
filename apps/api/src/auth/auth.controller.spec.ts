import { BadRequestException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthController } from './auth.controller';
import type { AuthService } from './auth.service';
import { ACCESS_TOKEN_COOKIE_NAME, buildAuthCookieOptions } from '../common/cookies';

describe('AuthController', () => {
  let controller: AuthController;
  let mockAuthService: {
    activateAccount: jest.Mock;
    resetPassword: jest.Mock;
  };
  let mockRequest: Request;
  let mockResponse: {
    clearCookie: jest.Mock;
  };

  beforeEach(() => {
    mockAuthService = {
      activateAccount: jest.fn(),
      resetPassword: jest.fn(),
    };
    controller = new AuthController(mockAuthService as unknown as AuthService);
    mockRequest = {
      ip: '127.0.0.1',
      headers: {},
    } as unknown as Request;
    mockResponse = {
      clearCookie: jest.fn(),
    };
  });

  it('activateAccount clears existing auth cookie and returns email', async () => {
    mockAuthService.activateAccount.mockResolvedValueOnce({
      message: 'Kích hoạt tài khoản thành công. Bạn có thể đăng nhập ngay.',
      email: 'nhanvien@hungphu.local',
    });

    const result = await controller.activateAccount(
      {
        token: 'invite-token',
        password: 'NewPassword@123',
        confirmPassword: 'NewPassword@123',
      },
      mockRequest,
      mockResponse as unknown as Response
    );

    expect(result).toEqual({
      message: 'Kích hoạt tài khoản thành công. Bạn có thể đăng nhập ngay.',
      email: 'nhanvien@hungphu.local',
    });
    expect(mockResponse.clearCookie).toHaveBeenCalledWith(
      ACCESS_TOKEN_COOKIE_NAME,
      buildAuthCookieOptions(process.env.NODE_ENV ?? 'development')
    );
  });

  it('resetPassword clears existing auth cookie on success', async () => {
    mockAuthService.resetPassword.mockResolvedValueOnce({
      message: 'Đặt lại mật khẩu thành công.',
    });

    const result = await controller.resetPassword(
      {
        token: 'reset-token',
        password: 'NewPassword@123',
        confirmPassword: 'NewPassword@123',
      },
      mockRequest,
      mockResponse as unknown as Response
    );

    expect(result).toEqual({ message: 'Đặt lại mật khẩu thành công.' });
    expect(mockResponse.clearCookie).toHaveBeenCalledWith(
      ACCESS_TOKEN_COOKIE_NAME,
      buildAuthCookieOptions(process.env.NODE_ENV ?? 'development')
    );
  });

  it('does not clear auth cookie when activation or reset fails', async () => {
    mockAuthService.activateAccount.mockRejectedValueOnce(new BadRequestException('Invalid token'));
    mockAuthService.resetPassword.mockRejectedValueOnce(new BadRequestException('Invalid token'));

    await expect(
      controller.activateAccount(
        {
          token: 'bad-token',
          password: 'NewPassword@123',
          confirmPassword: 'NewPassword@123',
        },
        mockRequest,
        mockResponse as unknown as Response
      )
    ).rejects.toThrow(BadRequestException);

    await expect(
      controller.resetPassword(
        {
          token: 'bad-token',
          password: 'NewPassword@123',
          confirmPassword: 'NewPassword@123',
        },
        mockRequest,
        mockResponse as unknown as Response
      )
    ).rejects.toThrow(BadRequestException);

    expect(mockResponse.clearCookie).not.toHaveBeenCalled();
  });
});
