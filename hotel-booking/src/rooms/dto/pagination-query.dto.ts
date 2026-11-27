import { IsInt, Min, Max, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Maximum number of rooms to return', example: 10 })
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({ description: 'Number of rooms to skip before returning results', example: 20 })
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  @Min(0)
  offset?: number;
  
  @ApiPropertyOptional({ description: 'Search room names and descriptions', example: 'Standard' })
  @IsString()
  @IsOptional()
  search?: string;
}