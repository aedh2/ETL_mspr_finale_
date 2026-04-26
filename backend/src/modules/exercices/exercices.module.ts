import { Module } from '@nestjs/common';
import { ExercicesController } from './exercices.controller';
import { ExercicesService } from './exercices.service';

@Module({
  controllers: [ExercicesController],
  providers: [ExercicesService],
})
export class ExercicesModule {}
