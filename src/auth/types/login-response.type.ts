import { User } from '../../users/domain/user';
import { ApiProperty } from '@nestjs/swagger';
import { CreateUserDto } from '../../users/dto/create-user.dto';

export type LoginResponseType = Readonly<{
  token: string;
  refreshToken: string;
  tokenExpires: number;
  user: User;
}>;

export class LoginResponseSwagger {
  @ApiProperty()
  token: string;
  @ApiProperty()
  refreshToken: string;
  @ApiProperty()
  tokenExpires: number;
  @ApiProperty({
    type: () => CreateUserDto,
  })
  user: User;
}
