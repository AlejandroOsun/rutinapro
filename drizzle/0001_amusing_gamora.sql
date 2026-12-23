CREATE TABLE `brand_settings` (
	`id` int NOT NULL,
	`gymName` varchar(160) NOT NULL,
	`logoUrl` varchar(600),
	`accentColor` varchar(16) NOT NULL,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `brand_settings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `exercises` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(190) NOT NULL,
	`name` varchar(190) NOT NULL,
	`primaryMuscle` varchar(64) NOT NULL,
	`secondaryMuscles` json NOT NULL,
	`movementPattern` varchar(32) NOT NULL,
	`equipment` json NOT NULL,
	`level` enum('principiante','intermedio','avanzado') NOT NULL DEFAULT 'principiante',
	`contraindications` json NOT NULL,
	`description` text NOT NULL,
	`videoUrl` varchar(600),
	`active` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `exercises_id` PRIMARY KEY(`id`),
	CONSTRAINT `exercises_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `staff_accounts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(320) NOT NULL,
	`name` varchar(160) NOT NULL,
	`role` enum('admin','trainer') NOT NULL DEFAULT 'trainer',
	`passwordHash` varchar(180) NOT NULL,
	`active` boolean NOT NULL DEFAULT true,
	`mustChangePassword` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `staff_accounts_id` PRIMARY KEY(`id`),
	CONSTRAINT `staff_accounts_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `staff_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tokenHash` varchar(64) NOT NULL,
	`staffId` int NOT NULL,
	`csrfToken` varchar(64) NOT NULL,
	`expiresAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `staff_sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `staff_sessions_tokenHash_unique` UNIQUE(`tokenHash`)
);
--> statement-breakpoint
CREATE TABLE `trainer_workspaces` (
	`id` int AUTO_INCREMENT NOT NULL,
	`staffId` int NOT NULL,
	`payload` json NOT NULL,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `trainer_workspaces_id` PRIMARY KEY(`id`),
	CONSTRAINT `trainer_workspaces_staffId_unique` UNIQUE(`staffId`)
);
