BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[BillScrap] DROP CONSTRAINT [BillScrap_createDate_df];
ALTER TABLE [dbo].[BillScrap] ADD CONSTRAINT [BillScrap_createDate_df] DEFAULT GETDATE() FOR [createDate];

-- CreateTable
CREATE TABLE [dbo].[Machine] (
    [id] INT NOT NULL IDENTITY(1,1),
    [mcNo] NVARCHAR(1000) NOT NULL,
    [mcType] NVARCHAR(1000) NOT NULL,
    [status] NVARCHAR(1000) NOT NULL CONSTRAINT [Machine_status_df] DEFAULT 'use',
    CONSTRAINT [Machine_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Machine_mcNo_key] UNIQUE NONCLUSTERED ([mcNo])
);

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
