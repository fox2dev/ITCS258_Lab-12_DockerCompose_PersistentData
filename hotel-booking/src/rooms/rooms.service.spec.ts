import { Test, TestingModule } from '@nestjs/testing';
import { RoomsService } from './rooms.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

const mockPrismaService = {
  rooms: {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  },
};

describe('RoomsService', () => {
  let service: RoomsService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RoomsService,
        { provide: PrismaService, useValue: mockPrismaService},
      ],
    }).compile();

    service = module.get<RoomsService>(RoomsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // Test Suite for creating a room
  // Verifies:
  // 1. Success: Calls Prisma with the correct data structure.
  // 2. Failure: Throws an error if the room name already exists (simulated rejection).
  describe('create', () => {
    const dto: CreateRoomDto = {
      name: 'Standard Room',
      description: 'Comfortable room with city view',
      capacity: 2,
      price_per_night: 1800.45,
      image_url: '/images/room1.jpg',
      is_active: false,
    };

    it('should create a room', async () => {
      const result = { id: 1, ...dto };
      mockPrismaService.rooms.create.mockResolvedValue(result);

      expect(await service.create(dto)).toEqual(result);
      expect(prisma.rooms.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: dto.name,
          description: dto.description,
          capacity: dto.capacity,
          price_per_night: dto.price_per_night,
          image_url: dto.image_url,
          is_active: dto.is_active,
        }),
      });
    });

    it('should throw if room name already exists', async () => {
      const error = new Prisma.PrismaClientKnownRequestError(
        'Unique constraint failed on the fields: (`name`)',
        {
          code: 'P2002',
          clientVersion: '7.10.0',
          meta: { target: ['name'] },
        },
      );

      mockPrismaService.rooms.create.mockRejectedValue(error);

      await expect(service.create(dto)).rejects.toBe(error);
      expect(prisma.rooms.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: dto.name,
        }),
      });
    });
  });

  // Test Suite for retrieving all rooms
  // Verifies that the service simply delegates to prisma.rooms.findMany.
  describe('findAll', () => {
    it('should return an array of room', async () => {
      const result = [{ id: 1, name: 'Standard Room 101' }];
      mockPrismaService.rooms.findMany.mockResolvedValue(result);
      
      expect((await service.findAll()).items).toBe(result);
      expect(prisma.rooms.findMany).toHaveBeenCalled();
    });
  });
  
  // Test Suite for retrieving a single room
  // Verifies:
  // 1. Success: Returns the room when found.
  // 2. Failure: Returns null when the ID does not exist.
  describe('findOne', () => {
    it('should return a single room', async () => {
      const result = { id: 1, name: 'Standard Room 101' };
      mockPrismaService.rooms.findUnique.mockResolvedValue(result);

      expect(await service.findOne(1)).toBe(result);
      expect(prisma.rooms.findUnique).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('should return null if room not found', async () => {
      mockPrismaService.rooms.findUnique.mockResolvedValue(null);

      expect(await service.findOne(999)).toBeNull();
      expect(prisma.rooms.findUnique).toHaveBeenCalledWith({ where: { id: 999 } });
    });
  });

  // Test Suite for updating a room
  // Verifies:
  // 1. Success: Calls prisma.update with correct ID and data.
  // 2. Failure: Throws an error if the record is not found (simulated rejection).
  // 3. Failure: Throws an error if the room name already exists (simulated rejection).
  describe('update', () => {
    const dto: UpdateRoomDto = { name: 'Deluxe Room 101' };

    it('should update a room', async () => {
      const result = { id: 1, name: 'Deluxe Room 101' };
      mockPrismaService.rooms.update.mockResolvedValue(result);

      expect(await service.update(1, dto)).toBe(result);
      expect(prisma.rooms.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: expect.objectContaining({ name: dto.name }),
      });
    });
    it('should throw if room not found', async () => {
      const error = new Prisma.PrismaClientKnownRequestError(
        'Record to update not found',
        {
          code: 'P2025',
          clientVersion: '7.10.0',
        },
      );

      mockPrismaService.rooms.update.mockRejectedValue(error);

      await expect(service.update(999, dto)).rejects.toBe(error);
      expect(prisma.rooms.update).toHaveBeenCalledWith({
        where: { id: 999 },
        data: expect.objectContaining({ 
          name: dto.name 
        }),
      });
    });

    it('should throw if room name already exists', async () => {
      const error = new Prisma.PrismaClientKnownRequestError(
        'Unique constraint failed on the fields: (`name`)',
        {
          code: 'P2002',
          clientVersion: '7.10.0',
          meta: { target: ['name'] },
        },
      );

      mockPrismaService.rooms.update.mockRejectedValue(error);

      await expect(service.update(1, dto)).rejects.toBe(error);
      expect(prisma.rooms.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: expect.objectContaining({ 
          name: dto.name 
        }),
      });
    });
  });

  // Test Suite for deleting a room
  // Verifies:
  // 1. Success: Calls prisma.delete with correct ID.
  // 2. Failure: Throws an error if the record is not found (simulated rejection).
  describe('remove', () => {
      it('should delete a room', async () => {
          const result = [{ id: 1, name: 'Standard Room 101' }];
          mockPrismaService.rooms.delete.mockResolvedValue(result);
          
          expect(await service.remove(1)).toBe(result);
          expect(prisma.rooms.delete).toHaveBeenCalledWith({ where: { id: 1 } });
      });
    it('should throw if room not found', async () => {
      const error = new Prisma.PrismaClientKnownRequestError(
        'Record to delete not found',
        {
          code: 'P2025',
          clientVersion: '7.10.0',
        },
      );

      mockPrismaService.rooms.delete.mockRejectedValue(error);
      await expect(service.remove(999)).rejects.toBe(error);
      expect(prisma.rooms.delete).toHaveBeenCalledWith({ where: { id: 999 } });
    });
  });
});
