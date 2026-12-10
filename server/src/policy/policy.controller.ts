import { Controller, Get } from '@nestjs/common';
import {
  AS_OF_DATE,
  LICENSE_REQUIRED_CATEGORIES,
  PRICING_BASES,
  SERVICE_CATEGORIES,
  TARGET_SERVICE_AREA,
} from './policy.constants';

@Controller('policy')
export class PolicyController {
  @Get()
  getPolicy() {
    return {
      as_of_date: AS_OF_DATE,
      target_service_area: TARGET_SERVICE_AREA,
      service_categories: SERVICE_CATEGORIES,
      license_required_categories: LICENSE_REQUIRED_CATEGORIES,
      pricing_bases: PRICING_BASES,
    };
  }
}
