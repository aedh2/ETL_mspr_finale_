import { Module } from '@nestjs/common';
import { QualiteController } from './qualite.controller';
import { QualiteService } from './qualite.service';

@Module({
  controllers: [QualiteController],
  providers: [QualiteService],
})
export class QualiteModule {}
