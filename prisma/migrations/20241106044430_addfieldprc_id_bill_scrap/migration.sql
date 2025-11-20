/*
  Warnings:

  - Added the required column `prcId` to the `BillScrapDetail` table without a default value. This is not possible if the table is not empty.

*/
BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[BillScrap] DROP CONSTRAINT [BillScrap_createDate_df];
ALTER TABLE [dbo].[BillScrap] ADD CONSTRAINT [BillScrap_createDate_df] DEFAULT SWITCHOFFSET(GETDATE(), '+00:00') FOR [createDate];

-- AlterTable
ALTER TABLE [dbo].[BillScrapDetail] ALTER COLUMN [prcCode] NVARCHAR(1000) NULL;
ALTER TABLE [dbo].[BillScrapDetail] ADD [prcId] INT NOT NULL;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
