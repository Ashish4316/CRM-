import { Router } from 'express';
import { AnalyticsController } from '../controllers/analytics.controller';
import { AnalyticsService } from '../services/analytics.service';
import { asyncHandler } from '../middlewares/error.middleware';

const router = Router();

// Initialize service and controller
const analyticsService = new AnalyticsService();
const analyticsController = new AnalyticsController(analyticsService);

// GET /campaigns/:id - Retrieves metrics for a specific campaign
router.get('/campaigns/:id', asyncHandler(analyticsController.campaignMetrics.bind(analyticsController)));

// POST /campaigns/compare - Compares metrics across multiple campaigns
router.post('/campaigns/compare', asyncHandler(analyticsController.comparison.bind(analyticsController)));

// GET /dashboard - Retrieves dashboard KPIs for the account
router.get('/dashboard', asyncHandler(analyticsController.dashboard.bind(analyticsController)));

// GET /health - Retrieves system health metrics
router.get('/health', asyncHandler(analyticsController.health.bind(analyticsController)));

export default router;