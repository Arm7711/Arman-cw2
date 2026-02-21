import fs from 'fs';
import path from 'path';
import { v4 as generateId } from 'uuid';
import md5 from 'md5';
import jwt from 'jsonwebtoken';
import Account from '../models/User.js';

import { sendMail as dispatchMail } from '../services/Mail.js';

const { AUTH_SECRET, JWT_EXPIRES_IN, USER_SECRET } = process.env;

const encodeSecret = (raw) => md5(md5(raw) + USER_SECRET);

const removeTempFile = (uploaded) => {
  if (uploaded && fs.existsSync(uploaded.path)) {
    fs.unlinkSync(uploaded.path);
  }
};

export default {
  async signUp(req, res, next) {
    try {
      const { username: nickname, email: contact, password: secret } = req.body;

      const duplicate = await Account.findOne({ where: { email: contact } });

      if (duplicate) {
        removeTempFile(req.file);
        return res.status(409).json({
          success: false,
          error: 'Email already registered'
        });
      } else {
        const avatarPath = req.file
          ? path.normalize(req.file.path).replace(/\\/g, '/')
          : null;

        const securedPassword = encodeSecret(secret);
        const activationKey = generateId();

        const createdAccount = await Account.create({
          username: nickname,
          email: contact,
          password: securedPassword,
          profilePicture: avatarPath,
          activationToken: activationKey,
          isActive: false
        });

        const activationUrl = `http://localhost:3000/api/auth/activate?token=${activationKey}`;

        await dispatchMail({
          to: contact,
          subject: 'Activate Your Account',
          template: 'activate',
          templateData: {
            username: nickname,
            activationLink: activationUrl
          }
        });

        const safeAccount = await Account.findByPk(createdAccount.id, {
          attributes: { exclude: ['password'] }
        });

        return res.status(201).json({
          success: true,
          message: 'User registered successfully. Check email to activate account.',
          user: safeAccount
        });
      }
    } catch (exception) {
      removeTempFile(req.file);
      next(exception);
    }
  },

  async confirmActivation(req, res, next) {
    try {
      const { token: activationKey } = req.query;

      const account = await Account.findOne({
        where: { activationToken: activationKey }
      });

      if (!account) {
        return res.status(400).json({
          success: false,
          error: 'Invalid activation token'
        });
      } else {
        account.isActive = true;
        account.activationToken = null;

        await account.save();

        return res.status(200).json({
          success: true,
          message: 'Account activated successfully'
        });
      }
    } catch (exception) {
      next(exception);
    }
  },

  async signIn(req, res, next) {
    try {
      const { email: contact, password: secret } = req.body;

      const account = await Account.findOne({ where: { email: contact } });
      const securedPassword = encodeSecret(secret);

      if (!account || account.password !== securedPassword) {
        return res.status(401).json({
          success: false,
          error: 'Invalid credentials'
        });
      } else if (!account.isActive) {
        return res.status(403).json({
          success: false,
          error: 'Activate your account first'
        });
      } else {
        const accessToken = jwt.sign(
          { id: account.id, email: account.email },
          AUTH_SECRET,
          { expiresIn: JWT_EXPIRES_IN }
        );

        const safeAccount = await Account.findByPk(account.id, {
          attributes: { exclude: ['password'] }
        });

        return res.status(200).json({
          success: true,
          message: 'Login successful',
          token: accessToken,
          data: safeAccount
        });
      }
    } catch (exception) {
      next(exception);
    }
  },

  async fetchProfile(req, res, next) {
    try {
      const account = await Account.findByPk(req.userId, {
        attributes: { exclude: ['password'] }
      });

      if (!account) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      } else {
        return res.status(200).json({
          success: true,
          user: account
        });
      }
    } catch (exception) {
      next(exception);
    }
  },

  async requestPasswordReset(req, res, next) {
    try {
      const { email: contact } = req.body;

      const account = await Account.findOne({ where: { email: contact } });

      if (!account) {
        return res.status(200).json({
          success: true,
          message: 'If this email exists, a reset link has been sent.'
        });
      } else {
        const resetKey = jwt.sign(
          { id: account.id, email: account.email },
          AUTH_SECRET,
          { expiresIn: '1h' }
        );

        account.resetToken = resetKey;
        account.resetTokenExp = Date.now() + 3600000;

        await account.save();

        const resetUrl = `http://localhost:3000/api/auth/reset-password?token=${resetKey}`;

        await dispatchMail({
          to: contact,
          subject: 'Password Reset Request',
          template: 'reset-password',
          templateData: {
            username: account.username,
            resetLink: resetUrl
          }
        });

        return res.status(200).json({
          success: true,
          message: 'If this email exists, a reset link has been sent.'
        });
      }
    } catch (exception) {
      next(exception);
    }
  },

  async applyPasswordReset(req, res, next) {
    try {
      const { token: resetKey } = req.query;
      const { newPassword: freshSecret, confirmPassword: confirmSecret } = req.body;

      if (freshSecret !== confirmSecret) {
        return res.status(400).json({
          success: false,
          error: 'Passwords do not match'
        });
      } else {
        const account = await Account.findOne({
          where: { resetToken: resetKey }
        });

        if (!account || !account.resetTokenExp || account.resetTokenExp < Date.now()) {
          return res.status(400).json({
            success: false,
            error: 'Invalid or expired token'
          });
        } else {
          account.password = encodeSecret(freshSecret);
          account.resetToken = null;
          account.resetTokenExp = null;

          await account.save();

          return res.status(200).json({
            success: true,
            message: 'Password has been reset successfully'
          });
        }
      }
    } catch (exception) {
      next(exception);
    }
  },

  async changeAvatar(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: 'No file uploaded'
        });
      } else {
        const account = await Account.findByPk(req.userId);

        if (!account) {
          return res.status(404).json({
            success: false,
            error: 'User not found'
          });
        } else {
          if (account.profilePicture) {
            try {
              fs.unlinkSync(account.profilePicture);
            } catch (_) {}
          }

          const normalizedPath = path.normalize(req.file.path).replace(/\\/g, '/');

          account.profilePicture = normalizedPath;

          await account.save();

          return res.status(200).json({
            success: true,
            message: 'Profile picture updated',
            data: { profilePicture: account.profilePicture }
          });
        }
      }
    } catch (exception) {
      next(exception);
    }
  }
};