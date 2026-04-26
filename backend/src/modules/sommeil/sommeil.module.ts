import { Module } from '@nestjs/common';
import { SommeilController } from './sommeil.controller';
import { SommeilService } from './sommeil.service';

@Module({
  controllers: [SommeilController],
  providers: [SommeilService],
})
export class SommeilModule {}
