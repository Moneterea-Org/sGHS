// import { NestFactory } from '@nestjs/core';
// import { ValidationPipe } from '@nestjs/common';
// import { AppModule } from './app.module';
// import cookieParser from 'cookie-parser';
// import { AllExceptionsFilter } from './common/filters/http-exception.filter';

// async function bootstrap() {
//   const app = await NestFactory.create(AppModule);

//   // Set global prefix
//   app.setGlobalPrefix('api');

//   // Enable CORS with credentials
//   const isDevelopment = process.env.NODE_ENV !== 'production';
//   const allowedOrigins = process.env.FRONTEND_URL
//     ? [process.env.FRONTEND_URL]
//     : ['http://localhost:40004', 'http://127.0.0.1:40004'];

//   app.enableCors({
//     origin: (
//       origin: string | undefined,
//       callback: (err: Error | null, allow?: boolean) => void,
//     ) => {
//       // Allow requests with no origin (like mobile apps or curl requests)
//       if (!origin) {
//         callback(null, true);
//         return;
//       }

//       // In development, allow localhost origins
//       if (isDevelopment) {
//         const isLocalhost =
//           origin.startsWith('http://localhost:') ||
//           origin.startsWith('http://127.0.0.1:') ||
//           origin.startsWith('http://0.0.0.0:');
//         if (isLocalhost || allowedOrigins.includes(origin)) {
//           callback(null, true);
//           return;
//         }
//       }

//       // In production, check against allowed origins
//       if (allowedOrigins.includes(origin)) {
//         callback(null, true);
//       } else {
//         callback(new Error('Not allowed by CORS'));
//       }
//     },
//     credentials: true,
//     methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
//     allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
//     exposedHeaders: ['Content-Type'],
//     maxAge: 86400, // 24 hours
//   });

//   // Enable cookie parser
//   app.use(cookieParser());

//   // Global exception filter
//   app.useGlobalFilters(new AllExceptionsFilter());

//   // Enable validation pipes
//   app.useGlobalPipes(
//     new ValidationPipe({
//       whitelist: true,
//       forbidNonWhitelisted: true,
//       transform: true,
//     }),
//   );

//   const port = 40003;
//   await app.listen(port, '0.0.0.0');

//   console.log(
//     `Application client platform is running on: http://localhost:${port}`,
//   );
// }
// bootstrap().catch((err) => {
//   console.error('Error during bootstrap:', err);
// });


import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Set global prefix
  app.setGlobalPrefix('api');

  // Enable CORS with credentials
  app.enableCors({
    origin: ['https://admin.sghs.so', 'https://app.sghs.so','https://admin-api.sghs.so','https://client-api.sghs.so', 'http://localhost:40004'],
    credentials: true,
  });

  // Enable cookie parser
  app.use(cookieParser());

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
