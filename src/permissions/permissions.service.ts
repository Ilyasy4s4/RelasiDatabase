import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  EntityManager,
  QueryFailedError,
  Repository,
} from 'typeorm';

import { definedOnly } from '../common/utils/defined-only.js';
import { Permission } from './entities/permission.entity.js';
import { CreatePermissionDto } from './dto/create-permission.dto.js';
import { UpdatePermissionDto } from './dto/update-permission.dto.js';
import { QueryPermissionDto } from './dto/query-permission.dto.js';
import {
  CONDITION_USER_ID_PLACEHOLDER,
  PERMISSION_ACTIONS,
  PERMISSION_SUBJECTS,
} from './permissions.constants.js';

const FOREIGN_KEY_VIOLATION = '23503';

type Conditions = Record<string, unknown> | null;

@Injectable()
export class PermissionsService {
  constructor(
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
    private readonly dataSource: DataSource,
  ) {}

  // Daftar action, subject, dan placeholder yang didukung backend.
  // Berguna untuk mengisi pilihan (dropdown) di dashboard.
  options() {
    return {
      actions: [...PERMISSION_ACTIONS],
      subjects: [...PERMISSION_SUBJECTS],
      conditionPlaceholders: [CONDITION_USER_ID_PLACEHOLDER],
    };
  }

  // Menampilkan semua permission (bisa difilter), beserta role yang memakainya
  async findAll(query: QueryPermissionDto) {
    const permissions = await this.permissionRepository.find({
      where: definedOnly(query),
      relations: { rolePermissions: { role: true } },
      order: { subject: 'ASC', action: 'ASC' },
    });

    return permissions.map((permission) => this.toResponse(permission));
  }

  async findOne(id: string) {
    return this.toResponse(await this.findEntity(id));
  }

  async create(dto: CreatePermissionDto) {
    const conditions = dto.conditions ?? null;
    const inverted = dto.inverted ?? false;

    const id = await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Permission);
      await this.lockPermissionWrites(manager);

      await this.ensureUnique(
        repository,
        dto.action,
        dto.subject,
        conditions,
        inverted,
      );

      const saved = await repository.save(
        repository.create({
          action: dto.action,
          subject: dto.subject,
          conditions,
          inverted,
          description: dto.description ?? null,
        }),
      );

      return saved.id;
    });

    return this.findOne(id);
  }

  async update(id: string, dto: UpdatePermissionDto) {
    await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Permission);
      await this.lockPermissionWrites(manager);

      const permission = await repository.findOneBy({ id });
      if (!permission) {
        throw new NotFoundException(
          `Permission dengan id ${id} tidak ditemukan`,
        );
      }

      // Nilai akhir setelah perubahan, dipakai untuk cek duplikat.
      // conditions: undefined = tidak diubah, null = dihapus.
      await this.ensureUnique(
        repository,
        dto.action ?? permission.action,
        dto.subject ?? permission.subject,
        dto.conditions !== undefined ? dto.conditions : permission.conditions,
        dto.inverted ?? permission.inverted,
        id,
      );

      await repository.save({ ...permission, ...definedOnly(dto) });
    });

    return this.findOne(id);
  }

  // Permission yang masih dipakai role tidak boleh dihapus (PDF bagian 17c)
  async remove(id: string): Promise<void> {
    const permission = await this.findEntity(id);

    const roleNames = (permission.rolePermissions ?? [])
      .map((rp) => rp.role.name)
      .sort();

    if (roleNames.length > 0) {
      throw new ConflictException(
        `Permission masih dipakai oleh role: ${roleNames.join(', ')}. ` +
          'Cabut permission tersebut dari role terlebih dahulu',
      );
    }

    try {
      await this.permissionRepository.remove(permission);
    } catch (error) {
      // Permission baru saja dipasang ke role oleh request lain
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string } | undefined)?.code ===
          FOREIGN_KEY_VIOLATION
      ) {
        throw new ConflictException('Permission masih dipakai oleh role');
      }
      throw error;
    }
  }

  // =========================================================
  // Helper
  // =========================================================

  private async findEntity(id: string): Promise<Permission> {
    const permission = await this.permissionRepository.findOne({
      where: { id },
      relations: { rolePermissions: { role: true } },
    });

    if (!permission) {
      throw new NotFoundException(
        `Permission dengan id ${id} tidak ditemukan`,
      );
    }

    return permission;
  }

  // Mengunci penulisan permission sampai transaksi selesai. Tanpa ini, dua
  // request identik yang datang bersamaan sama-sama lolos pengecekan duplikat.
  // Pengelolaan permission jarang dilakukan, jadi satu kunci sudah cukup.
  private async lockPermissionWrites(manager: EntityManager): Promise<void> {
    await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
      'permissions:write',
    ]);
  }

  // Dua permission dianggap sama jika action, subject, inverted, dan
  // conditions-nya sama persis (urutan key pada conditions tidak berpengaruh).
  private async ensureUnique(
    repository: Repository<Permission>,
    action: string,
    subject: string,
    conditions: Conditions,
    inverted: boolean,
    exceptId?: string,
  ): Promise<void> {
    const query = repository
      .createQueryBuilder('permission')
      .where('permission.action = :action', { action })
      .andWhere('permission.subject = :subject', { subject })
      .andWhere('permission.inverted = :inverted', { inverted });

    if (conditions === null) {
      query.andWhere('permission.conditions IS NULL');
    } else {
      query.andWhere('permission.conditions = CAST(:conditions AS jsonb)', {
        conditions: JSON.stringify(conditions),
      });
    }

    if (exceptId) {
      query.andWhere('permission.id != :exceptId', { exceptId });
    }

    if (await query.getExists()) {
      throw new ConflictException('Permission yang sama sudah ada');
    }
  }

  // Ratakan tabel penghubung: tampilkan role yang memakai permission ini
  private toResponse(permission: Permission) {
    const { rolePermissions, ...data } = permission;

    const roles = (rolePermissions ?? [])
      .map((rp) => ({
        id: rp.role.id,
        name: rp.role.name,
        isActive: rp.role.isActive,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return { ...data, roles };
  }
}
