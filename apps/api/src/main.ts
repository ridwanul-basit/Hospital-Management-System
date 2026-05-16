import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

import { AllExceptionsFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Use global filter for error logging
  app.useGlobalFilters(new AllExceptionsFilter());
  
  // Enable CORS for frontend integration
  app.enableCors({
    origin: true, // In production, specify your frontend URL
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  await app.listen(process.env.PORT ?? 3001);
  console.log(`Backend running on: http://localhost:3001`);
}
bootstrap();
