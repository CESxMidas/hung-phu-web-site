import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { ACCESS_TOKEN_COOKIE_NAME } from './common/cookies';
import { validateEnv } from './config/env';

async function bootstrap(): Promise<void> {
  const env = validateEnv();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Tin cậy 1 lớp reverse proxy (Nginx) để req.ip lấy đúng IP thật của client
  app.set('trust proxy', 1);

  const allowedOrigins = env.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    })
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Hung Phu Ecosystem API')
    .setDescription('REST API for Hung Phu Investment - Service - Tourism Co., Ltd')
    .setVersion('0.1.0')
    .addCookieAuth(ACCESS_TOKEN_COOKIE_NAME)
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  await app.listen(env.PORT);
}

bootstrap().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
