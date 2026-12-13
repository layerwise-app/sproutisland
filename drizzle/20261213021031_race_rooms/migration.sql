CREATE TABLE `race_rooms` (
	`code` text PRIMARY KEY,
	`version` integer NOT NULL,
	`payload` text NOT NULL,
	`inbox` text DEFAULT '{}' NOT NULL,
	`updated` integer NOT NULL
);
