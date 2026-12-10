import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UsersModule } from '../users/users.module.js';
import { PermissionsModule } from '../permissions/permissions.module.js';
import { Role } from './entities/role.entity.js';
import { UserRole } from './entities/user-role.entity.js';
import { RolesController } from './roles.controller.js';
import { UserRolesController } from './user-roles.controller.js';
import { RolesService } from './roles.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Role, UserRole]),
    PermissionsModule, // menyediakan repository Permission & RolePermission
    UsersModule,
  ],
  controllers: [RolesController, UserRolesController],
  providers: [RolesService],
  exports: [RolesService, TypeOrmModule],
})
export class RolesModule {}
