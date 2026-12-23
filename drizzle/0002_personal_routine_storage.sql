CREATE TABLE `personal_routine_days` (
	`id` varchar(64) NOT NULL,
	`routineId` varchar(100) NOT NULL,
	`position` int NOT NULL,
	`name` varchar(120) NOT NULL,
	`focus` varchar(255) NOT NULL,
	`warmup` text NOT NULL,
	`cooldown` text NOT NULL,
	CONSTRAINT `personal_routine_days_id` PRIMARY KEY(`id`),
	CONSTRAINT `personal_routine_days_routine_position_unique` UNIQUE(`routineId`,`position`)
);
--> statement-breakpoint
CREATE TABLE `personal_routine_exercises` (
	`id` varchar(64) NOT NULL,
	`dayId` varchar(64) NOT NULL,
	`position` int NOT NULL,
	`exerciseSlug` varchar(190) NOT NULL,
	`name` varchar(190) NOT NULL,
	`primaryMuscle` varchar(64) NOT NULL,
	`movementPattern` varchar(32) NOT NULL,
	`sets` int NOT NULL,
	`reps` varchar(64) NOT NULL,
	`restSeconds` int NOT NULL,
	CONSTRAINT `personal_routine_exercises_id` PRIMARY KEY(`id`),
	CONSTRAINT `personal_routine_exercises_day_position_unique` UNIQUE(`dayId`,`position`)
);
--> statement-breakpoint
CREATE TABLE `personal_routines` (
	`id` varchar(100) NOT NULL,
	`ownerId` varchar(190) NOT NULL,
	`split` varchar(80) NOT NULL,
	`generatedAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `personal_routines_id` PRIMARY KEY(`id`),
	CONSTRAINT `personal_routines_owner_id_unique` UNIQUE(`ownerId`,`id`)
);
--> statement-breakpoint
CREATE TABLE `personal_training_sessions` (
	`id` varchar(64) NOT NULL,
	`ownerId` varchar(190) NOT NULL,
	`routineId` varchar(100),
	`dayId` varchar(64) NOT NULL,
	`dayName` varchar(120) NOT NULL,
	`completedAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `personal_training_sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `personal_routine_days` ADD CONSTRAINT `personal_routine_days_routineId_personal_routines_id_fk` FOREIGN KEY (`routineId`) REFERENCES `personal_routines`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `personal_routine_exercises` ADD CONSTRAINT `personal_routine_exercises_dayId_personal_routine_days_id_fk` FOREIGN KEY (`dayId`) REFERENCES `personal_routine_days`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `personal_training_sessions` ADD CONSTRAINT `personal_training_sessions_owner_routine_fk` FOREIGN KEY (`ownerId`,`routineId`) REFERENCES `personal_routines`(`ownerId`,`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `personal_routines_owner_generated_at_idx` ON `personal_routines` (`ownerId`,`generatedAt`);--> statement-breakpoint
CREATE INDEX `personal_training_sessions_owner_completed_at_idx` ON `personal_training_sessions` (`ownerId`,`completedAt`);--> statement-breakpoint
CREATE INDEX `personal_training_sessions_routine_id_idx` ON `personal_training_sessions` (`routineId`);