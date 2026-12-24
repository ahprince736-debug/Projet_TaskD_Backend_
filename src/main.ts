import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  app.setGlobalPrefix('api/v1');

  app.enableCors({
    // Sur le serveur, la pipeline fournit CORS_ORIGIN (adresse publique du site).
    origin:
      process.env.CORS_ORIGIN ??
      process.env.FRONTEND_URL ??
      'http://localhost:3000',
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Configuration de Swagger
  const config = new DocumentBuilder()
    .setTitle('TaskD API')
    .setDescription('Documentation des endpoints du backend TaskD')
    .setVersion('1.0')
    .addBearerAuth() // Permet d'ajouter un token JWT dans l'interface Swagger
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(Number(process.env.PORT ?? 3001), '0.0.0.0');
}

await bootstrap();
