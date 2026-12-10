import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Unique,
  type Relation,
} from 'typeorm';

import { Role } from '../../roles/entities/role.entity.js';
import { Permission } from './permission.entity.js';

// Tabel penghubung: satu role punya banyak permission
@Entity('role_permissions')
@Unique(['roleId', 'permissionId'])
export class RolePermission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'role_id' })
  roleId: string;

  @Column({ name: 'permission_id' })
  permissionId: string;

  // Role dihapus -> hubungan ikut terhapus
  @ManyToOne(() => Role, (role) => role.rolePermissions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'role_id' })
  role: Relation<Role>;

  // Permission yang masih dipakai role tidak boleh dihapus
  @ManyToOne(() => Permission, (permission) => permission.rolePermissions, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'permission_id' })
  permission: Relation<Permission>;
}
