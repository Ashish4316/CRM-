import { Router } from 'express';
import { SegmentController } from '../controllers/segment.controller';
import { SegmentService } from '../services/segment.service';
import { SegmentRepository } from '../repositories/segment.repository';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../middlewares/error.middleware';

const router = Router();

// Initialize service and controller
const segmentService = new SegmentService(new SegmentRepository(prisma));
const segmentController = new SegmentController(segmentService);

// POST /ai-generate — translate natural language → segment rules + estimated count
// IMPORTANT: registered before /:id routes so Express does not treat "ai-generate" as an ID
router.post('/ai-generate', asyncHandler(segmentController.aiGenerate.bind(segmentController)));

// POST / - Creates a new segment for the account
router.post('/', asyncHandler(segmentController.create.bind(segmentController)));

// GET / - Lists all segments for the account
router.get('/', asyncHandler(segmentController.list.bind(segmentController)));

// GET /:id - Retrieves a segment by ID
router.get('/:id', asyncHandler(segmentController.getById.bind(segmentController)));

// PATCH /:id - Updates a segment by ID
router.patch('/:id', asyncHandler(segmentController.update.bind(segmentController)));

// DELETE /:id - Deletes a segment by ID
router.delete('/:id', asyncHandler(segmentController.delete.bind(segmentController)));

// POST /:id/generate - Generates an AI-powered segment from natural language description (deprecated)
router.post('/:id/generate', asyncHandler(segmentController.generate.bind(segmentController)));

// GET /:id/count - Gets the estimated count of customers matching a segment
router.get('/:id/count', asyncHandler(segmentController.count.bind(segmentController)));

export default router;