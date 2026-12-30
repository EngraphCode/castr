import { describe, expect, it } from 'vitest';

import { isNamedEncoding } from './content-encoding.js';

describe('the name of a way to write bytes as text', () => {
  it.each(['base64', 'BASE64', 'quoted-printable', '7bit'])('is one the RFCs name: %s', (token) => {
    expect(isNamedEncoding(token)).toBe(true);
  });

  it.each(['x-uuencode', 'base65', 'other', 'toString', ''])('is none of theirs: %s', (token) => {
    expect(isNamedEncoding(token)).toBe(false);
  });
});
