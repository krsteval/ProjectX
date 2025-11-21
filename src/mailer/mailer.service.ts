import { Injectable } from '@nestjs/common';
import fs from 'node:fs/promises';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import Handlebars, { logger } from 'handlebars';
import { AllConfigType } from 'src/config/config.type';

@Injectable()
export class MailerService {
  private readonly transporter: nodemailer.Transporter;
  constructor(private readonly configService: ConfigService<AllConfigType>) {
    this.transporter = nodemailer.createTransport({
      host: configService.get('mail.host', { infer: true }),
      port: 465,
      // ignoreTLS: configService.get('mail.ignoreTLS', { infer: true }),
      secure: true, // configService.get('mail.secure', { infer: true }),
      // requireTLS: configService.get('mail.requireTLS', { infer: true }),
      auth: {
        user: configService.get('mail.user', { infer: true }),
        pass: configService.get('mail.password', { infer: true }),
      },
    });
  }

  async sendMail({
    templatePath,
    context,
    ...mailOptions
  }: nodemailer.SendMailOptions & {
    templatePath: string;
    context: Record<string, unknown>;
  }): Promise<void> {
    let html: string | undefined;
    if (templatePath) {
      const template = await fs.readFile(templatePath, 'utf-8');
      html = Handlebars.compile(template, {
        strict: true,
      })(context);
    }

    // await this.transporter.sendMail({
    //   ...mailOptions,
    //   from: mailOptions.from
    //     ? mailOptions.from
    //     : `"${this.configService.get('mail.defaultName', {
    //         infer: true,
    //       })}" <${this.configService.get('mail.defaultEmail', {
    //         infer: true,
    //       })}>`,
    //   html: mailOptions.html ? mailOptions.html : html,
    // });
    try {
      await new Promise(async (resolve, reject) => {
        await this.transporter.sendMail(
          {
            ...mailOptions,
            from: mailOptions.from
              ? mailOptions.from
              : `"${this.configService.get('mail.defaultName', {
                  infer: true,
                })}" <${this.configService.get('mail.defaultEmail', {
                  infer: true,
                })}>`,
            html: mailOptions.html ? mailOptions.html : html,
          },
          (err, info) => {
            if (err) {
              console.log(
                '+++++++++ transporter.sendMail ERROR++++++++',
                err.toString(),
              );
              logger.log(
                logger.ERROR,
                '+++++++++ sendMail ++++++++ ' + err.toString(),
              );
              reject(err);
            } else {
              console.log('+++++++++ transporter.sendMail DONE++++++++');
              logger.log(
                logger.DEBUG,
                '+++++++++ transporter.sendMail DONE++++++++',
              );
              resolve(info);
            }
          },
        );
      });
    } catch (e) {
      logger.log(logger.ERROR, ' transporter --> ' + e.toString());
    }
  }
}
