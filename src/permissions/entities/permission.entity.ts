import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';

import { RolePermission } from './role-permission.entity.js';

@Entity('permissions')
export class Permission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Aksi, misalnya: create, read, update, delete, manage
  @Column({ type: 'varchar', length: 50 })
  action: string;

  // Resource, misalnya: Book, User, Role
  @Column({ type: 'varchar', length: 100 })
  subject: string;

  // Kondisi tambahan untuk ABAC, misalnya { "authorId": "$user.id" }
  @Column({ type: 'jsonb', nullable: true })
  conditions: Record<string, unknown> | null;

  // true = aturan penolakan (cannot)
  @Column({ type: 'boolean', default: false })
  inverted: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  description: string | null;

  @OneToMany(
    () => RolePermission,
    (rolePermission) => rolePermission.permission,
  )
  rolePermissions: RolePermission[];
}
