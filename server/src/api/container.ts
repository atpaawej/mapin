import express from 'express';
import type { Express } from 'express';
import morgan from 'morgan';
import cors from 'cors';
import type { AiProvider, CsvParser, RecordValidator, UploadConfig, BatchConfig } from '../domain';
import { DEFAULT_BATCH_CONFIG, DEFAULT_UPLOAD_CONFIG } from '../domain';
import { Importer } from '../application';
import { PapaparseAdapter, LocalGatewayProvider, DefaultValidator } from '../infrastructure';
import { createImportRouter } from './import-route';
import { globalErrorHandler } from './error-handler';

/**
 * Container options — everything is pluggable.
 *
 * Swap any component without touching business logic:
 *
 * ```ts
 * // Change CSV parser
 * createContainer({ parser: new StrictCsvParser() })
 *
 * // Change AI provider
 * createContainer({ aiProvider: new OpenAIProvider('sk-...') })
 *
 * // Change validator rules
 * createContainer({ validator: new LenientValidator() })
 *
 * // Tune batch processing
 * createContainer({ batchConfig: { maxBatchSize: 100, maxConcurrency: 10 } })
 *
 * // All at once
 * createContainer({ aiProvider, parser, validator, uploadConfig, batchConfig })
 * ```
 */
export function createContainer(
  overrides: {
    aiProvider?: AiProvider;
    parser?: CsvParser;
    validator?: RecordValidator;
    uploadConfig?: UploadConfig;
    batchConfig?: BatchConfig;
  } = {},
): Express {
  // Resolve defaults for anything not provided
  const parser: CsvParser = overrides.parser ?? new PapaparseAdapter();
  const aiProvider: AiProvider = overrides.aiProvider ?? new LocalGatewayProvider();
  const validator: RecordValidator = overrides.validator ?? new DefaultValidator();
  const batchConfig: BatchConfig = overrides.batchConfig ?? DEFAULT_BATCH_CONFIG;
  const uploadConfig: UploadConfig = overrides.uploadConfig ?? DEFAULT_UPLOAD_CONFIG;

  // Wire application layer
  const importer = new Importer(parser, aiProvider, { validator, batchConfig });

  // Wire API layer
  const app = express();
  app.use(cors());
  app.use(morgan('dev'));
  app.use('/api', createImportRouter(importer, uploadConfig));
  app.use(globalErrorHandler);

  return app;
}