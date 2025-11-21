import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { I18nContext } from 'nestjs-i18n';
import { MailData } from './interfaces/mail-data.interface';
import { AllConfigType } from 'src/config/config.type';
import { MaybeType } from '../utils/types/maybe.type';
import { MailerService } from '../mailer/mailer.service';
import path from 'path';
import { logger } from 'handlebars';

@Injectable()
export class MailService {
  constructor(
    private readonly mailerService: MailerService,
    private readonly configService: ConfigService<AllConfigType>,
  ) {}

  async userSignUp(mailData: MailData<{ hash: string }>): Promise<void> {
    const i18n = I18nContext.current();
    let emailConfirmTitle: MaybeType<string>;
    let text1: MaybeType<string>;
    let text2: MaybeType<string>;
    let text3: MaybeType<string>;

    if (i18n) {
      [emailConfirmTitle, text1, text2, text3] = await Promise.all([
        i18n.t('common.confirmEmail'),
        i18n.t('confirm-email.text1'),
        i18n.t('confirm-email.text2'),
        i18n.t('confirm-email.text3'),
      ]);
    }

    const url = new URL(
      this.configService.getOrThrow('app.frontendDomain', {
        infer: true,
      }) + '/confirm-email',
    );
    url.searchParams.set('hash', mailData.data.hash);

    await this.mailerService.sendMail({
      to: mailData.to,
      subject: emailConfirmTitle,
      text: `${url.toString()} ${emailConfirmTitle}`,
      templatePath: path.join(
        this.configService.getOrThrow('app.workingDirectory', {
          infer: true,
        }),
        'src',
        'mail',
        'mail-templates',
        'activation.hbs',
      ),
      context: {
        title: emailConfirmTitle,
        url: url.toString(),
        actionTitle: emailConfirmTitle,
        app_name: this.configService.get('app.name', { infer: true }),
        text1,
        text2,
        text3,
      },
    });
  }

  async forgotPassword(
    mailData: MailData<{ hash: string; tokenExpires: number }>,
  ): Promise<void> {
    const i18n = I18nContext.current();
    let resetPasswordTitle: MaybeType<string>;
    let text1: MaybeType<string>;
    let text2: MaybeType<string>;
    let text3: MaybeType<string>;
    let text4: MaybeType<string>;

    if (i18n) {
      [resetPasswordTitle, text1, text2, text3, text4] = await Promise.all([
        i18n.t('common.resetPassword'),
        i18n.t('reset-password.text1'),
        i18n.t('reset-password.text2'),
        i18n.t('reset-password.text3'),
        i18n.t('reset-password.text4'),
      ]);
    }

    logger.log(logger.DEBUG, '+++++++++ mailerService ++++++++');
    try {
      const url = new URL(
        this.configService.getOrThrow('app.frontendDomain', {
          infer: true,
        }) + '/password-change',
      );
      console.log('+++++++++ mailerService sendMail ++++++++');
      url.searchParams.set('hash', mailData.data.hash);
      url.searchParams.set('expires', mailData.data.tokenExpires.toString());
      await this.mailerService
        .sendMail({
          to: mailData.to,
          subject: resetPasswordTitle,
          text: `${url.toString()} ${resetPasswordTitle}`,
          templatePath: path.join(
            this.configService.getOrThrow('app.workingDirectory', {
              infer: true,
            }),
            'src',
            'mail',
            'mail-templates',
            'reset-password.hbs',
          ),
          context: {
            title: resetPasswordTitle,
            url: url.toString(),
            actionTitle: resetPasswordTitle,
            app_name: this.configService.get('app.name', {
              infer: true,
            }),
            text1,
            text2,
            text3,
            text4,
          },
        })
        .catch((ex) => {
          console.log('+++++++++ EX ++++++++ ' + ex.toString());
          logger.log(logger.WARN, '+++++++++ EX ++++++++' + ex.toString());
          throw new Error(ex.toString());
        });
    } catch (ex) {
      console.log('+++++++++ EX ++++++++ ' + ex.toString());
      logger.log(logger.WARN, '+++++++++ EX ++++++++' + ex.toString());
      throw new Error(ex.toString());
    }
  }

  async offerPurchase(
    mailData: MailData<{
      productName: string;
      retailPrice: string;
      size: any;
      imageUrl: string;
      description: string;
    }>,
  ): Promise<void> {
    const i18n = I18nContext.current();
    let emailConfirmTitle: MaybeType<string>;
    let text1: MaybeType<string>;
    let text2: MaybeType<string>;
    let text3: MaybeType<string>;
    let text4: MaybeType<string>;

    if (i18n) {
      [emailConfirmTitle, text1, text2, text3] = await Promise.all([
        i18n.t('common.purchaseOffer'),
        mailData.data.size,
        mailData.data.imageUrl,
        mailData.data.description,
        mailData.data.retailPrice,
      ]);
    }
    await this.mailerService.sendMail({
      to: mailData.to,
      subject: 'Purchase offer - ' + mailData.data.productName,
      text: `${mailData.data}`,
      templatePath: path.join(
        this.configService.getOrThrow('app.workingDirectory', {
          infer: true,
        }),
        'src',
        'mail',
        'mail-templates',
        'purchase.hbs',
      ),
      context: {
        title: emailConfirmTitle,
        actionTitle: emailConfirmTitle,
        app_name: mailData.data.productName,
        text1,
        text2,
        text3,
        text4,
      },
    });
  }
}
