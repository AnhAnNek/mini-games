-- Make light mode the default for newly created user preferences.
ALTER TABLE `UserPreference`
  MODIFY `theme` ENUM('DARK', 'LIGHT') NOT NULL DEFAULT 'LIGHT';
