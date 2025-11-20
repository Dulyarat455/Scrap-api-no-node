BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[BillScrap] DROP CONSTRAINT [BillScrap_createDate_df];
ALTER TABLE [dbo].[BillScrap] ADD CONSTRAINT [BillScrap_createDate_df] DEFAULT GETDATE() FOR [createDate];

-- AlterTable
ALTER TABLE [dbo].[WosBox] DROP CONSTRAINT [WosBox_createDate_df],
[WosBox_updateDate_df];
ALTER TABLE [dbo].[WosBox] ADD CONSTRAINT [WosBox_createDate_df] DEFAULT GETDATE() FOR [createDate], CONSTRAINT [WosBox_updateDate_df] DEFAULT SWITCHOFFSET(GETDATE(), '+07:00') FOR [updateDate];

-- AlterTable
ALTER TABLE [dbo].[WosMovement] DROP CONSTRAINT [WosMovement_moveDate_df];
ALTER TABLE [dbo].[WosMovement] ADD CONSTRAINT [WosMovement_moveDate_df] DEFAULT GETDATE() FOR [moveDate];
ALTER TABLE [dbo].[WosMovement] ADD [quantity] INT;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
