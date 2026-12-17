import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ListQueryDto } from '@/common/dtos/list-query.dto';
import { AbuseStatus } from '@/modules/abuse-report/abuse-report.entity';
import { URL_LIST_STATUS } from '@/modules/url/dto/url.dto';
import { UserRole } from '@/modules/user/user.entity';

const trimOrNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

export class AdminUsersQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ enum: ['active', 'inactive'] })
  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: 'active' | 'inactive';
}

export class AdminUpdateUserDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ enum: UserRole })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;
}

export class AdminSetPlanDto {
  @ApiProperty({ example: 'pro' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(20)
  planCode: string;
}

export class AdminLinksQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ enum: URL_LIST_STATUS })
  @IsOptional()
  @IsIn(URL_LIST_STATUS)
  status?: (typeof URL_LIST_STATUS)[number];
}

export class BlockLinkDto {
  @ApiPropertyOptional({ example: 'Phishing confirmado' })
  @Transform(trimOrNull)
  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string | null;
}

export class AdminReportsQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ enum: AbuseStatus })
  @IsOptional()
  @IsEnum(AbuseStatus)
  status?: AbuseStatus;
}

export class ResolveReportDto {
  @ApiProperty({ enum: [AbuseStatus.RESOLVED, AbuseStatus.DISMISSED] })
  @IsIn([AbuseStatus.RESOLVED, AbuseStatus.DISMISSED])
  status: AbuseStatus.RESOLVED | AbuseStatus.DISMISSED;

  @ApiPropertyOptional({ description: 'Bloqueia o link denunciado junto' })
  @IsOptional()
  @IsBoolean()
  blockLink?: boolean;

  @ApiPropertyOptional()
  @Transform(trimOrNull)
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string | null;
}
