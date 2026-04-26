import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { FakeAuthMiddleware } from './common/auth/fake-auth.middleware';
import { PrismaModule } from './common/prisma/prisma.module';
import { validateEnv } from './config/env.schema';
import { AlimentsModule } from './modules/aliments/aliments.module';
import { BiometrieModule } from './modules/biometrie/biometrie.module';
import { ExercicesModule } from './modules/exercices/exercices.module';
import { ObjectifsModule } from './modules/objectifs/objectifs.module';
import { PhotosModule } from './modules/photos/photos.module';
import { DashboardsModule } from './modules/dashboards/dashboards.module';
import { EtlModule } from './modules/etl/etl.module';
import { ExportsModule } from './modules/exports/exports.module';
import { NutritionModule } from './modules/nutrition/nutrition.module';
import { OrganisationsModule } from './modules/organisations/organisations.module';
import { ProfilModule } from './modules/profil/profil.module';
import { QualiteModule } from './modules/qualite/qualite.module';
import { SeancesModule } from './modules/seances/seances.module';
import { SommeilModule } from './modules/sommeil/sommeil.module';
import { SourcesModule } from './modules/sources/sources.module';
import { UsersModule } from './modules/users/users.module';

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
    ProfilModule,
    ObjectifsModule,
    BiometrieModule,
    SommeilModule,
    PhotosModule,
    SeancesModule,
    NutritionModule,
    UsersModule,
    EtlModule,
    QualiteModule,
    OrganisationsModule,
    SourcesModule,
    DashboardsModule,
    ExportsModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(FakeAuthMiddleware).forRoutes('*');
  }
}
