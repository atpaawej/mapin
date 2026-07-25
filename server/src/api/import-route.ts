import { Router } from 'express';
import multer from 'multer';
import type { Importer } from '../application';
import type { UploadConfig } from '../domain';
import { DEFAULT_UPLOAD_CONFIG, CsvParseError } from '../domain';

/**
 * Creates the import route wired to the given importer and upload config.
 * UploadConfig is pluggable so different endpoints can set different file limits.
 */
export function createImportRouter(
  importer: Importer,
  uploadConfig: UploadConfig = DEFAULT_UPLOAD_CONFIG,
): Router {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: uploadConfig.maxFileSize },
    fileFilter: (_req, file, cb) => {
      if (
        uploadConfig.allowedMimeTypes.includes(file.mimetype) ||
        file.originalname.endsWith('.csv')
      ) {
        cb(null, true);
      } else {
        cb(new CsvParseError('Only CSV files are accepted'));
      }
    },
  });

  const router = Router();

  router.post('/import', upload.single('file'), async (req, res, next) => {
    try {
      if (!req.file) {
        throw new CsvParseError(
          'No file uploaded — attach a CSV file as multipart/form-data with field name "file"',
        );
      }

      const csvContent = req.file.buffer.toString('utf-8');
      const result = await importer.import(csvContent);

      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}