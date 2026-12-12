import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { type Contractor, type ContractorInput, contractorSchema } from '@bdg/contracts';
import { ApiException } from '../common/api-exception.js';
import { uuid, ZodPipe } from '../common/zod.pipe.js';
import { PrismaService } from '../prisma/prisma.service.js';

const select = { id: true, name: true, trade: true, phone: true, email: true, note: true, active: true };

/**
 * Contractors are shared by the whole installation (ADR-0002). They are deactivated rather than
 * deleted, so finished work keeps showing who did it.
 */
@Controller('contractors')
export class ContractorsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(): Promise<Contractor[]> {
    return this.prisma.contractor.findMany({ select, orderBy: [{ active: 'desc' }, { name: 'asc' }] });
  }

  @Post()
  create(@Body(new ZodPipe(contractorSchema)) data: ContractorInput): Promise<Contractor> {
    return this.prisma.contractor.create({ data, select });
  }

  @Put(':id')
  async update(
    @Param('id', uuid) id: string,
    @Body(new ZodPipe(contractorSchema)) data: ContractorInput,
  ): Promise<Contractor> {
    const [contractor] = await this.prisma.contractor.updateManyAndReturn({ where: { id }, data, select });
    if (!contractor) throw new ApiException('NOT_FOUND');
    return contractor;
  }
}
