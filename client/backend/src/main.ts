import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable CORS FIRST - before any other middleware
  // This ensures preflight OPTIONS requests are handled correctly
  app.enableCors({
    origin: [
      'https://app.sghs.so',
      'https://admin.sghs.so',
      'https://admin-api.sghs.so',
      'https://client-api.sghs.so',
      'http://localhost:40004',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Accept',
      'Cookie',
      'X-Requested-With',
    ],
    exposedHeaders: ['Content-Type', 'Authorization', 'Set-Cookie'],
    maxAge: 86400, // 24 hours - cache preflight for 24 hours
    preflightContinue: false, // Ensure preflight requests are handled by CORS middleware
    optionsSuccessStatus: 200, // Some legacy browsers (IE11) choke on 204
  });

  // Set global prefix
  app.setGlobalPrefix('api');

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

  const port = 40004;
  await app.listen(port, '0.0.0.0');

  console.log(`Application is running on: http://localhost:${port}`);
}
bootstrap().catch((err) => {
  console.error('Error during bootstrap:', err);
});
