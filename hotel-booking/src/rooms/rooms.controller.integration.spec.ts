import { Test, TestingModule } from '@nestjs/testing';
import { RoomsController } from './rooms.controller';
import { RoomsService } from './rooms.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { NotFoundException, ExecutionContext } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { Prisma } from '@prisma/client';

// Mock RoomsService
// The controller interacts with this mock instead of the real service/DB.
const mockRoomsService = {
  create: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

describe('RoomsController Integration', () => {
  let controller: RoomsController;
  let service: RoomsService;

  beforeEach(async () => {
    // We override Guards and Interceptors to isolate the controller.
    // 1. JwtAuthGuard & RolesGuard: overridden to allow all requests (return true).
    // 2. CacheInterceptor: overridden to bypass caching logic.
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RoomsController],
      providers: [
        {
          provide: RoomsService,
          useValue: mockRoomsService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .overrideInterceptor(CacheInterceptor)
      .useValue({ intercept: (ctx: ExecutionContext, next: any) => next.handle() })
      .compile();

    controller = module.get<RoomsController>(RoomsController);
    service = module.get<RoomsService>(RoomsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  // Test Suite: CREATE
  // Verifies the controller delegates to service.create and returns the result.
  describe('create', () => {
    it('should call service.create and return the result', async () => {
      const dto: CreateRoomDto = {
        name: 'Standard Room',
        description: 'Comfortable room with city view',
        capacity: 2,
        price_per_night: 1800.45,
        image_url: '/images/room1.jpg',
        is_active: false,
      };
      const result = { id: 1, ...dto };
      mockRoomsService.create.mockResolvedValue(result);

      expect(await controller.create(dto)).toBe(result);
      expect(service.create).toHaveBeenCalledWith(dto);
    });
  });

  describe('findAll', () => {
    it('should call service.findAll and return terms', async () => {
      const result = [{ id: 1, name: 'Standard Room' }];
      const query = {};
      mockRoomsService.findAll.mockResolvedValue(result);

      expect(await controller.findAll(query)).toBe(result);
      expect(service.findAll).toHaveBeenCalled();
    });
  });

  // Test Suite: FIND ONE
  // Verifies:
  // 1. Success: Returns room found by service.
  // 2. Failure: Throws NotFoundException if service returns null.
  describe('findOne', () => {
    it('should call service.findOne and return the room', async () => {
      const result = { id: 1, code: '2024T1' };
      mockRoomsService.findOne.mockResolvedValue(result);

      expect(await controller.findOne(1)).toBe(result);
      expect(service.findOne).toHaveBeenCalledWith(1);
    });

    it('should throw if room not found', async () => {
      const error = new NotFoundException('Room 999 not found');
      mockRoomsService.findOne.mockRejectedValue(error);
      
      await expect(controller.findOne(999)).rejects.toThrow(NotFoundException);
      expect(service.findOne).toHaveBeenCalledWith(999);
    });
  });

  // Test Suite: REMOVE
  // Verifies:
  // 1. Success: Calls service.remove.
  // 2. Failure: Specifically checks that P2025 (Not Found) error from Prisma 
  //    is caught and re-thrown as a NotFoundException by the controller.
  describe('remove', () => {
    it('should call service.remove and return success', async () => {
      mockRoomsService.remove.mockResolvedValue({ id: 1 });
      expect(await controller.remove(1)).toEqual({ success: true });
      expect(service.remove).toHaveBeenCalledWith(1);
    });

    it('should throw NotFoundException if service throws NotFoundException', async () => {
        const error = new Prisma.PrismaClientKnownRequestError(
          'Record to delete not found',
          {
            code: 'P2025',
            clientVersion: '7.10.0',
          },
        );
        mockRoomsService.remove.mockRejectedValue(error);

        await expect(controller.remove(999)).rejects.toThrow(NotFoundException);
    });
  });
});
