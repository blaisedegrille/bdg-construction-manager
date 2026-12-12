import { z } from 'zod';
import { optionalId, optionalText } from './fields.js';

export const MAX_FILE_BYTES = 50 * 1024 * 1024;

/**
 * Accepted extensions and the type each is served as; the uploader's own claim is ignored.
 * Nothing executable or scriptable (exe, html, svg, macro-enabled Office) belongs here, because
 * the client opens these files with the system's default application.
 */
export const fileTypes: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  heic: 'image/heic',
  txt: 'text/plain; charset=utf-8',
  csv: 'text/csv; charset=utf-8',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  odt: 'application/vnd.oasis.opendocument.text',
  ods: 'application/vnd.oasis.opendocument.spreadsheet',
  dwg: 'image/vnd.dwg',
  dxf: 'image/vnd.dxf',
  zip: 'application/zip',
};

/** The file's lower-case extension if it is accepted, otherwise null. */
export function acceptedExtension(filename: string): string | null {
  const extension = /\.([a-z0-9]+)$/i.exec(filename)?.[1]?.toLowerCase();
  return extension && Object.hasOwn(fileTypes, extension) ? extension : null;
}

export const documentSchema = z.object({
  note: optionalText(2000),
  taskId: optionalId,
  costEntryId: optionalId,
});
export type DocumentInput = z.output<typeof documentSchema>;
export type DocumentForm = z.input<typeof documentSchema>;

export interface ProjectDocument extends DocumentInput {
  id: string;
  filename: string;
  size: number;
  uploadedByName: string;
  createdAt: string;
  taskTitle: string | null;
  costName: string | null;
}
