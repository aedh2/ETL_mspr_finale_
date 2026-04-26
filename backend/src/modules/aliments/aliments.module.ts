import { Module } from '@nestjs/common';
import { AlimentsController } from './aliments.controller';
import { AlimentsService } from './aliments.service';

@Module({
  controllers: [AlimentsController],
  providers: [AlimentsService],
})
export class AlimentsModule {}
