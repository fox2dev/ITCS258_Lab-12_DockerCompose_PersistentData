import { Module } from '@nestjs/common';
import { RoomsService } from './rooms.service';
import { RoomsController } from './rooms.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { UsersModule } from '../users/users.module';
import { JwtService } from '@nestjs/jwt';

@Module({
  imports: [PrismaModule, UsersModule],
  controllers: [RoomsController],
  providers: [RoomsService, JwtService],
})
export class RoomsModule {}
