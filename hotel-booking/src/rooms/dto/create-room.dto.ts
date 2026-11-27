import { IsBoolean, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateRoomDto {
  @ApiProperty({ example: 'Standard Room 101', description: 'Room name and number' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiPropertyOptional({ example: 'Comfortable room with city view', description: 'Room description', type: String })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 2, description: 'Maximum guests' })
  @IsInt()
  @IsNotEmpty()
  capacity!: number;

  @ApiProperty({ example: 1800.45, description: 'Price per night (2 decimal places)' })
  @IsNumber({maxDecimalPlaces: 2})
  @IsNotEmpty()
  price_per_night!: number;

  @ApiPropertyOptional({ example: '/images/room1.jpg', description: 'Image URL or path' })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  image_url?: string;

  @ApiPropertyOptional({ example: false, default: true, description: 'Availability status' })
  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}
