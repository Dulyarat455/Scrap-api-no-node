/*
  Warnings:

  - A unique constraint covering the columns `[prcName]` on the table `MachineRouting` will be added. If there are existing duplicate values, this will fail.

*/
BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[BillScrap] DROP CONSTRAINT [BillScrap_createDate_df];
ALTER TABLE [dbo].[BillScrap] ADD CONSTRAINT [BillScrap_createDate_df] DEFAULT GETDATE() FOR [createDate];

-- CreateIndex
ALTER TABLE [dbo].[MachineRouting] ADD CONSTRAINT [MachineRouting_prcName_key] UNIQUE NONCLUSTERED ([prcName]);

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
