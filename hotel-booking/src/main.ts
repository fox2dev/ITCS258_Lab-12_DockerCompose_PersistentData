/*
AI Declaration:
I used ChatGPT to help debug test errors.
I wrote all the other code, and I understand the entire implementation.

Reflection:
I can find the root cause faster with ChatGPT's help, but I still need to understand the code and the errors to fix them.
*/

import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { ConsoleLogger } from '@nestjs/common';
import rateLimit from 'express-rate-limit';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: new ConsoleLogger({
      prefix: 'nest-lab',
      }),
  });

  const config = new DocumentBuilder()
    .setTitle('Hotel Booking System API')
    .setDescription(
    [
      'API for managing rooms within the Hotel Booking System.',
      '',
      'Rate limiting:',
      '- 100 requests per minute per access token.',
      '- Exceeding the limit returns 429 Too Many Requests with a standard error body.',
    ].join('\n'),
  )
    .setVersion('1.0.0')
    .addTag('rooms')
    .addTag('bookings')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Use: Authorization: Bearer <access_token>',
        in: 'header',
      },
      'access-token', // Security name used in decorators
    )
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document);

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
    })
  );

  const limiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 100, // 100 requests per 1 minute per IP
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      statusCode: 429,
      message: 'Too many requests, please try again later.',
    },
  });

  app.use(limiter);

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();