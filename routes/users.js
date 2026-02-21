import { Router } from 'express';
import accountController from '../controllers/users.js';
import uploader from '../middlewares/upload.js';
import ensureAuth from '../middlewares/authMiddlewere.js';
import validate from '../middlewares/validation.js';
import userSchema from '../schemas/user.schema.js';

const accountRouter = Router();

const uploadAccountAsset = uploader('users');

accountRouter.post(
  '/register',
  uploadAccountAsset.single('profilePicture'),
  validate(userSchema.registration),
  accountController.registration
);

accountRouter.post(
  '/login',
  validate(userSchema.login),
  accountController.login
);

accountRouter.get(
  '/profile',
  ensureAuth,
  accountController.profile
);

accountRouter.post(
  '/profile-picture',
  ensureAuth,
  uploadAccountAsset.single('profilePicture'),
  accountController.uploadProfilePicture
);

accountRouter.post(
  '/forgot-password',
  validate(userSchema.forgotPassword),
  accountController.forgotPassword
);

accountRouter.post(
  '/reset-password',
  validate(userSchema.resetPassword),
  accountController.resetPassword
);

export default accountRouter;