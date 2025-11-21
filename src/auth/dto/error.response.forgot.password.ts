import { ApiProperty } from '@nestjs/swagger';

class Email {
  @ApiProperty()
  email: string;
}

export class ErrorResponseForgotPassword {
  @ApiProperty()
  status: number;

  @ApiProperty({ type: () => Email })
  message: Email;
}
