import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import cookieParser from 'cookie-parser';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Set global prefix
  app.setGlobalPrefix('api');

  // Enable CORS with credentials
  // app.enableCors({
  //   origin: process.env.FRONTEND_URL || 'https://localhost',
  //   credentials: true,
  // });

  // TODO: For testing only - allow specific localhost origins with credentials
  // WARNING: This is insecure and should only be used for development/testing
  // Remove this and implement proper CORS configuration for production
  app.enableCors({
    origin: [
      'http://localhost:40004',
      'http://localhost:3000',
      'http://localhost:3001',
      process.env.FRONTEND_URL || 'http://localhost:40004',
    ],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'X-Requested-With'],
    exposedHeaders: ['Content-Type', 'Authorization'],
    credentials: true, // Required when frontend sends credentials
  });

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

  // Global exception filter
  app.useGlobalFilters(new AllExceptionsFilter());

  // Enable validation pipes
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = 40003;
  await app.listen(port, '0.0.0.0');

  console.log(
    `Application client platform is running on: http://localhost:${port}`,
  );
}
bootstrap().catch((err) => {
  console.error('Error during bootstrap:', err);
});
