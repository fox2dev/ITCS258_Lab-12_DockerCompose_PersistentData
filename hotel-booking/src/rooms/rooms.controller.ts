import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, Query, DefaultValuePipe, UseGuards, UseInterceptors, NotFoundException, ConflictException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';
import { RoomsService } from './rooms.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Prisma, Role } from '@prisma/client';
import { CacheInterceptor, CacheTTL } from '@nestjs/cache-manager';
import { Throttle } from '@nestjs/throttler';
import { PaginationQueryDto } from './dto/pagination-query.dto';

const errorSchema = (code: string, message: string) => ({
  type: 'object',
  properties: {
    code: { type: 'string', example: code },
    message: { type: 'string', example: message },
  },
});

@ApiTags('rooms')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('rooms')
@Throttle({ default: { limit: 10, ttl: 60000 } })
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Post()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Create a new room' })
  @ApiResponse({
    status: 201,
    description: 'Room created successfully',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'number', example: 1 },
        name: { type: 'string', example: 'Standard Room 101' },
        description: { type: 'string', example: 'Comfortable room with city view' },
        capacity: { type: 'number', example: 2 },
        price_per_night: { type: 'number', example: 1800.45 },
        image_url: { type: 'string', example: '/images/room1.jpg' },
        is_active: { type: 'boolean', example: false },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request',
    schema: errorSchema('VALIDATION_ERROR', 'Validation failed'),
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
    schema: errorSchema('UNAUTHORIZED', 'Missing or invalid authentication token'),
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin only',
    schema: errorSchema('FORBIDDEN', 'Forbidden resource'),
  })
  @ApiResponse({
    status: 409,
    description: 'Room already exists',
    schema: errorSchema('CONFLICT', 'Room already exists'),
  })
  @ApiResponse({
    status: 429,
    description: 'Too Many Requests',
    schema: errorSchema('RATE_LIMIT_EXCEEDED', 'Too many requests. Please try again later.'),
  })
  async create(@Body() createRoomDto: CreateRoomDto) {
    try {
      return await this.roomsService.create(createRoomDto);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Room already exists');
      }
      throw error;
    }
  }

  @UseInterceptors(CacheInterceptor)
  @CacheTTL(5000) // Cache for 5 seconds
  @Get()
  @ApiOperation({ summary: 'Retrieve all rooms' })
  @ApiResponse({
    status: 200,
    description: 'List of all rooms',
    schema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'number', example: 41 },
              name: { type: 'string', example: 'Standard Room 141' },
              description: { type: 'string', example: 'Comfortable room with city view' },
              capacity: { type: 'number', example: 2 },
              price_per_night: { type: 'number', example: 1800.45 },
              image_url: { type: 'string', example: '/images/room41.jpg' },
              is_active: { type: 'boolean', example: false },
            },
          },
        },
        total: { type: 'number', example: 123 },
        limit: { type: 'number', example: 20 },
        offset: { type: 'number', example: 40 },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
    schema: errorSchema('UNAUTHORIZED', 'Missing or invalid authentication token'),
  })
  @ApiResponse({
    status: 429,
    description: 'Too Many Requests',
    schema: errorSchema('RATE_LIMIT_EXCEEDED', 'Too many requests. Please try again later.'),
  })
  findAll( @Query() query: PaginationQueryDto ) {
    return this.roomsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Retrieve a specific room by ID' })
  @ApiParam({ name: 'id', description: 'Room ID', type: Number })
  @ApiResponse({
    status: 200,
    description: 'Room details',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'number', example: 1 },
        name: { type: 'string', example: 'Standard Room 101' },
        description: { type: 'string', example: 'Comfortable room with city view' },
        capacity: { type: 'number', example: 2 },
        price_per_night: { type: 'number', example: 1800.45 },
        image_url: { type: 'string', example: '/images/room1.jpg' },
        is_active: { type: 'boolean', example: false },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request',
    schema: errorSchema('VALIDATION_ERROR', 'Invalid input'),
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
    schema: errorSchema('UNAUTHORIZED', 'Missing or invalid authentication token'),
  })
  @ApiResponse({
    status: 404,
    description: 'Room not found',
    schema: errorSchema('NOT_FOUND', 'Room not found'),
  })
  @ApiResponse({
    status: 429,
    description: 'Too Many Requests',
    schema: errorSchema('RATE_LIMIT_EXCEEDED', 'Too many requests. Please try again later.'),
  })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const room = await this.roomsService.findOne(id);
    if (!room) {
      throw new NotFoundException(`Room ${id} not found`);
    }
    return room;
  }

  @Patch(':id/disable')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Disable a room' })
  @ApiParam({ name: 'id', description: 'Room ID', type: Number })
  @ApiResponse({
    status: 200,
    description: 'Room disabled successfully',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'number', example: 1 },
        is_active: { type: 'boolean', example: false },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request',
    schema: errorSchema('VALIDATION_ERROR', 'Invalid input'),
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
    schema: errorSchema('UNAUTHORIZED', 'Missing or invalid authentication token'),
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin only',
    schema: errorSchema('FORBIDDEN', 'Forbidden'),
  })
  @ApiResponse({
    status: 404,
    description: 'Room not found',
    schema: errorSchema('NOT_FOUND', 'Room not found'),
  })
  @ApiResponse({
    status: 429,
    description: 'Too Many Requests',
    schema: errorSchema('RATE_LIMIT_EXCEEDED', 'Too many requests. Please try again later.'),
  })
  async disable(@Param('id', ParseIntPipe) id: number) {
    try {
      return await this.roomsService.disable(id);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException(`Room ${id} not found`);
      }
      throw error;
    }
  }

  @Patch(':id/enable')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Enable a room' })
  @ApiParam({ name: 'id', description: 'Room ID', type: Number })
  @ApiResponse({
    status: 200,
    description: 'Room enabled successfully',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'number', example: 1 },
        is_active: { type: 'boolean', example: true },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request',
    schema: errorSchema('VALIDATION_ERROR', 'Invalid input'),
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
    schema: errorSchema('UNAUTHORIZED', 'Missing or invalid authentication token'),
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin only',
    schema: errorSchema('FORBIDDEN', 'Forbidden'),
  })
  @ApiResponse({
    status: 404,
    description: 'Room not found',
    schema: errorSchema('NOT_FOUND', 'Room not found'),
  })
  @ApiResponse({
    status: 429,
    description: 'Too Many Requests',
    schema: errorSchema('RATE_LIMIT_EXCEEDED', 'Too many requests. Please try again later.'),
  })
  async enable(@Param('id', ParseIntPipe) id: number) {
    try {
      return await this.roomsService.enable(id);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException(`Room ${id} not found`);
      }
      throw error;
    }
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Update a room' })
  @ApiParam({ name: 'id', description: 'Room ID', type: Number })
  @ApiResponse({
    status: 200,
    description: 'Room updated successfully',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'number', example: 1 },
        name: { type: 'string', example: 'Standard Room 101' },
        description: { type: 'string', example: 'Comfortable room with city view' },
        capacity: { type: 'number', example: 2 },
        price_per_night: { type: 'number', example: 1800.45 },
        image_url: { type: 'string', example: '/images/room1.jpg' },
        is_active: { type: 'boolean', example: false },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request',
    schema: errorSchema('VALIDATION_ERROR', 'Invalid input'),
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
    schema: errorSchema('UNAUTHORIZED', 'Missing or invalid authentication token'),
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin only',
    schema: errorSchema('FORBIDDEN', 'Forbidden'),
  })
  @ApiResponse({
    status: 404,
    description: 'Room not found',
    schema: errorSchema('NOT_FOUND', 'Room not found'),
  })
  @ApiResponse({
    status: 429,
    description: 'Too Many Requests',
    schema: errorSchema('RATE_LIMIT_EXCEEDED', 'Too many requests. Please try again later.'),
  })
  async update(@Param('id', ParseIntPipe) id: number, @Body() updateRoomDto: UpdateRoomDto) {
    try {
      return await this.roomsService.update(id, updateRoomDto);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException(`Room ${id} not found`);
      } else if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Room name already exists');
      }
      throw error;
    }
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete a room' })
  @ApiParam({ name: 'id', description: 'Room ID', type: Number })
  @ApiResponse({
    status: 200,
    description: 'Room deleted successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request',
    schema: errorSchema('VALIDATION_ERROR', 'Invalid input'),
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
    schema: errorSchema('UNAUTHORIZED', 'Missing or invalid authentication token'),
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin only',
    schema: errorSchema('FORBIDDEN', 'Forbidden'),
  })
  @ApiResponse({
    status: 404,
    description: 'Room not found',
    schema: errorSchema('NOT_FOUND', 'Room not found'),
  })
  @ApiResponse({
    status: 429,
    description: 'Too Many Requests',
    schema: errorSchema('RATE_LIMIT_EXCEEDED', 'Too many requests. Please try again later.'),
  })
  async remove(@Param('id', ParseIntPipe) id: number) {
    try {
      await this.roomsService.remove(id);
      return { success: true };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException(`Room ${id} not found`);
      }
      throw error;
    }
  }
}
