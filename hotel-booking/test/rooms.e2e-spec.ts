import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { CreateRoomDto } from '../src/rooms/dto/create-room.dto';
import { UpdateRoomDto } from '../src/rooms/dto/update-room.dto';

import * as bcrypt from 'bcrypt';
import { PrismaService } from '../src/prisma/prisma.service';
import { Role } from '@prisma/client';

// Mock Redis Store to avoid connectivity issues during tests.
// This ensures we can run E2E tests without needing a separate Redis instance running.
jest.mock('cache-manager-redis-yet', () => ({
  redisStore: () => ({
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
  }),
}));

describe('RoomsController (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let createdRoomId: number;
  let uniqueRoomName: string;

  beforeAll(async () => {
    // Initialize the full NestJS application
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    prisma = app.get<PrismaService>(PrismaService);

    // Seed Admin User
    const username = `test-admin-${Date.now()}`;
    const password = 'password123';
    const hashedPassword = await bcrypt.hash(password, 12);

    // Seed a real Admin User in the Test Database.
    // The RoomsController requires Role.ADMIN for Create/Update/Delete operations.
    // Since we are running against the app, we need a real user in the DB to login with.
    const user = await prisma.users.create({
      data: {
        username,
        password_hash: hashedPassword,
        role: Role.ADMIN,
      },
    });

    // Login using the seeded admin credentials.
    // We capture the JWT access_token to use in Authorization headers for subsequent requests.
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username, password })
      .expect(200);
      
    accessToken = loginResponse.body.access_token;
    uniqueRoomName = `ROOM_${Date.now()}`;
  });

  afterAll(async () => {
    // Cleanup Code
     if (createdRoomId) {
         try {
             await prisma.rooms.delete({ where: { id: createdRoomId }});
         } catch (e) {}
     }
     // Optionally clean up user too
    await prisma.users.deleteMany({ where: { username: { contains: 'test-admin-' } } });
    await app.close();
  });

  // Test Scenario: CREATE Room
  // authenticated as Admin, should return 201 Created and the new room object.
  it('/rooms (POST) - Create Room', async () => {
    const createDto: CreateRoomDto = {
        name: uniqueRoomName,
        description: 'E2E Test Room',
        capacity: 2,
        price_per_night: 150.48,
        image_url: '/images/e2e-room.jpg',
        is_active: true,
    };

    const response = await request(app.getHttpServer())
        .post('/rooms')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(createDto)
        .expect(201);

    expect(response.body).toHaveProperty('id');
    expect(response.body.name).toBe(uniqueRoomName);
    createdRoomId = response.body.id;
  });

  // Failure Scenario: Unauthorized Access
  // Attempt to create a room without an access token and verify (401 Unauthorized) is returned.
  it('/rooms (POST) - Fail Unauthorized', async () => {
      await request(app.getHttpServer())
        .post('/rooms')
        .send({})
        .expect(401);
  });

  // Test Scenario: GET All Rooms
  // Verify (200 OK) that the room we just created exists in the list.
  it('/rooms (GET) - Get All Rooms', async () => {
    const response = await request(app.getHttpServer())
        .get('/rooms')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
    
    expect(Array.isArray(response.body.items)).toBe(true);
    const found = response.body.items.find((r: { id: number; }) => r.id === createdRoomId);
    expect(found).toBeDefined();
  });

  // Test Scenario: GET Room by ID
  // Verify (200 OK) that we can retrieve the room by its ID.
  it('/rooms/:id (GET) - Get Room by ID', async () => {
    const response = await request(app.getHttpServer())
        .get(`/rooms/${createdRoomId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

    expect(response.body.id).toBe(createdRoomId);
  });

  // Test Scenario: UPDATE Room
  // Update the room description and verify (200 OK) the response contains the new description.
  it('/rooms/:id (PATCH) - Update Room', async () => {
      const updateDto: UpdateRoomDto = { description: 'Updated E2E Room' };
      
      const response = await request(app.getHttpServer())
        .patch(`/rooms/${createdRoomId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(updateDto)
        .expect(200);
      
      expect(response.body.description).toBe('Updated E2E Room');
  });

  // Failure Scenario: UPDATE Room - Fail Not Found
  // Attempt to update a non-existent room and verify (404 Not Found) is returned.
  it('/rooms/:id (PATCH) - Update Non-Existent Room', async () => {
      await request(app.getHttpServer())
          .patch('/rooms/999999')
          .set('Authorization', `Bearer ${accessToken}`)
          .send({ description: 'Fail' })
          .expect(404);
  });

  // Test Scenario: DELETE Room
  // 1. Delete the room (200 OK).
  // 2. Verify it's actually gone by trying to GET it again (404 Not Found).
  it('/rooms/:id (DELETE) - Delete Room', async () => {
      await request(app.getHttpServer())
        .delete(`/rooms/${createdRoomId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200); // Controller returns 200 with { success: true }

      // Verify it's gone
      await request(app.getHttpServer())
          .get(`/rooms/${createdRoomId}`)
          .set('Authorization', `Bearer ${accessToken}`)
          .expect(404);
  });
});
