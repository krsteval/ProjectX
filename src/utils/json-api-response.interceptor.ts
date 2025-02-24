import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export type ServiceResponseObject<T> = {
  data: T;
};

export type ServiceResponseArray<T> = {
  data: T[];
  total: number;
  page: number;
  limit: number;
};

export type ServiceResponse<T> =
  | ServiceResponseObject<T>
  | ServiceResponseArray<T>;

@Injectable()
export class JsonApiResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map((response: ServiceResponse<any>) => {
        if (!response) return;

        // Check if response is ServiceArrayResponse
        if ('total' in response && Array.isArray(response.data)) {
          return {
            data: response.data.map((item) =>
              item && typeof item.toJSON === 'function' ? item.toJSON() : item,
            ),
            meta: {
              total: response.total,
              page: response.page,
              limit: response.limit,
            },
          };
        }

        return { data: response?.data?.toJSON() };
      }),
    );
  }
}
