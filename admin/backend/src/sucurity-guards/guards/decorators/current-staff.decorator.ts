import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Extract staff ID from request
 * Usage: @CurrentStaffId() staffId: string
 */
export const CurrentStaffId = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<{ user?: { sub: string } }>();
    if (!request.user?.sub) {
      throw new Error('Staff ID (sub) not found in request');
    }
    return request.user.sub;
  },
);

/**
 * Extract full staff object from request
 * Usage: @CurrentStaff() staff: { sub: string; sessionId?: string }
 */
export const CurrentStaff = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx
      .switchToHttp()
      .getRequest<{ user?: { sub: string; sessionId?: string } }>();
    return request.user;
  },
);
