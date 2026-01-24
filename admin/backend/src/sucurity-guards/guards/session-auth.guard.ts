import { Injectable, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { Request, Response } from 'express';
import { IS_PUBLIC_KEY } from './decorators/public.decorator';

@Injectable()
export class SessionAuthGuard extends AuthGuard('session') {
  private readonly COOKIE_MAX_AGE = 12 * 60 * 60 * 1000; // 12 hours

  constructor(private reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Check if route is marked as public
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      // Skip authentication for public routes
      // Public route detected, skipping authentication
      return true;
    }

    try {
      const result = (await super.canActivate(context)) as boolean;

      if (result) {
        const request = context.switchToHttp().getRequest<Request>();
        const response = context.switchToHttp().getResponse<Response>();
        const sessionId = request.cookies?._sghs_staffId as string | undefined;

        if (sessionId && response && !response.headersSent) {
          this.refreshSessionCookie(response, sessionId);
        }
      }

      return result;
    } catch (error) {
      // Log the error for debugging
      console.error('SessionAuthGuard error:', error);
      // Re-throw the error to maintain proper error handling
      throw error;
    }
  }

  private refreshSessionCookie(response: Response, sessionId: string): void {
    // const isProduction = process.env.NODE_ENV === 'production';
    // const cookieDomain =
    //   process.env.COOKIE_DOMAIN || (isProduction ? '.sghs.so' : undefined);
    // const cookieSameSite =
    //   process.env.COOKIE_SAME_SITE || (isProduction ? 'none' : 'lax');

    // response.cookie('_sghs_staffId', sessionId, {
    //   httpOnly: true,
    //   secure: isProduction || process.env.COOKIE_SECURE === 'true',
    //   sameSite: cookieSameSite as 'strict' | 'lax' | 'none',
    //   domain: cookieDomain,
    //   maxAge: this.COOKIE_MAX_AGE, // Refresh cookie max age
    //   path: '/',
    // });

    response.cookie('_sghs_staffId', sessionId, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      domain: 'sghs.so',
      maxAge: this.COOKIE_MAX_AGE, // Refresh cookie max age
      path: '/',
    });
  }
}
