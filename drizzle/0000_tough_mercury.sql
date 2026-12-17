CREATE TABLE `draws` (
	`id` text PRIMARY KEY NOT NULL,
	`game` text NOT NULL,
	`day` text NOT NULL,
	`numbers` text NOT NULL,
	`source` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `forecasts` (
	`id` text PRIMARY KEY NOT NULL,
	`game` text NOT NULL,
	`day` text NOT NULL,
	`result` text NOT NULL,
	`created` text NOT NULL,
	`comment` text
);
