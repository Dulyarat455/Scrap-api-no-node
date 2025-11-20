BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[ScrapTempDetail] (
    [id] INT NOT NULL IDENTITY(1,1),
    [defectNo] NVARCHAR(1000) NOT NULL,
    [scrapQty] INT NOT NULL,
    [unit] NVARCHAR(1000) NOT NULL,
    [scrapTempId] INT NOT NULL,
    CONSTRAINT [ScrapTempDetail_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- AddForeignKey
ALTER TABLE [dbo].[ScrapTempDetail] ADD CONSTRAINT [ScrapTempDetail_scrapTempId_fkey] FOREIGN KEY ([scrapTempId]) REFERENCES [dbo].[ScrapTemp]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
