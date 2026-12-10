import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes } from 'crypto';
import { Repository } from 'typeorm';

import { User } from './entities/user.entity.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  private hashPassword(password: string): string {
    return createHash('sha256').update(password).digest('hex');
  }

  async register(registerDto: RegisterDto) {
    const email = registerDto.email.trim().toLowerCase();
    const existingUser = await this.userRepository.findOne({ where: { email } });

    if (existingUser) {
      throw new ConflictException('Email sudah terdaftar');
    }

    const user = this.userRepository.create({
      name: registerDto.name,
      email,
      password: this.hashPassword(registerDto.password),
      resetPasswordToken: null,
      resetPasswordExpires: null,
    });

    try {
      const savedUser = await this.userRepository.save(user);
      return {
        message: 'Registrasi berhasil',
        user: this.toSafeUser(savedUser),
      };
    } catch (error) {
      // Menangani dua registrasi bersamaan dengan email yang sama.
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Email sudah terdaftar');
      }
      throw error;
    }
  }

  async login(loginDto: LoginDto) {
    const email = loginDto.email.trim().toLowerCase();
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('LOWER(user.email) = LOWER(:email)', { email })
      .getOne();

    if (!user || user.password !== this.hashPassword(loginDto.password)) {
      throw new UnauthorizedException('Email atau password salah');
    }

    // Token sementara mengikuti implementasi awal project (belum JWT).
    const token = randomBytes(32).toString('hex');

    return {
      message: 'Login berhasil',
      accessToken: token,
      user: this.toSafeUser(user),
    };
  }

  async forgotPassword(forgotPasswordDto: ForgotPasswordDto) {
    const email = forgotPasswordDto.email.trim().toLowerCase();
    const user = await this.userRepository.findOne({ where: { email } });

    if (!user) {
      throw new NotFoundException('Email tidak ditemukan');
    }

    const resetToken = randomBytes(20).toString('hex');
    await this.userRepository.update(user.id, {
      resetPasswordToken: resetToken,
      resetPasswordExpires: new Date(Date.now() + 3600000),
    });

    return {
      message: 'Token reset password telah dibuat',
      resetToken,
      note: 'Gunakan token ini pada endpoint /auth/reset-password untuk mengubah password',
    };
  }

  async resetPassword(resetPasswordDto: ResetPasswordDto) {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect(['user.resetPasswordToken', 'user.resetPasswordExpires'])
      .where('user.resetPasswordToken = :token', { token: resetPasswordDto.token })
      .andWhere('user.resetPasswordExpires > :now', { now: new Date() })
      .getOne();

    if (!user) {
      throw new BadRequestException('Token reset password tidak valid atau sudah kadaluarsa');
    }

    await this.userRepository.update(user.id, {
      password: this.hashPassword(resetPasswordDto.newPassword),
      resetPasswordToken: null,
      resetPasswordExpires: null,
    });

    return {
      message: 'Password berhasil diperbarui. Silakan login kembali.',
    };
  }

  private toSafeUser(user: User) {
    const { password, resetPasswordToken, resetPasswordExpires, ...safeUser } = user;
    void password;
    void resetPasswordToken;
    void resetPasswordExpires;
    return safeUser;
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'driverError' in error &&
      typeof (error as { driverError?: { code?: string } }).driverError === 'object' &&
      (error as { driverError?: { code?: string } }).driverError?.code === '23505'
    );
  }
}
