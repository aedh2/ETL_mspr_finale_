import { Module } from '@nestjs/common';
import { BiometrieController } from './biometrie.controller';
import { BiometrieService } from './biometrie.service';

@Module({
  controllers: [BiometrieController],
  providers: [BiometrieService],
})
export class BiometrieModule {}
