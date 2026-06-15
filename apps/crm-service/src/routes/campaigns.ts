import { Router } from 'express';
import { CampaignController } from '../controllers/campaign.controller';
import { CampaignService } from '../services/campaign.service';
import { CampaignRepository } from '../repositories/campaign.repository';
import { CampaignStatsRepository } from '../repositories/campaign-stats.repository';
import { SegmentRepository } from '../repositories/segment.repository';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../middlewares/error.middleware';

const router = Router();

// Initialize service and controller
const campaignService = new CampaignService(
  new CampaignRepository(prisma),
  new CampaignStatsRepository(prisma),
  new SegmentRepository(prisma)
);
const campaignController = new CampaignController(campaignService);

// POST / - Creates a new campaign for the account
router.post('/', asyncHandler(campaignController.create.bind(campaignController)));

// GET / - Lists campaigns for the account with optional status filter
router.get('/', asyncHandler(campaignController.list.bind(campaignController)));

// GET /:id - Retrieves a campaign by ID
router.get('/:id', asyncHandler(campaignController.getById.bind(campaignController)));

// POST /:id/launch - Launches a campaign
router.post('/:id/launch', asyncHandler(campaignController.launch.bind(campaignController)));

// POST /:id/pause - Pauses a running campaign
router.post('/:id/pause', asyncHandler(campaignController.pause.bind(campaignController)));

// POST /:id/resume - Resumes a paused campaign
router.post('/:id/resume', asyncHandler(campaignController.resume.bind(campaignController)));

// POST /:id/cancel - Cancels a campaign
router.post('/:id/cancel', asyncHandler(campaignController.cancel.bind(campaignController)));

export default router;