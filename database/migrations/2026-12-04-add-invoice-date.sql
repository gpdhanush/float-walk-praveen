-- Run once on existing databases to persist the selected invoice date.
ALTER TABLE `invoices`
  ADD COLUMN `invoice_date` DATE DEFAULT NULL AFTER `customer_id`;
