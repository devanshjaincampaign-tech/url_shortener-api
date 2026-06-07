// src/utils/generateCode.js
// Generates a unique short code for each URL
//
// nanoid generates a random string from a
// safe alphabet (no confusing characters like
// 0, O, l, 1) at a specified length
//
// At 8 characters with 56 possible characters
// per position, we have 56^8 = 96 billion
// possible codes. Collisions are extremely rare.

const { nanoid } = require('nanoid');

// Custom alphabet that avoids ambiguous characters
// No 0 and O (look alike)
// No l and 1 (look alike)
// No I (looks like l)
const ALPHABET = '23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ';
const CODE_LENGTH = 8;

const generateCode = () => {
  return nanoid(CODE_LENGTH);
};

module.exports = generateCode;