CREATE TABLE `cards` (
	`word_id` integer NOT NULL,
	`kind` text NOT NULL,
	`state` text NOT NULL,
	`due_at` text NOT NULL,
	`stability` real NOT NULL,
	`difficulty` real NOT NULL,
	`learning_step` integer NOT NULL,
	`reps` integer NOT NULL,
	`lapses` integer NOT NULL,
	`introduced_on` text NOT NULL,
	`last_reviewed_on` text NOT NULL,
	PRIMARY KEY(`word_id`, `kind`),
	FOREIGN KEY (`word_id`) REFERENCES `words`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `habit_days` (
	`user_id` integer NOT NULL,
	`date` text NOT NULL,
	`kind` text NOT NULL,
	`source` text NOT NULL,
	PRIMARY KEY(`user_id`, `date`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `reviews` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`word_id` integer NOT NULL,
	`kind` text NOT NULL,
	`rating` text NOT NULL,
	`reviewed_at` text NOT NULL,
	`previous_schedule` text,
	FOREIGN KEY (`word_id`) REFERENCES `words`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `reviews_word_id_idx` ON `reviews` (`word_id`);--> statement-breakpoint
CREATE TABLE `settings` (
	`user_id` integer PRIMARY KEY NOT NULL,
	`new_cards_per_day` integer DEFAULT 10 NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `words` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`term` text NOT NULL,
	`translation` text NOT NULL,
	`sentence` text NOT NULL,
	`sentence_translation` text NOT NULL,
	`note` text NOT NULL,
	`lesson_date` text,
	`lesson_topic` text NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `words_user_id_idx` ON `words` (`user_id`);