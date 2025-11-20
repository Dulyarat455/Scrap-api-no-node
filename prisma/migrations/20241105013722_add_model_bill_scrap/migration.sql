BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[BillScrap] (
    [id] INT NOT NULL IDENTITY(1,1),
    [createDate] DATETIME2 NOT NULL CONSTRAINT [BillScrap_createDate_df] DEFAULT CURRENT_TIMESTAMP,
    [docNo] NVARCHAR(1000) NOT NULL,
    [userId] INT NOT NULL,
    [status] NVARCHAR(1000) NOT NULL CONSTRAINT [BillScrap_status_df] DEFAULT 'use',
    CONSTRAINT [BillScrap_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[BillScrapDetail] (
    [id] INT NOT NULL IDENTITY(1,1),
    [billScrapId] INT NOT NULL,
    [itemNo] NVARCHAR(1000) NOT NULL,
    [wosNo] NVARCHAR(1000) NOT NULL,
    [dieNo] NVARCHAR(1000) NOT NULL,
    [lotNo] NVARCHAR(1000) NOT NULL,
    [prcCode] NVARCHAR(1000) NOT NULL,
    [defectNo] NVARCHAR(1000) NOT NULL,
    [scrapQty] INT NOT NULL,
    [status] NVARCHAR(1000) NOT NULL CONSTRAINT [BillScrapDetail_status_df] DEFAULT 'use',
    CONSTRAINT [BillScrapDetail_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- AddForeignKey
ALTER TABLE [dbo].[BillScrap] ADD CONSTRAINT [BillScrap_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[BillScrapDetail] ADD CONSTRAINT [BillScrapDetail_billScrapId_fkey] FOREIGN KEY ([billScrapId]) REFERENCES [dbo].[BillScrap]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[BillScrapDetail] ADD CONSTRAINT [BillScrapDetail_itemNo_fkey] FOREIGN KEY ([itemNo]) REFERENCES [dbo].[Part]([itemNo]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[BillScrapDetail] ADD CONSTRAINT [BillScrapDetail_defectNo_fkey] FOREIGN KEY ([defectNo]) REFERENCES [dbo].[Defect]([defectNo]) ON DELETE NO ACTION ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
