import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, Transporter } from 'nodemailer';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/**
 * Envio de e-mail. Com MAIL_TRANSPORT=console (padrão em dev) o e-mail só vai
 * para o log — o link de redefinição de senha aparece no terminal.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;

  constructor(private readonly config: ConfigService) {
    if (config.get('mail.transport') === 'smtp') {
      const smtp = config.get('mail.smtp');
      this.transporter = createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        auth: smtp.user ? { user: smtp.user, pass: smtp.password } : undefined,
        connectionTimeout: 10_000,
        socketTimeout: 15_000,
      });
    }
  }

  async send(message: MailMessage): Promise<void> {
    if (!this.transporter) {
      this.logger.log(`[e-mail para ${message.to}] ${message.subject}\n${message.text}`);
      return;
    }
    await this.transporter.sendMail({ from: this.config.get('mail.from'), ...message });
  }
}
