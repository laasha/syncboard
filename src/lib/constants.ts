// App-wide constants for SyncBoard

/** Regex for valid class codes: SB-XXXX where X is a digit */
export const CLASS_CODE_REGEX = /^SB-\d{4}$/;

/** Max students per class on free tier */
export const FREE_TIER_MAX_STUDENTS = 30;

/** Max students per class on pro tier */
export const PRO_TIER_MAX_STUDENTS = 100;

/** Max classes on free tier */
export const FREE_TIER_MAX_CLASSES = 3;

/** Max activity logs to retain per class */
export const MAX_ACTIVITY_LOGS = 200;

/** Class code prefix */
export const CLASS_CODE_PREFIX = 'SB';

/** Generate a random 4-digit class code */
export const generateClassCode = (): string =>
  `${CLASS_CODE_PREFIX}-${Math.floor(1000 + Math.random() * 9000)}`;

/** Validate class code format */
export const isValidClassCode = (code: string): boolean =>
  CLASS_CODE_REGEX.test(code);
