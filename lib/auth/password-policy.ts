// Password rules, kept apart from the hashing code so client-side forms can
// import them without pulling bcrypt into the browser bundle.

/** bcrypt ignores everything past 72 bytes, so longer passwords are rejected up front. */
export const PASSWORD_MAX_BYTES = 72;
export const PASSWORD_MIN_LENGTH = 10;
