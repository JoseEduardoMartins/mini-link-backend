import { registerAs } from '@nestjs/config';

export default registerAs('mail', () => ({
  /** `console` só registra o e-mail no log (dev); `smtp` envia de verdade. */
  transport: (process.env.MAIL_TRANSPORT || 'console') as 'console' | 'smtp',
  from: process.env.MAIL_FROM || 'mini-link <no-reply@mini-link.app>',
  smtp: {
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER,
    password: process.env.SMTP_PASSWORD,
  },
}));
