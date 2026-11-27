import { BadRequestException, Injectable } from '@nestjs/common';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { PrismaService } from '../prisma/prisma.service';
import { Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PaginationQueryDto } from './dto/pagination-query.dto';

@Injectable()
export class RoomsService {
  constructor(private readonly prisma: PrismaService) {}
  private readonly logger = new Logger('RoomsService');

  async create(createRoomDto: CreateRoomDto) {
    this.logger.log(`Creating room: ${createRoomDto.name}`);
    try {
      return await this.prisma.rooms.create({
        data: {
          name: createRoomDto.name,
          description: createRoomDto.description,
          capacity: createRoomDto.capacity,
          price_per_night: createRoomDto.price_per_night,
          image_url: createRoomDto.image_url,
          is_active: createRoomDto.is_active ?? true,
        },
      });
    } catch (e: any) {
      this.logger.error('Create room failed');
      throw e;
    }
  }

  async findAll(query?: PaginationQueryDto) {
    if (!query) {
      query = {};
    }
    const { limit = 10, offset = 0, search } = query;
    
    if (limit < 1 || limit > 100 || offset < 0) {
      throw new BadRequestException('Limit must be between 1 and 100 and offset must be at least 0');
    }

    this.logger.log(`Fetching all rooms`);
    const searchTerm = search?.trim();
    const where = searchTerm
      ? {
          OR: [
            { name: { contains: searchTerm } },
            { description: { contains: searchTerm } },
          ],
        }
      : undefined;

    const data = await this.prisma.rooms.findMany({
      where,
      skip: offset,
      take: limit,
    });
    
    const total = await this.prisma.rooms.count({ where });

    return {
      items: data,
      total,
      limit,
      offset,
    };
  }

  async findOne(id: number) {
    this.logger.log(`Fetching room id=${id}`);
    const room = await this.prisma.rooms.findUnique({ where: { id } });
    if (!room) {
      this.logger.warn(`Room ${id} not found`);
    }
    return room;
  }

  async disable(id: number) {
    try {
      this.logger.log(`Disabling room id=${id}`);
      return await this.prisma.rooms.update ({
        where: { id },
        data: { is_active: false }
      });
    } catch (e: any) {
      this.logger.error(`Disable room ${id} failed`);
      throw e;
    }
  }

  async enable(id: number) {
    try {
      this.logger.log(`Enabling room id=${id}`);
      return await this.prisma.rooms.update ({
        where: { id },
        data: { is_active: true }
      });
    } catch (e: any) {
      this.logger.error(`Enable room ${id} failed`);
      throw e;
    }
  }

  async update(id: number, updateRoomDto: UpdateRoomDto) {
    try {
      this.logger.log(`Updating room id=${id}`);
      return await this.prisma.rooms.update({
        where: { id },
        data: {
          ...updateRoomDto,
        }
      });
    } catch (e: any) {
      this.logger.error(`Update room ${id} failed`);
      throw e;
    }
  }

  async remove(id: number) {
    try {
      this.logger.log(`Deleting room id=${id}`);
      return await this.prisma.rooms.delete({
        where: { id },
      });
    } catch (e: any) {
      this.logger.error(`Delete room ${id} failed`);
      throw e;
    }
  }
}
