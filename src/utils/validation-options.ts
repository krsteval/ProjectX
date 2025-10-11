import {
  HttpStatus,
  UnprocessableEntityException,
  ValidationError,
  ValidationPipeOptions,
} from '@nestjs/common';

function generateErrors(errors: ValidationError[]) {
  const collectMessages = (errs: ValidationError[]): string[] => {
    const messages: string[] = [];
    for (const err of errs) {
      if (err.children && err.children.length > 0) {
        messages.push(...collectMessages(err.children));
      }
      if (err.constraints) {
        messages.push(...Object.values(err.constraints));
      }
    }
    return messages;
  };

  return collectMessages(errors).join(', ');
}

const validationOptions: ValidationPipeOptions = {
  transform: true,
  whitelist: true,
  errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
  exceptionFactory: (errors: ValidationError[]) => {
    return new UnprocessableEntityException({
      status: HttpStatus.UNPROCESSABLE_ENTITY,
      message: generateErrors(errors),
    });
  },
};

export default validationOptions;
