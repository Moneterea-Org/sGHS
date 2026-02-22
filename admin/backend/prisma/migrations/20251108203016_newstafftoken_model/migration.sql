/*
  Warnings:

  - Added the required column `createdBy` to the `new_staff_signup` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "new_staff_signup" ADD COLUMN     "createdBy" TEXT NOT NULL;
