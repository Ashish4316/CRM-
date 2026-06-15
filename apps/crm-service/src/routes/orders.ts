import { Router } from 'express';
import { OrderController } from '../controllers/order.controller';
import { OrderService } from '../services/order.service';
import { OrderRepository } from '../repositories/order.repository';
import { CustomerRepository } from '../repositories/customer.repository';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../middlewares/error.middleware';
import { authenticate } from '../middlewares/auth.middleware';
import { validate, validateQuery, validateParams } from '../middlewares/validation.middleware';
import {
  createOrderSchema,
  listOrdersSchema,
  orderIdParamsSchema,
  revenueQuerySchema,
} from '../validators/order.validator';

const router = Router();

// Initialize service and controller
const orderService = new OrderService(
  new OrderRepository(prisma),
  new CustomerRepository(prisma)
);
const orderController = new OrderController(orderService);

// POST / - Creates a new order for the account
router.post(
  '/',
  authenticate,
  validate(createOrderSchema),
  asyncHandler(orderController.create.bind(orderController))
);

// GET / - Lists orders for the account with optional filtering and pagination
router.get(
  '/',
  authenticate,
  validateQuery(listOrdersSchema),
  asyncHandler(orderController.list.bind(orderController))
);

// GET /revenue - Returns revenue aggregation for the account
router.get(
  '/revenue',
  authenticate,
  validateQuery(revenueQuerySchema),
  asyncHandler(orderController.revenue.bind(orderController))
);

// GET /:id - Retrieves an order by ID
router.get(
  '/:id',
  authenticate,
  validateParams(orderIdParamsSchema),
  asyncHandler(orderController.getById.bind(orderController))
);

// POST /bulk - Ingests multiple orders in bulk
router.post(
  '/bulk',
  authenticate,
  asyncHandler(orderController.ingestBulk.bind(orderController))
);

// POST /:id/refund - Handles a refund for an order
router.post(
  '/:id/refund',
  authenticate,
  validateParams(orderIdParamsSchema),
  asyncHandler(orderController.handleRefund.bind(orderController))
);

export default router;