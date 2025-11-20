BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[BillScrap] DROP CONSTRAINT [BillScrap_createDate_df];
ALTER TABLE [dbo].[BillScrap] ADD CONSTRAINT [BillScrap_createDate_df] DEFAULT GETDATE() FOR [createDate];

-- CreateTable
CREATE TABLE [dbo].[WosTemp] (
    [id] INT NOT NULL IDENTITY(1,1),
    [wosNo] NVARCHAR(1000) NOT NULL,
    [itemNo] NVARCHAR(1000) NOT NULL,
    [itemName] NVARCHAR(1000) NOT NULL,
    [dieNo] NVARCHAR(1000) NOT NULL,
    [lotNo] NVARCHAR(1000) NOT NULL,
    [quantity] INT NOT NULL,
    [prcName] NVARCHAR(1000) NOT NULL,
    [mcNo] NVARCHAR(1000) NOT NULL,
    [location] NVARCHAR(1000) NOT NULL,
    [userId] INT NOT NULL,
    CONSTRAINT [WosTemp_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [WosTemp_wosNo_key] UNIQUE NONCLUSTERED ([wosNo])
);

-- CreateTable
CREATE TABLE [dbo].[WosBox] (
    [id] INT NOT NULL IDENTITY(1,1),
    [wosNo] NVARCHAR(1000) NOT NULL,
    [itemNo] NVARCHAR(1000) NOT NULL,
    [dieNo] NVARCHAR(1000) NOT NULL,
    [lotNo] NVARCHAR(1000) NOT NULL,
    [quantity] INT NOT NULL,
    [status] NVARCHAR(1000) NOT NULL CONSTRAINT [WosBox_status_df] DEFAULT 'active',
    [currentLocation] NVARCHAR(1000) NOT NULL,
    [currentPrcName] NVARCHAR(1000) NOT NULL,
    [currentMcNo] NVARCHAR(1000),
    [createDate] DATETIME2 NOT NULL CONSTRAINT [WosBox_createDate_df] DEFAULT GETDATE(),
    [updateDate] DATETIME2 NOT NULL,
    [remarks] NVARCHAR(1000),
    CONSTRAINT [WosBox_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [WosBox_wosNo_key] UNIQUE NONCLUSTERED ([wosNo])
);

-- CreateTable
CREATE TABLE [dbo].[WosMovement] (
    [id] INT NOT NULL IDENTITY(1,1),
    [wosNo] NVARCHAR(1000) NOT NULL,
    [fromLocation] NVARCHAR(1000),
    [toLocation] NVARCHAR(1000) NOT NULL,
    [fromPrcName] NVARCHAR(1000),
    [toPrcName] NVARCHAR(1000) NOT NULL,
    [mcNo] NVARCHAR(1000),
    [userId] INT NOT NULL,
    [moveDate] DATETIME2 NOT NULL CONSTRAINT [WosMovement_moveDate_df] DEFAULT GETDATE(),
    [type] NVARCHAR(1000) NOT NULL,
    [remarks] NVARCHAR(1000),
    CONSTRAINT [WosMovement_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- AddForeignKey
ALTER TABLE [dbo].[WosBox] ADD CONSTRAINT [WosBox_itemNo_fkey] FOREIGN KEY ([itemNo]) REFERENCES [dbo].[Part]([itemNo]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[WosBox] ADD CONSTRAINT [WosBox_currentMcNo_fkey] FOREIGN KEY ([currentMcNo]) REFERENCES [dbo].[Machine]([mcNo]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[WosMovement] ADD CONSTRAINT [WosMovement_wosNo_fkey] FOREIGN KEY ([wosNo]) REFERENCES [dbo].[WosBox]([wosNo]) ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[WosMovement] ADD CONSTRAINT [WosMovement_mcNo_fkey] FOREIGN KEY ([mcNo]) REFERENCES [dbo].[Machine]([mcNo]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[WosMovement] ADD CONSTRAINT [WosMovement_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
