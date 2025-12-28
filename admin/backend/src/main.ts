import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Set global prefix
  app.setGlobalPrefix('api');

  // Enable CORS with credentials
  // Allow localhost in development, production URLs in production
  const isDevelopment = process.env.NODE_ENV !== 'production';
  const productionOrigins = [
    'https://admin-backend.sghs.so',
    'https://admin-frontend.sghs.so',
    'https://client-backend.sghs.so',
    'https://client-frontend.sghs.so',
    'https://angelic-flow-production.up.railway.app',
    'https://enchanting-vitality-production.up.railway.app',
    'https://creative-success-production.up.railway.app',
  ];
  
  const developmentOrigins = [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:40001',
    'http://localhost:40004',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:3001',
    process.env.FRONTEND_URL,
  ].filter(Boolean);
  
  app.enableCors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or server-to-server)
      if (!origin) {
        callback(null, true);
        return;
      }
      
      // In development, allow localhost origins
      if (isDevelopment) {
        const isLocalhost = origin.startsWith('http://localhost:') || 
                           origin.startsWith('http://127.0.0.1:');
        if (isLocalhost || developmentOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
      }
      
      // In production, check against allowed origins
      if (productionOrigins.includes(origin)) {
        callback(null, true);
      } else {
        console.warn(`CORS: Origin not allowed: ${origin}`);
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'X-Requested-With'],
    exposedHeaders: ['Content-Type', 'Authorization', 'Set-Cookie'], // Expose Set-Cookie for debugging
    preflightContinue: false,
    optionsSuccessStatus: 204,
  });

  // Explicit OPTIONS handler as fallback (after CORS is configured)
  app.use((req, res, next) => {
    if (req.method === 'OPTIONS') {
      const origin = req.headers.origin;
      const allAllowedOrigins = [...productionOrigins, ...developmentOrigins];
      
      // Check if origin is allowed
      if (!origin || allAllowedOrigins.includes(origin) || 
          (isDevelopment && origin && (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')))) {
        res.header('Access-Control-Allow-Origin', origin || '*');
        res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
        res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept, Origin, X-Requested-With');
        res.header('Access-Control-Allow-Credentials', 'true');
        res.header('Access-Control-Max-Age', '86400'); // 24 hours
        return res.sendStatus(204);
      }
    }
    next();
  });

  // CORS configuration with special handling for health check endpoint
  // app.enableCors({
  //   origin: (
  //     origin: string | undefined,
  //     callback: (err: Error | null, allow?: boolean) => void,
  //   ) => {
  //     // Allow requests with no origin (like mobile apps, curl, or server-to-server)
  //     if (!origin) {
  //       callback(null, true);
  //       return;
  //     }

  //     // Allow health check endpoint from any origin (for monitoring tools)
  //     const request = origin;
  //     // Note: We can't check the path here, but health endpoint is public anyway

  //     // Allow specific localhost origins for development
  //     const allowedOrigins = [
  //       'http://localhost:40001',
  //       'http://localhost:40004',
  //       'http://localhost:3000',
  //       'http://localhost:3001',
  //       process.env.FRONTEND_URL,
  //     ].filter(Boolean);

  //     const isLocalhost =
  //       origin.startsWith('http://localhost:') ||
  //       origin.startsWith('http://127.0.0.1:');

  //     // In development, allow localhost origins
  //     if (process.env.NODE_ENV !== 'production' && isLocalhost) {
  //       callback(null, true);
  //       return;
  //     }

  //     // In production, check against allowed origins
  //     if (allowedOrigins.includes(origin)) {
  //       callback(null, true);
  //     } else {
  //       callback(new Error('Not allowed by CORS'));
  //     }
  //   },
  //   methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  //   allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'X-Requested-With'],
  //   exposedHeaders: ['Content-Type', 'Authorization'],
  //   credentials: true, // Required when frontend sends credentials
  // });

  // Alternative: Wildcard origin (NO credentials support)
  // app.enableCors({
  //   origin: '*',
  //   methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  //   allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'X-Requested-With'],
  //   exposedHeaders: ['Content-Type', 'Authorization'],
  //   credentials: false, // Cannot use credentials with wildcard origin
  // });

  // Enable cookie parser
  app.use(cookieParser());

  // Allow health check endpoint to be accessible from any origin (for monitoring)
  app.use((req, res, next) => {
    if (req.path === '/api/health' || req.path === '/health') {
      res.header('Access-Control-Allow-Origin', '*');
      res.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
      res.header('Access-Control-Allow-Headers', 'Content-Type');
      
      // Handle preflight OPTIONS request
      if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
      }
    }
    next();
  });

  // Enable validation pipes
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = 40000;
  await app.listen(port, '0.0.0.0');

  console.log(`Application is running on: http://localhost:${port}`);
}
bootstrap().catch((err) => {
  console.error('Error during bootstrap:', err);
});
