'use strict';

class InputError extends Error {
  constructor(code, message, options) {
    super(message, options);
    this.name = 'InputError';
    this.code = code;
  }
}

class UsageError extends InputError {
  constructor(message, args) {
    super('USAGE', message);
    this.name = 'UsageError';
    this.arguments = args;
  }
}

module.exports = { InputError, UsageError };
