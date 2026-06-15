import { Router } from 'express';
import { CustomerController } from '../controllers/customer.controller';
import { CustomerService } from '../services/customer.service';
import { CustomerRepository } from '../repositories/customer.repository';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../middlewares/error.middleware';
import { authenticate } from '../middlewares/auth.middleware';
import { validate, validateQuery, validateParams } from '../middlewares/validation.middleware';
import {
  createCustomerSchema,
  listCustomersSchema,
  customerIdParamsSchema,
} from '../validators/customer.validator';

const router = Router();

// Initialize service and controller
const customerService = new CustomerService(new CustomerRepository(prisma));
const customerController = new CustomerController(customerService);

// POST / - Creates a new customer for the account
router.post(
  '/',
  authenticate,
  validate(createCustomerSchema),
  asyncHandler(customerController.create.bind(customerController))
);

// GET / - Lists customers for the account with optional pagination and search
router.get(
  '/',
  authenticate,
  validateQuery(listCustomersSchema),
  asyncHandler(customerController.list.bind(customerController))
);

// GET /:id - Retrieves a customer by ID
router.get(
  '/:id',
  authenticate,
  validateParams(customerIdParamsSchema),
  asyncHandler(customerController.getById.bind(customerController))
);

// PATCH /:id - Updates a customer by ID
router.patch(
  '/:id',
  authenticate,
  validateParams(customerIdParamsSchema),
  asyncHandler(customerController.update.bind(customerController))
);

// DELETE /:id - Deletes a customer by ID
router.delete(
  '/:id',
  authenticate,
  validateParams(customerIdParamsSchema),
  asyncHandler(customerController.delete.bind(customerController))
);

// POST /bulk - Ingests multiple customers in bulk
router.post(
  '/bulk',
  authenticate,
  asyncHandler(customerController.ingest.bind(customerController))
);

// POST /import - Triggers CSV import
router.post(
  '/import',
  authenticate,
  asyncHandler(customerController.importCsv.bind(customerController))
);

export default router;