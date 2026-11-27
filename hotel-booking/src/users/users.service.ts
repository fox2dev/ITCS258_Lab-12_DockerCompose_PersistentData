import { Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}
  private readonly logger = new Logger('UsersService');

  async create(createUserDto: CreateUserDto) {
      this.logger.log(`Creating user: ${createUserDto.username}`);
      try {
        return await this.prisma.users.create({
          data: {
            username: createUserDto.username,
            password_hash: createUserDto.password_hash,
            role: createUserDto.role ?? Role.USER,
          },
        });
      } catch (e: any) {
        this.logger.error(`User cannot be created`);
        throw new InternalServerErrorException('Create failed');
      }
    }

  findAll() {
    this.logger.log(`Fetching all users`);
    return this.prisma.users.findMany();
  }

  async findByUsername(username: string) {
    this.logger.log(`Fetching user username=${username}`);
    const user = await this.prisma.users.findUnique({ where: { username } });
    if (!user) {
      this.logger.warn(`User ${username} not found`);
      throw new NotFoundException(`User ${username} not found`);
    }
    return user;
  }

  async findOne(id: number) {
    this.logger.log(`Fetching user id=${id}`);
    const user = await this.prisma.users.findUnique({ where: { id } });
    if (!user) {
      this.logger.warn(`User ${id} not found`);
      throw new NotFoundException(`User ${id} not found`);
    }
    return user;
  }

  update(id: number, updateUserDto: UpdateUserDto) {
    return `This action updates a #${id} user`;
  }

  remove(id: number) {
    return `This action removes a #${id} user`;
  }
}
