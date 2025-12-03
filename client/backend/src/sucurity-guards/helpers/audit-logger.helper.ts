import type { Request } from 'express';

export class AuditLogger {
  static extractRequestInfo(request: Request) {
    // Get IP address (handles proxies)
    const ipAddress =
      (request.headers['x-forwarded-for'] as string)?.split(',')[0] ||
      request.headers['x-real-ip'] ||
      request.ip ||
      request.socket.remoteAddress ||
      'unknown';

    // Get user agent
    const userAgent = request.headers['user-agent'] || 'unknown';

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
