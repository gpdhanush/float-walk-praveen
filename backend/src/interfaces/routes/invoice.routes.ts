import { Router } from 'express';
import * as InvoiceController from '../controllers/InvoiceController.js';
import { validate } from '../middlewares/validate.js';
import { authMiddleware } from '../middlewares/auth.js';
import { authService } from '../../container.js';
import { auditWriteMiddleware } from '../middlewares/auditLog.js';
import {
  createInvoiceSchema,
  updateInvoiceSchema,
  addItemSchema,
  addPaymentSchema,
  updateStatusSchema,
  listInvoicesSchema,
  sendEmailSchema,
  sendWhatsAppSchema,
} from '../validators/invoice.validator.js';

export const invoiceRoutes = Router();

invoiceRoutes.use(authMiddleware(authService));

invoiceRoutes.get('/', validate(listInvoicesSchema, 'query'), InvoiceController.listInvoices);
invoiceRoutes.post('/', validate(createInvoiceSchema), auditWriteMiddleware('invoices'), InvoiceController.createInvoice);
invoiceRoutes.put('/:id', validate(updateInvoiceSchema), auditWriteMiddleware('invoices'), InvoiceController.updateInvoice);
invoiceRoutes.get('/:id', InvoiceController.getInvoice);
invoiceRoutes.patch('/:id/status', validate(updateStatusSchema), auditWriteMiddleware('invoices'), InvoiceController.updateStatus);
invoiceRoutes.post('/:id/items', validate(addItemSchema), auditWriteMiddleware('invoices'), InvoiceController.addItem);
invoiceRoutes.delete('/:id/items/:itemId', auditWriteMiddleware('invoices'), InvoiceController.removeItem);
invoiceRoutes.post('/:id/payments', validate(addPaymentSchema), auditWriteMiddleware('invoices'), InvoiceController.addPayment);
invoiceRoutes.post('/:id/send-email', validate(sendEmailSchema), InvoiceController.sendEmail);
invoiceRoutes.post('/:id/send-whatsapp', validate(sendWhatsAppSchema), InvoiceController.sendWhatsApp);
invoiceRoutes.delete('/:id', auditWriteMiddleware('invoices'), InvoiceController.deleteInvoice);
