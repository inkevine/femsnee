/**
 * user-service — temporary password generator for inspector invites
 *
 * Purpose:
 *   Generates a random password that satisfies FEMS policy (8–20 chars,
 *   at least one upper, lower, and digit). Shuffled so required classes are not predictable positions.
 *
 * Who calls it:
 *   - user.controller inviteInspector before bcrypt hash
 */

const crypto = require('crypto');

const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER = 'abcdefghjkmnpqrstuvwxyz';
const DIGITS = '23456789';
const ALL = UPPER + LOWER + DIGITS;

/** Fisher–Yates shuffle for unpredictability */
function shuffle(str) {
  const arr = str.split('');
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.join('');
}

/** Default length 12 — within 8–20 policy */
function generateTemporaryPassword(length = 12) {
  const size = Math.min(20, Math.max(8, length));
  // Guarantee policy compliance with one char from each class
  let pwd =
    UPPER[crypto.randomInt(UPPER.length)] +
    LOWER[crypto.randomInt(LOWER.length)] +
    DIGITS[crypto.randomInt(DIGITS.length)];
  for (let i = pwd.length; i < size; i++) {
    pwd += ALL[crypto.randomInt(ALL.length)];
  }
  return shuffle(pwd);
}

module.exports = { generateTemporaryPassword };
