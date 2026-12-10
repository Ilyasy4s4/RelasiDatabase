import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

// Semua field opsional, jadi boleh mengubah sebagian data saja
export class UpdateRoleDto {
  @IsOptional()
  @Transform(trim)
  @IsNotEmpty({ message: 'Nama role tidak boleh kosong' })
  @IsString({ message: 'Nama role harus berupa teks' })
  @MaxLength(50, { message: 'Nama role maksimal 50 karakter' })
  readonly name?: string;

  @IsOptional()
  @Transform(trim)
  @IsString({ message: 'Deskripsi harus berupa teks' })
  @MaxLength(255, { message: 'Deskripsi maksimal 255 karakter' })
  readonly description?: string;

  @IsOptional()
  @IsBoolean({ message: 'isActive harus berupa boolean' })
  readonly isActive?: boolean;
}
