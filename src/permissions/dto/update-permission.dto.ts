import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

import {
  PERMISSION_ACTIONS,
  PERMISSION_SUBJECTS,
  type PermissionAction,
  type PermissionSubject,
} from '../permissions.constants.js';
import { IsPermissionConditions } from '../validators/is-permission-conditions.validator.js';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

// Semua field opsional, jadi boleh mengubah sebagian data saja
export class UpdatePermissionDto {
  @IsOptional()
  @IsIn(PERMISSION_ACTIONS, {
    message: `action harus salah satu dari: ${PERMISSION_ACTIONS.join(', ')}`,
  })
  readonly action?: PermissionAction;

  @IsOptional()
  @IsIn(PERMISSION_SUBJECTS, {
    message: `subject harus salah satu dari: ${PERMISSION_SUBJECTS.join(', ')}`,
  })
  readonly subject?: PermissionSubject;

  // Kirim null untuk menghapus kondisi
  @IsOptional()
  @IsPermissionConditions()
  readonly conditions?: Record<string, string | number | boolean> | null;

  @IsOptional()
  @IsBoolean({ message: 'inverted harus berupa boolean' })
  readonly inverted?: boolean;

  @IsOptional()
  @Transform(trim)
  @IsString({ message: 'Deskripsi harus berupa teks' })
  @MaxLength(255, { message: 'Deskripsi maksimal 255 karakter' })
  readonly description?: string;
}
