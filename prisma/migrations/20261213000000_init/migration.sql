-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `username` VARCHAR(191) NOT NULL,
    `displayName` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `passwordHash` VARCHAR(191) NULL,
    `isGuest` BOOLEAN NOT NULL DEFAULT false,
    `role` ENUM('USER', 'ADMIN') NOT NULL DEFAULT 'USER',
    `avatarUrl` VARCHAR(191) NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_username_key`(`username`),
    UNIQUE INDEX `User_email_key`(`email`),
    INDEX `User_isGuest_idx`(`isGuest`),
    INDEX `User_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Session` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `tokenHash` VARCHAR(191) NOT NULL,
    `csrfToken` VARCHAR(191) NOT NULL,
    `ipAddress` VARCHAR(191) NULL,
    `userAgent` VARCHAR(191) NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `revokedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Session_tokenHash_key`(`tokenHash`),
    INDEX `Session_userId_idx`(`userId`),
    INDEX `Session_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `UserPreference` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `language` ENUM('VI', 'EN') NOT NULL DEFAULT 'VI',
    `theme` ENUM('DARK', 'LIGHT') NOT NULL DEFAULT 'DARK',
    `preferredVariant` ENUM('CHESS', 'XIANGQI') NOT NULL DEFAULT 'CHESS',
    `boardTheme` VARCHAR(191) NOT NULL DEFAULT 'slate',
    `pieceTheme` VARCHAR(191) NOT NULL DEFAULT 'classic',
    `soundEnabled` BOOLEAN NOT NULL DEFAULT true,
    `autoRotateLocal` BOOLEAN NOT NULL DEFAULT false,
    `showCoordinates` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `UserPreference_userId_key`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `GameRoom` (
    `id` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `inviteToken` VARCHAR(191) NOT NULL,
    `hostUserId` VARCHAR(191) NOT NULL,
    `variant` ENUM('CHESS', 'XIANGQI') NOT NULL,
    `isPrivate` BOOLEAN NOT NULL DEFAULT false,
    `isRated` BOOLEAN NOT NULL DEFAULT false,
    `timeControlCategory` ENUM('BULLET', 'BLITZ', 'RAPID', 'CLASSICAL', 'UNLIMITED', 'CUSTOM') NOT NULL DEFAULT 'RAPID',
    `initialTimeMs` INTEGER NOT NULL DEFAULT 600000,
    `incrementMs` INTEGER NOT NULL DEFAULT 0,
    `preferredHostSide` ENUM('FIRST', 'SECOND', 'RANDOM') NOT NULL DEFAULT 'RANDOM',
    `status` ENUM('OPEN', 'IN_GAME', 'CLOSED') NOT NULL DEFAULT 'OPEN',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `GameRoom_code_key`(`code`),
    UNIQUE INDEX `GameRoom_inviteToken_key`(`inviteToken`),
    INDEX `GameRoom_status_isPrivate_variant_idx`(`status`, `isPrivate`, `variant`),
    INDEX `GameRoom_hostUserId_idx`(`hostUserId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Game` (
    `id` VARCHAR(191) NOT NULL,
    `roomId` VARCHAR(191) NULL,
    `variant` ENUM('CHESS', 'XIANGQI') NOT NULL,
    `mode` ENUM('LOCAL', 'AI', 'ONLINE') NOT NULL,
    `isRated` BOOLEAN NOT NULL DEFAULT false,
    `status` ENUM('WAITING', 'ACTIVE', 'COMPLETED', 'ABORTED') NOT NULL DEFAULT 'WAITING',
    `initialFen` VARCHAR(191) NOT NULL,
    `currentFen` VARCHAR(191) NOT NULL,
    `currentTurn` ENUM('FIRST', 'SECOND') NOT NULL DEFAULT 'FIRST',
    `timeControlCategory` ENUM('BULLET', 'BLITZ', 'RAPID', 'CLASSICAL', 'UNLIMITED', 'CUSTOM') NOT NULL DEFAULT 'RAPID',
    `initialTimeMs` INTEGER NOT NULL DEFAULT 600000,
    `incrementMs` INTEGER NOT NULL DEFAULT 0,
    `firstRemainingMs` INTEGER NOT NULL DEFAULT 600000,
    `secondRemainingMs` INTEGER NOT NULL DEFAULT 600000,
    `lastMoveAt` DATETIME(3) NULL,
    `version` INTEGER NOT NULL DEFAULT 0,
    `result` ENUM('FIRST_WIN', 'SECOND_WIN', 'DRAW', 'ABORTED') NULL,
    `terminationReason` ENUM('CHECKMATE', 'STALEMATE', 'RESIGNATION', 'TIMEOUT', 'DRAW_AGREEMENT', 'REPETITION', 'FIFTY_MOVE', 'SEVENTY_FIVE_MOVE', 'INSUFFICIENT_MATERIAL', 'PERPETUAL_CHECK', 'PERPETUAL_CHASE', 'ABORTED') NULL,
    `aiLevel` INTEGER NULL,
    `ratingProcessed` BOOLEAN NOT NULL DEFAULT false,
    `startedAt` DATETIME(3) NULL,
    `endedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Game_status_variant_createdAt_idx`(`status`, `variant`, `createdAt`),
    INDEX `Game_roomId_idx`(`roomId`),
    INDEX `Game_endedAt_idx`(`endedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `GameParticipant` (
    `id` VARCHAR(191) NOT NULL,
    `gameId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `side` ENUM('FIRST', 'SECOND') NOT NULL,
    `isAi` BOOLEAN NOT NULL DEFAULT false,
    `aiEngine` ENUM('STOCKFISH', 'PIKAFISH') NULL,
    `ratingBefore` INTEGER NULL,
    `ratingDelta` INTEGER NULL,
    `connectedAt` DATETIME(3) NULL,
    `disconnectedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `GameParticipant_userId_idx`(`userId`),
    UNIQUE INDEX `GameParticipant_gameId_side_key`(`gameId`, `side`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `GameMove` (
    `id` VARCHAR(191) NOT NULL,
    `gameId` VARCHAR(191) NOT NULL,
    `ply` INTEGER NOT NULL,
    `side` ENUM('FIRST', 'SECOND') NOT NULL,
    `uciMove` VARCHAR(191) NOT NULL,
    `notation` VARCHAR(191) NOT NULL,
    `fenAfter` VARCHAR(191) NOT NULL,
    `remainingTimeMs` INTEGER NOT NULL,
    `elapsedMs` INTEGER NOT NULL,
    `requestId` VARCHAR(191) NULL,
    `evaluationCp` INTEGER NULL,
    `bestMoveUci` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `GameMove_gameId_createdAt_idx`(`gameId`, `createdAt`),
    UNIQUE INDEX `GameMove_gameId_ply_key`(`gameId`, `ply`),
    UNIQUE INDEX `GameMove_gameId_requestId_key`(`gameId`, `requestId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Rating` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `variant` ENUM('CHESS', 'XIANGQI') NOT NULL,
    `timeControlCategory` ENUM('BULLET', 'BLITZ', 'RAPID', 'CLASSICAL', 'UNLIMITED', 'CUSTOM') NOT NULL,
    `rating` INTEGER NOT NULL DEFAULT 1200,
    `gamesPlayed` INTEGER NOT NULL DEFAULT 0,
    `highestRating` INTEGER NOT NULL DEFAULT 1200,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Rating_variant_timeControlCategory_rating_idx`(`variant`, `timeControlCategory`, `rating` DESC),
    UNIQUE INDEX `Rating_userId_variant_timeControlCategory_key`(`userId`, `variant`, `timeControlCategory`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RatingHistory` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `gameId` VARCHAR(191) NOT NULL,
    `variant` ENUM('CHESS', 'XIANGQI') NOT NULL,
    `timeControlCategory` ENUM('BULLET', 'BLITZ', 'RAPID', 'CLASSICAL', 'UNLIMITED', 'CUSTOM') NOT NULL,
    `ratingBefore` INTEGER NOT NULL,
    `ratingAfter` INTEGER NOT NULL,
    `delta` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `RatingHistory_userId_variant_timeControlCategory_createdAt_idx`(`userId`, `variant`, `timeControlCategory`, `createdAt`),
    UNIQUE INDEX `RatingHistory_gameId_userId_key`(`gameId`, `userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `UserStatistics` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `variant` ENUM('CHESS', 'XIANGQI') NOT NULL,
    `timeControlCategory` ENUM('BULLET', 'BLITZ', 'RAPID', 'CLASSICAL', 'UNLIMITED', 'CUSTOM') NOT NULL,
    `wins` INTEGER NOT NULL DEFAULT 0,
    `draws` INTEGER NOT NULL DEFAULT 0,
    `losses` INTEGER NOT NULL DEFAULT 0,
    `totalGames` INTEGER NOT NULL DEFAULT 0,
    `currentWinStreak` INTEGER NOT NULL DEFAULT 0,
    `bestWinStreak` INTEGER NOT NULL DEFAULT 0,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `UserStatistics_userId_variant_timeControlCategory_key`(`userId`, `variant`, `timeControlCategory`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `GameAnalysis` (
    `id` VARCHAR(191) NOT NULL,
    `gameId` VARCHAR(191) NOT NULL,
    `status` ENUM('PENDING', 'RUNNING', 'COMPLETED', 'FAILED') NOT NULL DEFAULT 'PENDING',
    `engineName` ENUM('STOCKFISH', 'PIKAFISH') NOT NULL,
    `depth` INTEGER NOT NULL DEFAULT 12,
    `firstAccuracy` DOUBLE NULL,
    `secondAccuracy` DOUBLE NULL,
    `summaryJson` JSON NULL,
    `evalSeriesJson` JSON NULL,
    `completedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `GameAnalysis_gameId_key`(`gameId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EngineJob` (
    `id` VARCHAR(191) NOT NULL,
    `gameId` VARCHAR(191) NULL,
    `variant` ENUM('CHESS', 'XIANGQI') NOT NULL,
    `jobType` ENUM('AI_MOVE', 'HINT', 'ANALYSIS') NOT NULL,
    `priority` INTEGER NOT NULL DEFAULT 5,
    `status` ENUM('QUEUED', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED') NOT NULL DEFAULT 'QUEUED',
    `fen` VARCHAR(191) NOT NULL,
    `depth` INTEGER NULL,
    `movetimeMs` INTEGER NULL,
    `resultJson` JSON NULL,
    `error` VARCHAR(191) NULL,
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `startedAt` DATETIME(3) NULL,
    `completedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `EngineJob_status_priority_createdAt_idx`(`status`, `priority`, `createdAt`),
    INDEX `EngineJob_gameId_idx`(`gameId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AuditLog` (
    `id` VARCHAR(191) NOT NULL,
    `actorUserId` VARCHAR(191) NULL,
    `action` VARCHAR(191) NOT NULL,
    `targetType` VARCHAR(191) NULL,
    `targetId` VARCHAR(191) NULL,
    `ipAddress` VARCHAR(191) NULL,
    `metadataJson` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AuditLog_actorUserId_createdAt_idx`(`actorUserId`, `createdAt`),
    INDEX `AuditLog_action_createdAt_idx`(`action`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Session` ADD CONSTRAINT `Session_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `UserPreference` ADD CONSTRAINT `UserPreference_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `GameRoom` ADD CONSTRAINT `GameRoom_hostUserId_fkey` FOREIGN KEY (`hostUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Game` ADD CONSTRAINT `Game_roomId_fkey` FOREIGN KEY (`roomId`) REFERENCES `GameRoom`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `GameParticipant` ADD CONSTRAINT `GameParticipant_gameId_fkey` FOREIGN KEY (`gameId`) REFERENCES `Game`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `GameParticipant` ADD CONSTRAINT `GameParticipant_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `GameMove` ADD CONSTRAINT `GameMove_gameId_fkey` FOREIGN KEY (`gameId`) REFERENCES `Game`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Rating` ADD CONSTRAINT `Rating_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RatingHistory` ADD CONSTRAINT `RatingHistory_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RatingHistory` ADD CONSTRAINT `RatingHistory_gameId_fkey` FOREIGN KEY (`gameId`) REFERENCES `Game`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `UserStatistics` ADD CONSTRAINT `UserStatistics_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `GameAnalysis` ADD CONSTRAINT `GameAnalysis_gameId_fkey` FOREIGN KEY (`gameId`) REFERENCES `Game`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EngineJob` ADD CONSTRAINT `EngineJob_gameId_fkey` FOREIGN KEY (`gameId`) REFERENCES `Game`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AuditLog` ADD CONSTRAINT `AuditLog_actorUserId_fkey` FOREIGN KEY (`actorUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

