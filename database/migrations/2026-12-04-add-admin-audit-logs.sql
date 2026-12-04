CREATE TABLE IF NOT EXISTS `admin_audit_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `actor_id` CHAR(36) NOT NULL,
  `actor_email` VARCHAR(255) NOT NULL,
  `actor_role` VARCHAR(32) NOT NULL,
  `action` VARCHAR(16) NOT NULL,
  `resource` VARCHAR(100) NOT NULL,
  `record_id` VARCHAR(128) DEFAULT NULL,
  `changed_fields` JSON NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `admin_audit_logs_created_at_idx` (`created_at`),
  KEY `admin_audit_logs_actor_created_idx` (`actor_id`, `created_at`),
  KEY `admin_audit_logs_resource_created_idx` (`resource`, `created_at`)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
