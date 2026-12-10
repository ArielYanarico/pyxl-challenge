import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import type { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { DemoAuthGuard } from '../auth/demo-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { VendorsService } from '../vendors/vendors.service';
import { AgentService } from './agent.service';

const intakeAiSchema = z.object({
  raw_text: z.string().trim().min(1),
  source_type: z.string().trim().min(1).default('paste'),
  vendor_id: z.string().trim().min(1).optional(),
  mode: z.enum(['fixture', 'ollama']).optional(),
  prompt_version: z.enum(['v1', 'v2']).optional(),
});

type IntakeAiDto = z.infer<typeof intakeAiSchema>;

@Controller('vendors')
@UseGuards(DemoAuthGuard, RolesGuard)
export class AgentController {
  constructor(
    private readonly agent: AgentService,
    private readonly vendors: VendorsService,
  ) {}

  @Post('intake-ai')
  async intakeAi(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(intakeAiSchema)) body: IntakeAiDto,
  ) {
    const outcome = await this.agent.extract({
      raw_text: body.raw_text,
      mode: body.mode,
      prompt_version: body.prompt_version,
    });

    const record = this.vendors.createDraft(
      user,
      {
        vendor_id: body.vendor_id,
        source_type: body.source_type,
        raw_text: body.raw_text,
        ...outcome.proposal,
      },
      {
        ai_source: outcome.ai_source,
        prompt_version: outcome.prompt_version,
        flags: outcome.proposal.flags,
      },
    );

    return {
      record,
      trace: {
        mode: outcome.mode,
        model: outcome.model,
        prompt_version: outcome.prompt_version,
        simulated: outcome.simulated,
        ai_status: outcome.ai_status,
        fallback_reason: outcome.fallback_reason,
        tool_calls: outcome.tool_calls,
      },
    };
  }
}
