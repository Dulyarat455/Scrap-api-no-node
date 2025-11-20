BEGIN TRY

BEGIN TRAN;

-- DropForeignKey
ALTER TABLE [dbo].[Routing] DROP CONSTRAINT [Routing_itemNo_fkey];

-- AlterTable
ALTER TABLE [dbo].[BillScrap] DROP CONSTRAINT [BillScrap_createDate_df];
ALTER TABLE [dbo].[BillScrap] ADD CONSTRAINT [BillScrap_createDate_df] DEFAULT SWITCHOFFSET(GETDATE(), '+00:00') FOR [createDate];

-- AddForeignKey
ALTER TABLE [dbo].[Routing] ADD CONSTRAINT [Routing_itemNo_fkey] FOREIGN KEY ([itemNo]) REFERENCES [dbo].[Part]([itemNo]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[BillScrapDetail] ADD CONSTRAINT [BillScrapDetail_prcId_fkey] FOREIGN KEY ([prcId]) REFERENCES [dbo].[Routing]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
