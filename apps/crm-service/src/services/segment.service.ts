import { SegmentRepository } from '../repositories/segment.repository';
import { SegmentEngine } from '../lib/segment-engine';
import { GeminiService } from '../lib/gemini.service';
import { prisma } from '../lib/prisma';

/**
 * Segment Service Interface
 */
export interface ISegmentService {
  createSegment(accountId: string, data: any): Promise<any>;
  generateAISegment(accountId: string, naturalLanguage: string): Promise<any>;
  executeSegmentQuery(segmentId: string): Promise<any[]>;
  getSegmentById(id: string): Promise<any | null>;
  getSegments(accountId: string): Promise<any[]>;
  updateSegment(id: string, data: any): Promise<any>;
  deleteSegment(id: string): Promise<void>;
  getEstimatedCount(segmentId: string): Promise<number>;
}

export class SegmentService implements ISegmentService {
  private readonly gemini = new GeminiService();

  constructor(private readonly segmentRepo: SegmentRepository) {}

  async createSegment(
    accountId: string,
    data: any
  ): Promise<any> {
    const segment = await this.segmentRepo.create({
      accountId,
      name: data.name,
      description: data.description,
      rulesJson: data.rulesJson || {},
      estimatedCount: 0,
    });
    
    // Compute initial count
    const count = await this.getEstimatedCount(segment.id);
    return this.segmentRepo.update(segment.id, { estimatedCount: count });
  }

  async generateAISegment(
    accountId: string,
    naturalLanguage: string
  ): Promise<any> {
    // 1. Translate natural language → validated AISegmentRules via Gemini
    const rules = await this.gemini.translateToSegmentRules(naturalLanguage);

    // 2. Persist the segment with the generated rules
    const segment = await this.segmentRepo.create({
      accountId,
      name: `AI Segment — ${new Date().toISOString()}`,
      description: naturalLanguage,
      rulesJson: rules as any,
      estimatedCount: 0,
    });

    // 3. Evaluate and cache the estimated count
    const count = await this.getEstimatedCount(segment.id);

    return {
      segment: await this.segmentRepo.findById(segment.id),
      rules,
      estimatedCount: count,
    };
  }

  async executeSegmentQuery(segmentId: string): Promise<any[]> {
    const segment = await this.segmentRepo.findById(segmentId);
    if (!segment) throw new Error('Segment not found');

    const where = SegmentEngine.buildWhereClause(segment.accountId, segment.rulesJson);
    return prisma.customer.findMany({ where });
  }

  async getSegmentById(id: string): Promise<any | null> {
    return this.segmentRepo.findById(id);
  }

  async getSegments(accountId: string): Promise<any[]> {
    return this.segmentRepo.findMany({ accountId });
  }

  async updateSegment(
    id: string,
    data: any
  ): Promise<any> {
    await this.segmentRepo.incrementVersion(id);
    
    const segment = await this.segmentRepo.update(id, {
      name: data.name,
      description: data.description,
      rulesJson: data.rulesJson,
    });

    if (data.rulesJson) {
      const count = await this.getEstimatedCount(id);
      return this.segmentRepo.update(id, { estimatedCount: count });
    }
    
    return segment;
  }

  async deleteSegment(id: string): Promise<void> {
    await this.segmentRepo.delete(id);
  }

  async getEstimatedCount(segmentId: string): Promise<number> {
    const segment = await this.segmentRepo.findById(segmentId);
    if (!segment) throw new Error('Segment not found');

    const where = SegmentEngine.buildWhereClause(segment.accountId, segment.rulesJson);
    const count = await prisma.customer.count({ where });

    // Cache the count in the database
    await this.segmentRepo.update(segmentId, { estimatedCount: count });

    return count;
  }
}

