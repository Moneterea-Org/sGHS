import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Request, Response } from 'express';

@Injectable()
export class SessionAuthGuard extends AuthGuard('session') {
  private readonly COOKIE_MAX_AGE = 12 * 60 * 60 * 1000; // 12 hours

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const result = (await super.canActivate(context)) as boolean;

    if (result) {
      const request = context.switchToHttp().getRequest<Request>();
      const response = context.switchToHttp().getResponse<Response>();
      const sessionId = request.cookies?._sghs_userId as string | undefined;

      if (sessionId && response && !response.headersSent) {
        this.refreshSessionCookie(response, sessionId);
      }
    }

    return result;
  }

  private refreshSessionCookie(response: Response, sessionId: string): void {
    const isProduction = process.env.NODE_ENV === 'production';
    const domain = isProduction ? 'sghs.so' : 'localhost';
    const sameSite = isProduction ? 'none' : 'lax';
    response.cookie('_sghs_userId', sessionId, {
      httpOnly: true,
      secure: true,
      sameSite: sameSite,
      domain: domain,
      maxAge: this.COOKIE_MAX_AGE, // Refresh cookie max age
      path: '/',
    });
  }
}
