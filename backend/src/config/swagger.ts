import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('HealthAI Coaching API')
    .setDescription('Backend HealthAI — exposition des données métier (sport, nutrition, sommeil, ETL).')
    .setVersion('0.1.0')
    .addApiKey({ type: 'apiKey', name: 'X-User-Id', in: 'header' }, 'X-User-Id')
    .addApiKey({ type: 'apiKey', name: 'X-Role', in: 'header' }, 'X-Role')
    .build();
  const doc = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, doc);
}
