import type { Request } from 'express';

export class AuditLogger {
  static extractRequestInfo(request?: Request | null) {
    const headers = request?.headers ?? {};
    const forwardedFor = headers['x-forwarded-for'];
    const realIp = headers['x-real-ip'];

    const safeIp = (() => {
      try {
        return request?.ip;
      } catch {
        return undefined;
      }
    })();

    const ipAddress =
      (typeof forwardedFor === 'string'
        ? forwardedFor.split(',')[0]
        : Array.isArray(forwardedFor)
          ? forwardedFor[0]
          : undefined) ||
      (typeof realIp === 'string'
        ? realIp
        : Array.isArray(realIp)
          ? realIp[0]
          : undefined) ||
      safeIp ||
      request?.socket?.remoteAddress ||
      'unknown';

    const userAgent =
      typeof headers['user-agent'] === 'string'
        ? headers['user-agent']
        : 'unknown';

    return {
      ipAddress:
        typeof ipAddress === 'string'
          ? ipAddress.trim()
          : String(ipAddress).trim(),
      userAgent,
    };
  }

  static parseUserAgent(userAgent: string) {
    // Simple parsing - we can use 'ua-parser-js' package for more detailed info
    const isMobile = /mobile|android|iphone|ipad|ipod/i.test(userAgent);
    const isTablet = /tablet|ipad/i.test(userAgent);
    const browser = userAgent.match(
      /(chrome|safari|firefox|edge|opera)[/\s]([\d.]+)/i,
    )?.[1];
    const os = userAgent.match(
      /(windows|mac|linux|android|ios)[/\s]?([\d._]+)?/i,
    )?.[1];

    return {
      isMobile,
      isTablet,
      browser: browser || 'unknown',
      os: os || 'unknown',
      deviceType: isTablet ? 'tablet' : isMobile ? 'mobile' : 'desktop',
    };
  }
}
