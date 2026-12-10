import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { DemoAuthGuard } from '../auth/demo-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  type CreateVendorDto,
  createVendorSchema,
  type ReviewVendorDto,
  reviewVendorSchema,
  type VerifyCredentialDto,
  verifyCredentialSchema,
} from './vendors.schemas';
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

  @Get('approved')
  @Roles('staff')
  listApproved() {
    return this.vendors.listApproved();
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.vendors.getByIdForUser(id, user);
  }

  @Patch(':id/review')
  @Roles('staff')
  review(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(reviewVendorSchema)) body: ReviewVendorDto,
  ) {
    return this.vendors.reviewRecord(id, user, body);
  }

  @Patch(':id/credentials/:credId/verify')
  @Roles('staff')
  verifyCredential(
    @Param('id') id: string,
    @Param('credId') credId: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(verifyCredentialSchema))
    body: VerifyCredentialDto,
  ) {
    return this.vendors.verifyCredential(id, credId, user, body);
  }

  @Post(':id/approve')
  @Roles('staff')
  approve(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.vendors.approveRecord(id, user);
  }
}
