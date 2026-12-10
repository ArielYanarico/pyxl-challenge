import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { DemoAuthGuard } from '../auth/demo-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { type CreateVendorDto, createVendorSchema } from './vendors.schemas';
import { VendorsService } from './vendors.service';

@Controller('vendors')
@UseGuards(DemoAuthGuard, RolesGuard)
export class VendorsController {
  constructor(private readonly vendors: VendorsService) {}

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createVendorSchema)) body: CreateVendorDto,
  ) {
    return this.vendors.createDraft(user, body);
  }

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.vendors.listForUser(user);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.vendors.getByIdForUser(id, user);
  }
}
