-- Identitas tampilan sekolah (rombak UI 2026-12): nama tampilan/singkat, tagline, bentuk, kepadatan, huruf, metadata
-- logo. Warna tetap di School.theme*. Aditif: dua tabel baru, satu baris per sekolah (tidak ada baris = bawaan).
CREATE TABLE `SchoolIdentity` (
    `schoolId` VARCHAR(191) NOT NULL,
    `displayName` VARCHAR(60) NULL,
    `shortName` VARCHAR(24) NULL,
    `tagline` VARCHAR(100) NULL,
    `shape` VARCHAR(16) NULL,
    `density` VARCHAR(16) NULL,
    `fontPair` VARCHAR(24) NULL,
    `logoUpdatedAt` DATETIME(3) NULL,
    `logoGeometry` JSON NULL,
    `logoWidth` SMALLINT NULL,
    `logoHeight` SMALLINT NULL,
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (`schoolId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `SchoolLogo` (
    `schoolId` VARCHAR(191) NOT NULL,
    `data` MEDIUMBLOB NOT NULL,
    `mimeType` VARCHAR(30) NOT NULL,
    `sha256` CHAR(64) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (`schoolId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `SchoolIdentity` ADD CONSTRAINT `SchoolIdentity_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE `SchoolLogo` ADD CONSTRAINT `SchoolLogo_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;
