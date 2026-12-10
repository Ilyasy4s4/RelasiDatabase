import { IsUUID } from 'class-validator';

export class AssignPermissionDto {
  @IsUUID('4', { message: 'permissionId harus berupa UUID' })
  readonly permissionId: string;
}
