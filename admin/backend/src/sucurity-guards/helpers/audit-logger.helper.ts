import type { Request } from 'express';

export class AuditLogger {
  static extractRequestInfo(request: Request) {
    if (!request) {
      return {
        ipAddress: 'unknown',
        userAgent: 'unknown',
      };
    }

    const headers = request.headers || {};

    // Get IP address (handles proxies)
    let ipAddress = 'unknown';

    const forwardedFor = headers['x-forwarded-for'];
    if (forwardedFor) {
      ipAddress =
        typeof forwardedFor === 'string'
          ? forwardedFor.split(',')[0].trim()
          : String(forwardedFor).trim();
    } else if (headers['x-real-ip']) {
      ipAddress = String(headers['x-real-ip']).trim();
    } else if (request.ip) {
      ipAddress = request.ip.trim();
    } else if (request.socket?.remoteAddress) {
      ipAddress = request.socket.remoteAddress.trim();
    }

    // Get user agent
    const userAgent = headers['user-agent'] || 'unknown';

    return {
      ipAddress,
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
