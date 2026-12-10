import { ValidateBy, type ValidationOptions } from 'class-validator';

import { CONDITION_USER_ID_PLACEHOLDER } from '../permissions.constants.js';

const MAX_KEYS = 10;
const MAX_STRING_LENGTH = 255;
// Nama field biasa saja. Tanda "$" dan "." ditolak supaya tidak bisa
// menyisipkan operator query (misalnya "$where") atau path bertingkat.
const FIELD_NAME = /^[A-Za-z][A-Za-z0-9_]{0,49}$/;

// Mengembalikan pesan kesalahan, atau null jika conditions valid.
// Aturan sengaja ketat (PDF bagian 8c): hanya objek datar dengan nilai
// sederhana. Jangan menerima query atau ekspresi bebas dari database.
export function validateConditions(value: unknown): string | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return 'conditions harus berupa objek, atau null jika tanpa kondisi';
  }

  const entries = Object.entries(value);

  if (entries.length === 0) {
    return 'conditions tidak boleh kosong, kirim null jika tanpa kondisi';
  }
  if (entries.length > MAX_KEYS) {
    return `conditions maksimal ${MAX_KEYS} field`;
  }

  for (const [key, val] of entries) {
    if (!FIELD_NAME.test(key)) {
      return `Nama field "${key}" pada conditions tidak valid (hanya huruf, angka, dan underscore)`;
    }

    if (typeof val === 'string') {
      if (val.length > MAX_STRING_LENGTH) {
        return `Nilai "${key}" pada conditions terlalu panjang`;
      }
      if (val.startsWith('$') && val !== CONDITION_USER_ID_PLACEHOLDER) {
        return `Placeholder "${val}" tidak didukung. Satu-satunya yang boleh: ${CONDITION_USER_ID_PLACEHOLDER}`;
      }
      continue;
    }

    if (typeof val === 'number' && Number.isFinite(val)) continue;
    if (typeof val === 'boolean') continue;

    return `Nilai "${key}" pada conditions harus berupa teks, angka, atau boolean (tidak boleh objek, array, atau null)`;
  }

  return null;
}

export function IsPermissionConditions(options?: ValidationOptions) {
  return ValidateBy(
    {
      name: 'isPermissionConditions',
      validator: {
        validate: (value: unknown) => validateConditions(value) === null,
        defaultMessage: (args) =>
          validateConditions(args?.value) ?? 'conditions tidak valid',
      },
    },
    options,
  );
}
