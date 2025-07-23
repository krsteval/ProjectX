import {
  HttpStatus,
  Injectable,
  NotFoundException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import ms from 'ms';
import crypto from 'crypto';
import { randomStringGenerator } from '@nestjs/common/utils/random-string-generator.util';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { AuthEmailLoginDto } from './dto/auth-email-login.dto';
import { AuthUpdateDto } from './dto/auth-update.dto';
import { AuthProvidersEnum } from './auth-providers.enum';
import { SocialInterface } from '../social/interfaces/social.interface';
import { AuthRegisterLoginDto } from './dto/auth-register-login.dto';
import { NullableType } from '../utils/types/nullable.type';
import { LoginResponseType } from './types/login-response.type';
import { ConfigService } from '@nestjs/config';
import { JwtRefreshPayloadType } from './strategies/types/jwt-refresh-payload.type';
import { JwtPayloadType } from './strategies/types/jwt-payload.type';
import { UsersService } from '../users/users.service';
import { AllConfigType } from '../config/config.type';
import { MailService } from '../mail/mail.service';
import { RoleEnum } from '../roles/roles.enum';
import { Session } from '../session/domain/session';
import { SessionService } from '../session/session.service';
import { StatusEnum } from '../statuses/statuses.enum';
import { User } from '../users/domain/user';
import { ProductItem } from '../products/domain/product-item.model';
import { CreateProductBagDto } from './dto/create-product-bag.dto';
import { ProductService } from '../products/product.service';
import { Types } from 'mongoose';
import { BrandsService } from '../v2/brands/brands.service';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private usersService: UsersService,
    private sessionService: SessionService,
    private mailService: MailService,
    private configService: ConfigService<AllConfigType>,
    private readonly productService: ProductService,
    private readonly brandsService: BrandsService,
  ) {}

  async validateLogin(loginDto: AuthEmailLoginDto): Promise<LoginResponseType> {
    const user = await this.usersService.findOne({
      email: loginDto.email,
    });

    if (!user) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'Email not found. Try with new one!',
      });
    }

    if (user.provider !== AuthProvidersEnum.email) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        errors: `needLoginViaProvider:${user.provider}`,
      });
    }

    if (!user.password) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'Incorrect password',
      });
    }

    const isValidPassword = await bcrypt.compare(
      loginDto.password,
      user.password,
    );

    if (!isValidPassword) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'Invalid password, please try again.',
      });
    }

    const hash = crypto
      .createHash('sha256')
      .update(randomStringGenerator())
      .digest('hex');

    const session = await this.sessionService.create({
      user,
      hash,
    });

    // update last login
    user.lastLogin = new Date();
    // update user
    await this.usersService.update(user.id, { ...user, photo: null });

    const brandIds = user.favoriteBrands?.map((x) => x.brandId);
    if (brandIds && brandIds.length > 0) {
      const favoriteBrands = await this.brandsService.findAllByIds(brandIds);
      user.favoriteBrands = favoriteBrands.data.map((b) => b.toJSON());
    } else {
      user.favoriteBrands = [];
    }

    const { token, refreshToken, tokenExpires } = await this.getTokensData({
      id: user.id,
      role: user.role,
      sessionId: session.id,
      hash,
    });

    return {
      refreshToken,
      token,
      tokenExpires,
      user,
    };
  }

  async validateSocialLogin(
    authProvider: string,
    socialData: SocialInterface,
  ): Promise<LoginResponseType> {
    let user: NullableType<User> = null;
    const socialEmail = socialData.email?.toLowerCase();
    let userByEmail: NullableType<User> = null;

    if (socialEmail) {
      userByEmail = await this.usersService.findOne({
        email: socialEmail,
      });
    }

    if (socialData.id) {
      user = await this.usersService.findOne({
        socialId: socialData.id,
        provider: authProvider,
      });
    }

    if (user) {
      if (socialEmail && !userByEmail) {
        user.email = socialEmail;
      }
      await this.usersService.update(user.id, user);
    } else if (userByEmail) {
      user = userByEmail;
    } else if (socialData.id) {
      const role = {
        id: RoleEnum.user,
      };
      const status = {
        id: StatusEnum.active,
      };

      user = await this.usersService.create({
        email: socialEmail ?? null,
        firstName: socialData.firstName ?? null,
        lastName: socialData.lastName ?? null,
        socialId: socialData.id,
        provider: authProvider,
        role,
        status,
      });

      user = await this.usersService.findOne({
        id: user?.id,
      });
    }

    if (!user) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'User not found',
      });
    }

    const hash = crypto
      .createHash('sha256')
      .update(randomStringGenerator())
      .digest('hex');

    const session = await this.sessionService.create({
      user,
      hash,
    });

    const {
      token: jwtToken,
      refreshToken,
      tokenExpires,
    } = await this.getTokensData({
      id: user.id,
      role: user.role,
      sessionId: session.id,
      hash,
    });

    return {
      refreshToken,
      token: jwtToken,
      tokenExpires,
      user,
    };
  }

  async register(dto: AuthRegisterLoginDto): Promise<void> {
    const user = await this.usersService.create({
      ...dto,
      email: dto.email,
      role: {
        id: RoleEnum.user,
      },
      status: {
        id: StatusEnum.inactive,
      },
    });

    const hash = await this.jwtService.signAsync(
      {
        confirmEmailUserId: user.id,
      },
      {
        secret: this.configService.getOrThrow('auth.confirmEmailSecret', {
          infer: true,
        }),
        expiresIn: this.configService.getOrThrow('auth.confirmEmailExpires', {
          infer: true,
        }),
      },
    );

    await this.mailService.userSignUp({
      to: dto.email,
      data: {
        hash,
      },
    });
  }

  async confirmEmail(hash: string): Promise<void> {
    let userId: User['id'];

    try {
      const jwtData = await this.jwtService.verifyAsync<{
        confirmEmailUserId: User['id'];
      }>(hash, {
        secret: this.configService.getOrThrow('auth.confirmEmailSecret', {
          infer: true,
        }),
      });

      userId = jwtData.confirmEmailUserId;
    } catch {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'Invalid hash',
      });
    }

    const user = await this.usersService.findOne({
      id: userId,
    });

    if (!user || user?.status?.id !== StatusEnum.inactive) {
      throw new NotFoundException({
        status: HttpStatus.NOT_FOUND,
        error: `User not found. Try with new one!`,
      });
    }

    user.status = {
      id: StatusEnum.active,
    };

    await this.usersService.update(user.id, user);
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.usersService.findOne({
      email,
    });

    if (!user) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'Email already exist. Try with new one!',
      });
    }

    const tokenExpiresIn = this.configService.getOrThrow('auth.forgotExpires', {
      infer: true,
    });

    const tokenExpires = Date.now() + ms(tokenExpiresIn);

    const hash = await this.jwtService.signAsync(
      {
        forgotUserId: user.id,
      },
      {
        secret: this.configService.getOrThrow('auth.forgotSecret', {
          infer: true,
        }),
        expiresIn: tokenExpiresIn,
      },
    );

    await this.mailService
      .forgotPassword({
        to: email,
        data: {
          hash,
          tokenExpires,
        },
      })
      .catch((err) => {
        throw new UnprocessableEntityException({
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          errors: err.toString(),
        });
      });
  }

  async resetPassword(hash: string, password: string): Promise<void> {
    let userId: User['id'];

    try {
      const jwtData = await this.jwtService.verifyAsync<{
        forgotUserId: User['id'];
      }>(hash, {
        secret: this.configService.getOrThrow('auth.forgotSecret', {
          infer: true,
        }),
      });

      userId = jwtData.forgotUserId;
    } catch {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'Invalid hash',
      });
    }

    const user = await this.usersService.findOne({
      id: userId,
    });

    if (!user) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'Not found. Try with new one!',
      });
    }

    user.password = password;

    await this.sessionService.softDelete({
      user: {
        id: user.id,
      },
    });

    await this.usersService.update(user.id, user);
  }

  /**
   * @description get current user details after login
   * @param userJwtPayload token
   */
  async me(userJwtPayload: JwtPayloadType): Promise<NullableType<User>> {
    const user = await this.usersService.findOne({
      id: userJwtPayload.id,
    });
    if (user) {
      const brandIds = user?.favoriteBrands?.map((x) => x.brandId);
      if (brandIds && brandIds.length > 0) {
        const favoriteBrands = await this.brandsService.findAllByIds(brandIds);
        user.favoriteBrands = favoriteBrands.data.map((b) => b.toJSON());
      } else {
        user.favoriteBrands = [];
      }
    }
    return user;
  }

  async getUserBag(
    userJwtPayload: JwtPayloadType,
  ): Promise<NullableType<ProductItem[]>> {
    const currentUser = await this.usersService.findOne({
      id: userJwtPayload.id,
    });

    if (!currentUser) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'User not found. Try with new one!',
      });
    }
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    return this.userBagsFormated(currentUser.productBag);
  }

  async addBagItem(
    userJwtPayload: JwtPayloadType,
    createProductBag: CreateProductBagDto,
  ): Promise<NullableType<ProductItem[]>> {
    const currentUser = await this.usersService.findOne({
      id: userJwtPayload.id,
    });

    if (!currentUser) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'User not found. Try with new one!',
      });
    }
    const currentProduct = await this.productService.findOne({
      id: createProductBag.id,
    });

    // check if product ID exist
    if (!currentProduct) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'Product not found.',
      });
    }
    // check required params
    if (
      !createProductBag ||
      !createProductBag.id ||
      !createProductBag.selectedSize ||
      createProductBag.selectedSize.length === 0 ||
      createProductBag.selectedSize.length > 1
    ) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'Required params are missing',
      });
    }
    // check the expiration date
    if (new Date(currentProduct.dateOfExpiration) < new Date()) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: `Date of Product expired! (${currentProduct.dateOfExpiration}) Try with new one!`,
      });
    }

    // CUSTOM BUCKET ID
    const customBucketId = new Types.ObjectId().toString();
    createProductBag.selectedSize[0].bucketItemId = customBucketId;
    currentProduct.bucketItemId = customBucketId;
    if (!currentProduct.selectedSize) {
      currentProduct.selectedSize = [];
    }
    currentProduct.selectedSize.push(createProductBag.selectedSize[0]);
    // initiated empty array
    if (!currentUser.productBag) {
      currentUser.productBag = [];
    }
    currentUser.productBag.push(currentProduct);

    await this.usersService.update(userJwtPayload.id, currentUser);

    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    return this.userBagsFormated(currentUser.productBag);
  }

  async updateBagItem(
    userJwtPayload: JwtPayloadType,
    createProductBag: CreateProductBagDto,
  ): Promise<NullableType<ProductItem[]>> {
    if (
      !createProductBag.bucketItemId ||
      createProductBag.bucketItemId.length < 24
    ) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'Product bucketId not exist',
      });
    }
    const currentUser = await this.usersService.findOne({
      id: userJwtPayload.id,
    });

    if (!currentUser) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'User not found. Try with new one!',
      });
    }

    const currentProduct = await this.productService.findOne({
      id: createProductBag.id,
    });
    // check if product ID exist
    if (!currentProduct) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'Product not found.',
      });
    }

    // check required params
    if (
      !createProductBag ||
      !createProductBag.id ||
      !createProductBag.selectedSize ||
      createProductBag.selectedSize.length === 0 ||
      createProductBag.selectedSize.length > 1
    ) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'Required params are missing',
      });
    }
    if (currentUser.productBag) {
      for (let i = 0; i < currentUser.productBag?.length; i++) {
        if (
          currentUser.productBag[i].bucketItemId ===
            createProductBag.bucketItemId &&
          !(
            currentUser.productBag[i].selectedSize === null ||
            currentUser.productBag[i].selectedSize === undefined
          )
        ) {
          for (
            let j = 0;
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-expect-error
            j < currentUser.productBag[i].selectedSize?.length;
            j++
          ) {
            if (
              // eslint-disable-next-line @typescript-eslint/ban-ts-comment
              // @ts-expect-error
              currentUser.productBag[i].selectedSize[j].bucketItemId ===
              createProductBag.bucketItemId
            ) {
              // eslint-disable-next-line @typescript-eslint/ban-ts-comment
              // @ts-expect-error
              currentUser.productBag[i].selectedSize[j].size =
                createProductBag.selectedSize[0].size;
              // eslint-disable-next-line @typescript-eslint/ban-ts-comment
              // @ts-expect-error
              currentUser.productBag[i].selectedSize[j].available =
                createProductBag.selectedSize[0].available;
              break;
            }
          }

          break;
        }
      }
    }
    await this.usersService.update(userJwtPayload.id, currentUser);
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    return this.userBagsFormated(currentUser.productBag);
  }

  async removeBagItem(
    userJwtPayload: JwtPayloadType,
    bucketId: string,
  ): Promise<NullableType<ProductItem[]>> {
    const currentUser = await this.usersService.findOne({
      id: userJwtPayload.id,
    });
    if (!bucketId || bucketId.length < 24) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'Product bucketId not exist',
      });
    }
    if (!currentUser) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'User not found. Try with new one!',
      });
    }
    // remove item from bucket
    if (currentUser.productBag) {
      // easy way to filter items
      currentUser.productBag = currentUser.productBag.filter(
        (item) => item?.bucketItemId !== bucketId,
      );
    }
    await this.usersService.update(userJwtPayload.id, currentUser);

    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    return this.userBagsFormated(currentUser.productBag);
  }

  /**
   *
   * @param productBag
   * @description format products to user bag products formated with expiration date
   */
  private userBagsFormated(productBag: ProductItem[]): ProductItem[] {
    const bags: ProductItem[] = [];
    if (productBag) {
      for (let i = 0; i < productBag?.length; i++) {
        if (new Date(productBag[i].dateOfExpiration) > new Date()) {
          // const photo = new FileSchemaClass();
          // // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // // @ts-expect-error
          // photo._id = productBag[i].photo.id;
          // // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // // @ts-expect-error
          // photo.path = productBag[i].photo.path;
          //
          // productBag[i].photo = FileMapper.toDomain(photo);

          bags.push(productBag[i]);
        }
      }
    }
    return bags;
  }

  async update(
    userJwtPayload: JwtPayloadType,
    userDto: AuthUpdateDto,
  ): Promise<NullableType<User>> {
    if (userDto.password) {
      if (!userDto.oldPassword) {
        throw new UnprocessableEntityException({
          status: HttpStatus.UNPROCESSABLE_ENTITY,
          message: 'Missing old password',
        });
      }

      const currentUser = await this.usersService.findOne({
        id: userJwtPayload.id,
      });

      if (!currentUser) {
        throw new UnprocessableEntityException({
          status: HttpStatus.UNPROCESSABLE_ENTITY,
          message: 'User not found. Try with new one!',
        });
      }

      if (!currentUser.password) {
        throw new UnprocessableEntityException({
          status: HttpStatus.UNPROCESSABLE_ENTITY,
          message: 'Incorrect old password. Try with new one!',
        });
      }

      const isValidOldPassword = await bcrypt.compare(
        userDto.oldPassword,
        currentUser.password,
      );

      if (!isValidOldPassword) {
        throw new UnprocessableEntityException({
          status: HttpStatus.UNPROCESSABLE_ENTITY,
          message: 'Incorrect old password. Try with new one!',
        });
      } else {
        await this.sessionService.softDelete({
          user: {
            id: currentUser.id,
          },
          excludeId: userJwtPayload.sessionId,
        });
      }
    }

    if (userDto.dateOfBirthday) {
      userDto.dateOfBirthday = new Date(userDto.dateOfBirthday);
    }
    await this.usersService.update(userJwtPayload.id, userDto);

    return this.usersService.findOne({
      id: userJwtPayload.id,
    });
  }

  async refreshToken(
    data: Pick<JwtRefreshPayloadType, 'sessionId' | 'hash'>,
  ): Promise<Omit<LoginResponseType, 'user'>> {
    const session = await this.sessionService.findOne({
      id: data.sessionId,
    });

    if (!session) {
      throw new UnauthorizedException();
    }

    if (session.hash !== data.hash) {
      throw new UnauthorizedException();
    }

    const hash = crypto
      .createHash('sha256')
      .update(randomStringGenerator())
      .digest('hex');

    const user = await this.usersService.findOne({
      id: session.user.id,
    });

    if (!user?.role) {
      throw new UnauthorizedException();
    }

    await this.sessionService.update(session.id, {
      hash,
    });

    const { token, refreshToken, tokenExpires } = await this.getTokensData({
      id: session.user.id,
      role: {
        id: user.role.id,
      },
      sessionId: session.id,
      hash,
    });

    return {
      token,
      refreshToken,
      tokenExpires,
    };
  }

  async softDelete(user: User): Promise<void> {
    await this.usersService.softDelete(user.id);
  }

  async logout(data: Pick<JwtRefreshPayloadType, 'sessionId'>) {
    return this.sessionService.softDelete({
      id: data.sessionId,
    });
  }

  private async getTokensData(data: {
    id: User['id'];
    role: User['role'];
    sessionId: Session['id'];
    hash: Session['hash'];
  }) {
    const tokenExpiresIn = this.configService.getOrThrow('auth.expires', {
      infer: true,
    });

    const tokenExpires = Date.now() + ms(tokenExpiresIn);

    const [token, refreshToken] = await Promise.all([
      await this.jwtService.signAsync(
        {
          id: data.id,
          role: data.role,
          sessionId: data.sessionId,
        },
        {
          secret: this.configService.getOrThrow('auth.secret', { infer: true }),
          expiresIn: tokenExpiresIn,
        },
      ),
      await this.jwtService.signAsync(
        {
          sessionId: data.sessionId,
          hash: data.hash,
        },
        {
          secret: this.configService.getOrThrow('auth.refreshSecret', {
            infer: true,
          }),
          expiresIn: this.configService.getOrThrow('auth.refreshExpires', {
            infer: true,
          }),
        },
      ),
    ]);

    return {
      token,
      refreshToken,
      tokenExpires,
    };
  }
}
