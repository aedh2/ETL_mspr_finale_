import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { FakeAuthMiddleware } from './common/auth/fake-auth.middleware';
import { PrismaModule } from './common/prisma/prisma.module';
import { validateEnv } from './config/env.schema';
import { AlimentsModule } from './modules/aliments/aliments.module';
import { ExercicesModule } from './modules/exercices/exercices.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (raw) => validateEnv(raw),
    }),
    LoggerModule.forRoot({
      pinoHttp: {
        transport: process.env.NODE_ENV === 'production'
          ? undefined
          : { target: 'pino-pretty', options: { singleLine: true } },
        autoLogging: true,
        customProps: (req) => ({ requestId: req.headers['x-request-id'] ?? '-' }),
      },
    }),
    PrismaModule,
    ExercicesModule,
    AlimentsModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(FakeAuthMiddleware).forRoutes('*');
  }
}
