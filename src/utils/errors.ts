export class StorageError extends Error {
  readonly code: 'UNAVAILABLE' | 'QUOTA_EXCEEDED' | 'CORRUPT_RECORD' | 'NOT_FOUND' | 'UNKNOWN';
  override readonly cause?: unknown;

  constructor(
    message: string,
    code: StorageError['code'] = 'UNKNOWN',
    cause?: unknown,
  ) {
    super(message);
    this.name = 'StorageError';
    this.code = code;
    this.cause = cause;
  }
}

export class ImportError extends Error {
  readonly code: 'INVALID_JSON' | 'INVALID_SCHEMA' | 'UNSUPPORTED_FORMAT' | 'EMPTY_FILE';
  override readonly cause?: unknown;

  constructor(
    message: string,
    code: ImportError['code'] = 'INVALID_SCHEMA',
    cause?: unknown,
  ) {
    super(message);
    this.name = 'ImportError';
    this.code = code;
    this.cause = cause;
  }
}
