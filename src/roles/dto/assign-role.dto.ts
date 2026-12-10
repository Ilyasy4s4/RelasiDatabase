import { IsUUID } from 'class-validator';

export class AssignRoleDto {
  @IsUUID('4', { message: 'roleId harus berupa UUID' })
  readonly roleId: string;
}
