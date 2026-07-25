/**
 * Base typed error for all MapIn errors.
 * Adds a machine-readable code and optional HTTP status mapping.
 */
export abstract class MapInError extends Error {
  abstract readonly code: string;
  abstract readonly httpStatus: number;

  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

/** Thrown when CSV parsing fails (empty file, malformed content, etc.). */
export class CsvParseError extends MapInError {
  readonly code = 'CSV_PARSE_ERROR';
  readonly httpStatus = 400;

  constructor(
    message: string,
    public readonly details?: { row?: number; column?: string; raw?: string },
  ) {
    super(message);
  }
}

/** Thrown when the AI provider fails (network error, bad response, etc.). */
export class AiExtractionError extends MapInError {
  readonly code = 'AI_EXTRACTION_ERROR';
  readonly httpStatus = 502;

  constructor(
    message: string,
    public readonly details?: { provider?: string; statusCode?: number; raw?: string },
  ) {
    super(message);
  }
}

/** Thrown when a record fails validation rules. */
export class ValidationError extends MapInError {
  readonly code = 'VALIDATION_ERROR';
  readonly httpStatus = 400;

  constructor(
    message: string,
    public readonly details?: { field?: string; value?: string; rule?: string },
  ) {
    super(message);
  }
}
