import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOkResponse, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import { DatabaseService } from '../database/database.service';

interface HealthStatus {
  status: 'ok';
  database: 'up';
  timestamp: string;
}

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly database: DatabaseService) {}

  @Get()
  @ApiOkResponse({ description: 'Service and PostgreSQL database are healthy' })
  @ApiServiceUnavailableResponse({ description: 'PostgreSQL connection failed' })
  async check(): Promise<HealthStatus> {
    try {
      await this.database.query('SELECT 1');
      return {
        status: 'ok',
        database: 'up',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Database connection failed';
      throw new ServiceUnavailableException({
        status: 'error',
        database: 'down',
        message,
      });
    }
  }
}
