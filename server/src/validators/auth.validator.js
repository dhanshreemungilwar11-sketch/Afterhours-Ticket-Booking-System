const { body } = require('express-validator');

// Email: trimmed and lowercased so "Asha@Example.com " and "asha@example.com" are the same account.
const email = () =>
  body('email')
    .exists({ values: 'falsy' })
    .withMessage('Enter your email address.')
    .bail()
    .isString()
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Enter a valid email address, like name@example.com.')
    .isLength({ max: 254 })
    .withMessage('Email is too long.');

const registerRules = [
  body('name')
    .exists({ values: 'falsy' })
    .withMessage('Enter your full name.')
    .bail()
    .isString()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be 2 to 100 characters.'),
  email(),
  // Same rule as the frontend. Max 72 because bcrypt ignores anything after 72 bytes.
  body('password')
    .exists({ values: 'falsy' })
    .withMessage('Choose a password.')
    .bail()
    .isString()
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be 8 to 72 characters.')
    .bail()
    .matches(/[A-Za-z]/)
    .withMessage('Password must include at least one letter.')
    .matches(/\d/)
    .withMessage('Password must include at least one number.'),
];

const loginRules = [email(), body('password').exists({ values: 'falsy' }).withMessage('Enter your password.').bail().isString()];

module.exports = { registerRules, loginRules };
