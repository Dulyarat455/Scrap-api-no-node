BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[BillScrap] DROP CONSTRAINT [BillScrap_createDate_df];
ALTER TABLE [dbo].[BillScrap] ADD CONSTRAINT [BillScrap_createDate_df] DEFAULT GETDATE() FOR [createDate];

-- AlterTable
ALTER TABLE [dbo].[BillScrapDetail] ADD [defectName] NVARCHAR(1000);

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
