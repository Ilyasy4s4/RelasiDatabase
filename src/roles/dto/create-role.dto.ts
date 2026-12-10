import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

// Hapus spasi di awal/akhir teks sebelum divalidasi
const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateRoleDto {
  @Transform(trim)
  @IsNotEmpty({ message: 'Nama role harus diisi' })
  @IsString({ message: 'Nama role harus berupa teks' })
  @MaxLength(50, { message: 'Nama role maksimal 50 karakter' })
  readonly name: string;

  @IsOptional()
  @Transform(trim)
  @IsString({ message: 'Deskripsi harus berupa teks' })
  @MaxLength(255, { message: 'Deskripsi maksimal 255 karakter' })
  readonly description?: string;

  @IsOptional()
  @IsBoolean({ message: 'isActive harus berupa boolean' })
  readonly isActive?: boolean;
}
