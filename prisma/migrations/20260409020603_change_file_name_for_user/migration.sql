/*
  Warnings:

  - You are about to drop the column `sender_id` on the `chatbot_messages` table. All the data in the column will be lost.
  - Added the required column `user_id` to the `chatbot_messages` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `chatbot_messages` DROP FOREIGN KEY `chatbot_messages_sender_id_fkey`;

-- DropIndex
DROP INDEX `chatbot_messages_sender_id_fkey` ON `chatbot_messages`;

-- AlterTable
ALTER TABLE `chatbot_messages` DROP COLUMN `sender_id`,
    ADD COLUMN `user_id` VARCHAR(191) NOT NULL;

-- AddForeignKey
ALTER TABLE `chatbot_messages` ADD CONSTRAINT `chatbot_messages_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
