import { Router } from 'express';
import * as CustomerController from '../controllers/CustomerController.js';
import { validate } from '../middlewares/validate.js';
import { authMiddleware } from '../middlewares/auth.js';
import { authService } from '../../container.js';
import { auditWriteMiddleware } from '../middlewares/auditLog.js';
import { createCustomerSchema, updateCustomerSchema, listCustomersSchema, } from '../validators/customer.validator.js';
export const customerRoutes = Router();
customerRoutes.use(authMiddleware(authService));
customerRoutes.get('/', validate(listCustomersSchema, 'query'), CustomerController.listCustomers);
customerRoutes.post('/', validate(createCustomerSchema), auditWriteMiddleware('customers'), CustomerController.createCustomer);
customerRoutes.get('/:id', CustomerController.getCustomer);
customerRoutes.patch('/:id', validate(updateCustomerSchema), auditWriteMiddleware('customers'), CustomerController.updateCustomer);
customerRoutes.delete('/:id', auditWriteMiddleware('customers'), CustomerController.deleteCustomer);
//# sourceMappingURL=customer.routes.js.map