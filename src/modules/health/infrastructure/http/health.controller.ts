import { Controller, Get } from '@nestjs/common';
import { APP_TIMEZONE } from '../../../../shared/time/asuncion-clock.js';

export interface HealthResponse {
  status: 'ok';
  timezone: string;
  timestamp: string;
}

@Controller('health')
export class HealthController {
  @Get()
  check(): HealthResponse {
    return {
      status: 'ok',
      timezone: APP_TIMEZONE,
      timestamp: new Date().toISOString(),
    };
  }
}
