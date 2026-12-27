'use strict';

const SEPARATOR = ' :: ';

function validateId(value, field) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new TypeError(field + ' must be a nonempty string');
  }
  // Whitespace is part of identity. Never trim, case-fold, or normalize.
  return value;
}

class AmbiguousIdentityError extends TypeError {
  constructor(parts, context, options) {
    const location = context ? ' in ' + context.format + ' report' +
      (context.file === undefined ? '' : ' ' + JSON.stringify(context.file)) +
      ' (run ' + JSON.stringify(context.runId) + ')' : '';
    super('Ambiguous test identity' + location + ': reserved separator " :: " cannot encode components ' +
      JSON.stringify(parts), options);
    this.code = 'AMBIGUOUS_TEST_ID';
    this.parts = parts;
  }
}

function withReportIdentityContext(context, convert) {
  try {
    return convert();
  } catch (error) {
    if (!(error instanceof AmbiguousIdentityError)) throw error;
    throw new AmbiguousIdentityError(error.parts, context, { cause: error });
  }
}

function composeTestId(parts) {
  for (const part of parts) {
    if (typeof part !== 'string' || (part !== '' && !part.trim())) {
      throw new TypeError('Invalid test identity component');
    }
  }
  const id = parts.join(SEPARATOR);
  const decoded = id.split(SEPARATOR);
  if (decoded.length !== parts.length || decoded.some((part, index) => part !== parts[index])) {
    throw new AmbiguousIdentityError(parts);
  }
  return validateId(id, 'testId');
}

module.exports = { validateId, composeTestId, withReportIdentityContext };
