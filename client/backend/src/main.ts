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
  app.enableCors({
    origin: process.env.FRONTEND_URL || 'https://localhost',
    credentials: true,
  });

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
