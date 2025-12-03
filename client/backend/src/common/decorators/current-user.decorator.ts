import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Extract user ID from request
 * Usage: @CurrentUserId() userId: string
 */
export const CurrentUserId = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<{ user?: { sub: string } }>();
    if (!request.user?.sub) {
      throw new Error('User ID (sub) not found in request');
    }
    return request.user.sub;
  },
);

/**
 * Extract full user object from request
 * Usage: @CurrentUser() user: { sub: string; sessionId?: string }
 */
export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx
      .switchToHttp()
      .getRequest<{ user?: { sub: string; sessionId?: string } }>();
    return request.user;
  },
);
