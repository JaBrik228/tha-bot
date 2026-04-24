import { Controller, Get, VERSION_NEUTRAL, Version } from '@nestjs/common';

import { HealthService, HealthStatus } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @Version(VERSION_NEUTRAL)
  async getHealth(): Promise<HealthStatus> {
    return this.healthService.check();
  }
}
