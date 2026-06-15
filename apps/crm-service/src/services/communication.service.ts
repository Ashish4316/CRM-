import { CommunicationRepository } from '../repositories/communication.repository';
import { CommunicationEventRepository } from '../repositories/communication-event.repository';

/**
 * Communication Service Interface
 *
 * Encapsulates communication domain operations: AI copy generation,
 * template rendering, test sends, dispatch tracking, and status updates.
 */
export interface ICommunicationService {
  generateCopy(campaignId: string, variant: string): Promise<Record<string, unknown>>;
  sendTest(customerId: string, data: Record<string, unknown>): Promise<Record<string, unknown>>;
  getCommunications(campaignId: string): Promise<Record<string, unknown>[]>;
  getCommunicationById(id: string): Promise<Record<string, unknown> | null>;
  updateStatusFromWebhook(id: string, eventType: string, metadata: Record<string, unknown>): Promise<void>;
  getEventTimeline(communicationId: string): Promise<Record<string, unknown>[]>;
}

export class CommunicationService implements ICommunicationService {
  constructor(
    private readonly communicationRepo: CommunicationRepository,
    private readonly eventRepo: CommunicationEventRepository
  ) {}

  async generateCopy(
    _campaignId: string,
    _variant: string
  ): Promise<Record<string, unknown>> {
    // TODO: Call Gemini API with campaign context + brand voice,
    //       render via Handlebars, store 3 variants
    throw new Error('Not implemented');
  }

  async sendTest(
    _customerId: string,
    _data: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    // TODO: Render template for single customer, call Channel Service directly,
    //       bypass campaign queue for immediate feedback
    throw new Error('Not implemented');
  }

  async getCommunications(campaignId: string): Promise<Record<string, unknown>[]> {
    // TODO: Fetch messages for campaign with status counts
    await this.communicationRepo.countByStatus(campaignId);
    throw new Error('Not implemented');
  }

  async getCommunicationById(id: string): Promise<Record<string, unknown> | null> {
    // TODO: Fetch message with events and customer snapshot
    void id;
    throw new Error('Not implemented');
  }

  async updateStatusFromWebhook(
    id: string,
    _eventType: string,
    _metadata: Record<string, unknown>
  ): Promise<void> {
    // TODO: Update Communication.status, append CommunicationEvent,
    //       enqueue analytics worker to update CampaignStats
    void id;
    throw new Error('Not implemented');
  }

  async getEventTimeline(communicationId: string): Promise<Record<string, unknown>[]> {
    // TODO: Fetch ordered events for a single message
    await this.eventRepo.findByCommunicationId(communicationId);
    throw new Error('Not implemented');
  }
}
