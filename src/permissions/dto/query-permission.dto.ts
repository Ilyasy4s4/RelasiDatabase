import { IsIn, IsOptional } from 'class-validator';

import {
  PERMISSION_ACTIONS,
  PERMISSION_SUBJECTS,
  type PermissionAction,
  type PermissionSubject,
} from '../permissions.constants.js';

// Filter untuk GET /permissions?action=update&subject=Book
export class QueryPermissionDto {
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
}
