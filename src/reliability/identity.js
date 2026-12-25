'use strict';

const SEPARATOR = ' :: ';

function validateId(value, field) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new TypeError(field + ' must be a nonempty string');
  }
  // Whitespace is part of identity. Never trim, case-fold, or normalize.
  return value;
}

function composeTestId(parts) {
  for (const part of parts) {
    if (typeof part !== 'string' || (part !== '' && !part.trim())) {
      throw new TypeError('Invalid test identity component: names must not contain the reserved separator " :: "');
    }
  }
  const id = parts.join(SEPARATOR);
  const decoded = id.split(SEPARATOR);
  if (decoded.length !== parts.length || decoded.some((part, index) => part !== parts[index])) {
    throw new TypeError('Ambiguous test identity: reserved separator " :: " overlaps a name');
  }
  return validateId(id, 'testId');
}

module.exports = { validateId, composeTestId };
