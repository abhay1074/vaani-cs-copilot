CREATE TABLE `accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`use_case` text NOT NULL,
	`call_direction` text NOT NULL,
	`languages` text NOT NULL,
	`go_live_date` text NOT NULL,
	`repeat_callers` integer NOT NULL,
	`owner` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `check_ins` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`account_id` text NOT NULL,
	`date` text NOT NULL,
	`channel` text NOT NULL,
	`summary` text NOT NULL,
	`next_step` text NOT NULL,
	`owner` text NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `check_ins_account_idx` ON `check_ins` (`account_id`,`date`);--> statement-breakpoint
CREATE TABLE `feedback` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`account_id` text NOT NULL,
	`quote` text NOT NULL,
	`said_by` text NOT NULL,
	`theme` text NOT NULL,
	`severity` text NOT NULL,
	`status` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `growth_ideas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`account_id` text NOT NULL,
	`idea` text NOT NULL,
	`reason` text NOT NULL,
	`size` text NOT NULL,
	`stage` text NOT NULL,
	`next_step` text DEFAULT '' NOT NULL,
	`next_step_date` text,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `issues` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`account_id` text NOT NULL,
	`severity` text NOT NULL,
	`description` text NOT NULL,
	`started_at` text NOT NULL,
	`example_call_ids` text NOT NULL,
	`already_checked` text NOT NULL,
	`status` text NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `rule_settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `weekly_metrics` (
	`account_id` text NOT NULL,
	`week_start` text NOT NULL,
	`calls` integer NOT NULL,
	`answered_pct` integer NOT NULL,
	`handoff_pct` integer NOT NULL,
	`avg_call_seconds` integer NOT NULL,
	PRIMARY KEY(`account_id`, `week_start`),
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
