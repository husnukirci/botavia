CREATE TABLE `care_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`plant_id` text NOT NULL,
	`common_name` text,
	`botanical_name` text,
	`family` text,
	`light` text,
	`water_frequency_days` integer,
	`water_amount` text,
	`soil` text,
	`tips` text,
	`background` text,
	`source` text DEFAULT 'manual' NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`plant_id`) REFERENCES `plants`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `care_profiles_plant_id_unique` ON `care_profiles` (`plant_id`);--> statement-breakpoint
CREATE TABLE `photos` (
	`id` text PRIMARY KEY NOT NULL,
	`plant_id` text NOT NULL,
	`file_uri` text NOT NULL,
	`is_primary` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`plant_id`) REFERENCES `plants`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `plants` (
	`id` text PRIMARY KEY NOT NULL,
	`display_name` text NOT NULL,
	`species_ref` text,
	`room` text,
	`primary_photo_id` text,
	`identification_status` text DEFAULT 'manual' NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `schedules` (
	`id` text PRIMARY KEY NOT NULL,
	`plant_id` text NOT NULL,
	`next_due_at` integer,
	`interval_days` integer,
	`active` integer DEFAULT true NOT NULL,
	FOREIGN KEY (`plant_id`) REFERENCES `plants`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `schedules_plant_id_unique` ON `schedules` (`plant_id`);--> statement-breakpoint
CREATE TABLE `watering_events` (
	`id` text PRIMARY KEY NOT NULL,
	`plant_id` text NOT NULL,
	`watered_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`note` text,
	FOREIGN KEY (`plant_id`) REFERENCES `plants`(`id`) ON UPDATE no action ON DELETE cascade
);
