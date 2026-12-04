import { Module } from '@nestjs/common';
import { ModelPreferencesController } from './model-preferences.controller';
import { ModelPreferencesService } from './model-preferences.service';

@Module({
  controllers: [ModelPreferencesController],
  providers: [ModelPreferencesService],
  exports: [ModelPreferencesService],
})
export class ModelPreferencesModule {}
