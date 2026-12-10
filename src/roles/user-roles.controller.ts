import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';

import { RolesService } from './roles.service.js';
import { AssignRoleDto } from './dto/assign-role.dto.js';

// Mengelola role milik pengguna: /users/:userId/roles
@Controller('users/:userId/roles')
export class UserRolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  findAll(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.rolesService.findUserRoles(userId);
  }

  @Post()
  assign(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: AssignRoleDto,
  ) {
    return this.rolesService.assignRoleToUser(userId, dto.roleId);
  }

  @Delete(':roleId')
  revoke(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Param('roleId', ParseUUIDPipe) roleId: string,
  ) {
    return this.rolesService.revokeRoleFromUser(userId, roleId);
  }
}
