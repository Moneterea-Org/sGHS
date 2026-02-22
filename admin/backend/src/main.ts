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
    origin: [
      'https://admin.sghs.so',
      'https://app.sghs.so',
      'https://client-api.sghs.so',
      'https://admin-api.sghs.so',
      'http://localhost:40001',
      'http://localhost:3000',
      'http://localhost:3001',
      /^http:\/\/localhost:\d+$/, // Allow any localhost port for development
    ],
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
