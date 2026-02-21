import path from 'path';
import ejs from 'ejs';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

const { EMAIL: MAIL_LOGIN, EMAIL_PASSWORD: MAIL_SECRET } = process.env;

const mailClient = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: MAIL_LOGIN,
    pass: MAIL_SECRET
  }
});

export const dispatchEmail = async ({
  to,
  subject,
  template,
  templateData = {},
  attachments = [],
  cc,
  bcc
}) => {
  try {
    const resolvedTemplatePath = path.resolve('./views/email', `${template}.ejs`);
    const renderedHtml = await ejs.renderFile(resolvedTemplatePath, templateData);

    const message = {
      from: MAIL_LOGIN,
      to,
      subject,
      html: renderedHtml,
      cc,
      bcc,
      attachments
    };

    const deliveryInfo = await mailClient.sendMail(message);
    return deliveryInfo;
  } catch (exception) {
    throw exception;
  }
};