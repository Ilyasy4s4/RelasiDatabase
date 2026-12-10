import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';

import { definedOnly } from '../common/utils/defined-only.js';
import { UsersService } from '../users/users.service.js';
import { Permission } from '../permissions/entities/permission.entity.js';
import { RolePermission } from '../permissions/entities/role-permission.entity.js';
import { Role } from './entities/role.entity.js';
import { UserRole } from './entities/user-role.entity.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';

// Kode error PostgreSQL
const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';

function hasDbError(error: unknown, code: string): boolean {
  return (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string } | undefined)?.code === code
  );
}

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
    @InjectRepository(RolePermission)
    private readonly rolePermissionRepository: Repository<RolePermission>,
    @InjectRepository(UserRole)
    private readonly userRoleRepository: Repository<UserRole>,
    private readonly usersService: UsersService,
  ) {}

  // =========================================================
  // CRUD ROLE
  // =========================================================

  // Menampilkan semua role beserta permission-nya
  async findAll() {
    const roles = await this.roleRepository.find({
      relations: { rolePermissions: { permission: true } },
      order: { name: 'ASC' },
    });

    return roles.map((role) => this.toResponse(role));
  }

  // Menampilkan satu role beserta permission-nya
  async findOne(id: string) {
    return this.toResponse(await this.findEntity(id));
  }

  async create(dto: CreateRoleDto) {
    await this.ensureNameAvailable(dto.name);

    const role = this.roleRepository.create({
      name: dto.name,
      description: dto.description ?? null,
      isActive: dto.isActive ?? true,
    });

    try {
      const saved = await this.roleRepository.save(role);
      return this.findOne(saved.id);
    } catch (error) {
      // Dua request bersamaan dengan nama sama
      if (hasDbError(error, UNIQUE_VIOLATION)) {
        throw new ConflictException('Role sudah tersedia');
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateRoleDto) {
    const role = await this.findEntity(id);

    if (dto.name !== undefined) {
      await this.ensureNameAvailable(dto.name, id);
    }

    Object.assign(role, definedOnly(dto));

    try {
      await this.roleRepository.save(role);
    } catch (error) {
      if (hasDbError(error, UNIQUE_VIOLATION)) {
        throw new ConflictException('Role sudah tersedia');
      }
      throw error;
    }

    return this.findOne(id);
  }

  // Role yang masih dipakai pengguna tidak boleh dihapus
  async remove(id: string): Promise<void> {
    const role = await this.findEntity(id);

    const usedBy = await this.userRoleRepository.count({
      where: { roleId: id },
    });
    if (usedBy > 0) {
      throw new ConflictException(
        `Role "${role.name}" masih dipakai oleh ${usedBy} pengguna. ` +
          'Cabut role tersebut dari pengguna terlebih dahulu',
      );
    }

    try {
      await this.roleRepository.remove(role);
    } catch (error) {
      // Role baru saja diberikan ke pengguna oleh request lain
      if (hasDbError(error, FOREIGN_KEY_VIOLATION)) {
        throw new ConflictException(
          `Role "${role.name}" masih dipakai oleh pengguna`,
        );
      }
      throw error;
    }
  }

  // =========================================================
  // ROLE <-> PERMISSION
  // =========================================================

  // Menambahkan permission ke role. Aman dipanggil berulang kali.
  async assignPermission(roleId: string, permissionId: string) {
    await this.findEntity(roleId);

    const permission = await this.permissionRepository.findOneBy({
      id: permissionId,
    });
    if (!permission) {
      throw new NotFoundException('Permission tidak ditemukan');
    }

    const existing = await this.rolePermissionRepository.exists({
      where: { roleId, permissionId },
    });

    if (!existing) {
      try {
        await this.rolePermissionRepository.save(
          this.rolePermissionRepository.create({ roleId, permissionId }),
        );
      } catch (error) {
        // Request lain sudah menambahkannya lebih dulu, tidak masalah
        if (!hasDbError(error, UNIQUE_VIOLATION)) {
          throw error;
        }
      }
    }

    return this.findOne(roleId);
  }

  // Mencabut permission dari role
  async revokePermission(roleId: string, permissionId: string) {
    await this.findEntity(roleId);

    const link = await this.rolePermissionRepository.findOneBy({
      roleId,
      permissionId,
    });
    if (!link) {
      throw new NotFoundException(
        'Permission tersebut tidak terhubung dengan role ini',
      );
    }

    await this.rolePermissionRepository.remove(link);

    return this.findOne(roleId);
  }

  // =========================================================
  // USER <-> ROLE
  // =========================================================

  // Menampilkan role milik seorang pengguna
  async findUserRoles(userId: string) {
    await this.usersService.findOne(userId);

    const links = await this.userRoleRepository.find({
      where: { userId },
      relations: { role: true },
    });

    return links
      .map((link) => link.role)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  // Memberikan role ke pengguna. Aman dipanggil berulang kali.
  async assignRoleToUser(userId: string, roleId: string) {
    await this.usersService.findOne(userId);

    const role = await this.findEntity(roleId);
    if (!role.isActive) {
      throw new BadRequestException(
        `Role "${role.name}" tidak aktif, aktifkan terlebih dahulu`,
      );
    }

    const existing = await this.userRoleRepository.exists({
      where: { userId, roleId },
    });

    if (!existing) {
      try {
        await this.userRoleRepository.save(
          this.userRoleRepository.create({ userId, roleId }),
        );
      } catch (error) {
        if (!hasDbError(error, UNIQUE_VIOLATION)) {
          throw error;
        }
      }
    }

    return this.findUserRoles(userId);
  }

  // Mencabut role dari pengguna
  async revokeRoleFromUser(userId: string, roleId: string) {
    await this.usersService.findOne(userId);

    const link = await this.userRoleRepository.findOneBy({ userId, roleId });
    if (!link) {
      throw new NotFoundException('Pengguna tidak memiliki role tersebut');
    }

    await this.userRoleRepository.remove(link);

    return this.findUserRoles(userId);
  }

  // =========================================================
  // Helper
  // =========================================================

  private async findEntity(id: string): Promise<Role> {
    const role = await this.roleRepository.findOne({
      where: { id },
      relations: { rolePermissions: { permission: true } },
    });

    if (!role) {
      throw new NotFoundException(`Role dengan id ${id} tidak ditemukan`);
    }

    return role;
  }

  // Nama role dianggap sama walau beda huruf besar/kecil (Admin = admin)
  private async ensureNameAvailable(
    name: string,
    exceptId?: string,
  ): Promise<void> {
    const query = this.roleRepository
      .createQueryBuilder('role')
      .where('LOWER(role.name) = LOWER(:name)', { name });

    if (exceptId) {
      query.andWhere('role.id != :exceptId', { exceptId });
    }

    if (await query.getExists()) {
      throw new ConflictException('Role sudah tersedia');
    }
  }

  // Ratakan tabel penghubung supaya response lebih mudah dibaca:
  // { id, name, ..., permissions: [{ action, subject, ... }] }
  private toResponse(role: Role) {
    const { rolePermissions, userRoles, ...data } = role;
    void userRoles;

    const permissions = (rolePermissions ?? [])
      .map((rp) => rp.permission)
      .sort(
        (a, b) =>
          a.subject.localeCompare(b.subject) ||
          a.action.localeCompare(b.action),
      );

    return { ...data, permissions };
  }
}
