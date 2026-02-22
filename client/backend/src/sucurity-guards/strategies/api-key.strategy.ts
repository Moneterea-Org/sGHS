// import { Injectable, UnauthorizedException } from '@nestjs/common';
// import { PassportStrategy } from '@nestjs/passport';
// import { Strategy } from 'passport-custom';
// import { Request } from 'express';
// import { ApiKeyService } from 'src/api-key/api-key.service';

// interface ApiKeyPayload {
//   type: string;
//   staffId: string;
//   service: string;
//   permissions: string[];
// }
// @Injectable()
// export class ApiKeyStrategy extends PassportStrategy(Strategy, 'api-key') {
//   constructor(private readonly apiKeyService: ApiKeyService) {
//     super();
//   }

//   async validate(request: Request): Promise<ApiKeyPayload> {
//     const secretKey = this.extractSecretKey(request);

//     if (!secretKey) {
//       throw new UnauthorizedException('No API key provided');
//     }

//     // Only accept secret keys (sk_xxx)
//     if (!secretKey.startsWith('sk_')) {
//       throw new UnauthorizedException(
//         'Invalid API key format. Use secret key (sk_xxx)',
//       );
//     }

//     const validKey = await this.apiKeyService.validateSecretKey(secretKey);

//     if (!validKey) {
//       throw new UnauthorizedException('Invalid or expired API key');
//     }

//     return {
//       type: 'api-key',
//       staffId: validKey.staffId,
//       service: validKey.service,
//       permissions: validKey.permissions,
//     };
//   }

//   private extractSecretKey(request: Request): string | null {
//     // Check Authorization header: "Bearer sk_xxx"
//     const authHeader = request.headers.authorization;
//     if (authHeader?.startsWith('Bearer ')) {
//       return authHeader.substring(7);
//     }

//     // Check X-API-Key header
//     const apiKeyHeader = request.headers['x-api-key'];
//     if (apiKeyHeader) {
//       return apiKeyHeader as string;
//     }

//     return null;
//   }
// }
