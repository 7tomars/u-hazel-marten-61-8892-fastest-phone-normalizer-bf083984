// Fastest Phone Normalizer: one pass over the input bytes.
//
// Each line is read in the seven steps of the brief:
//   1. an extension tail (x / ext / ext. / extension / # plus 1-6 digits)
//      is recognised and dropped, any other letter tail is INVALID;
//   2. the number part may hold digits, one leading +, and noise
//      (space, tab, hyphen, dot, slash, round brackets);
//   3. the international prefix: +, 00, 011, a bare trunk 0 (INVALID),
//      ten digits starting 2-9 (a North American national number), or
//      a bare calling code;
//   4. the calling code must be one of the 46 in the table;
//   5. a trunk 0 after the calling code is dropped where the table
//      gives one;
//   6. the national number must have an allowed length and must not
//      start with 0 (Italy +39 keeps its 0; +1 must start 2-9);
//   7. the answer is + then the calling code and national number.
//
// The scan works on bytes and writes into one preallocated output
// buffer, so a 52,000-line test needs no per-line strings.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

// Calling code, trunk prefix (1 = a trunk 0 is dropped, 0 = none),
// and the allowed national-number lengths.
const TABLE = [
  [1, 0, [10]],
  [20, 1, [8, 9, 10]],
  [27, 1, [9]],
  [30, 0, [10]],
  [31, 1, [9]],
  [32, 1, [8, 9]],
  [33, 1, [9]],
  [34, 0, [9]],
  [39, 0, [6, 7, 8, 9, 10, 11]],
  [40, 1, [9]],
  [41, 1, [9]],
  [44, 1, [9, 10]],
  [45, 0, [8]],
  [46, 1, [7, 8, 9]],
  [47, 0, [8]],
  [48, 0, [9]],
  [49, 1, [6, 7, 8, 9, 10, 11]],
  [51, 1, [8, 9]],
  [52, 0, [10]],
  [55, 1, [10, 11]],
  [56, 0, [9]],
  [60, 1, [8, 9, 10]],
  [61, 1, [9]],
  [64, 1, [8, 9, 10]],
  [65, 0, [8]],
  [66, 1, [8, 9]],
  [81, 1, [9, 10]],
  [82, 1, [8, 9, 10]],
  [84, 1, [9, 10]],
  [86, 1, [10, 11]],
  [90, 1, [10]],
  [91, 1, [10]],
  [92, 1, [9, 10]],
  [94, 1, [9]],
  [212, 1, [9]],
  [234, 1, [8, 10]],
  [254, 1, [9]],
  [351, 0, [9]],
  [353, 1, [7, 8, 9]],
  [380, 1, [9]],
  [420, 0, [9]],
  [852, 0, [8]],
  [886, 1, [8, 9]],
  [966, 1, [9]],
  [971, 1, [8, 9]],
  [972, 1, [8, 9]],
];

// Lookup by the first two or three digits. No calling code in the
// table begins with another, so at most one of them can fit. Each
// entry packs the trunk flag and a bitmask of allowed lengths:
// bit L of the mask is set when a national number of L digits is
// allowed, and bit 20 is set when a trunk 0 is dropped.
const byTwo = new Int32Array(100);
const byThree = new Int32Array(1000);
let northAmerica = 0;
for (const [code, trunk, lengths] of TABLE) {
  let packed = trunk ? 1 << 20 : 0;
  for (const length of lengths) packed |= 1 << length;
  if (code < 10) northAmerica = packed;
  else if (code < 100) byTwo[code] = packed;
  else byThree[code] = packed;
}

const INVALID = new Uint8Array([73, 78, 86, 65, 76, 73, 68, 10]);

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const inputName = readdirSync(inputDir).find((name) => name.endsWith(".in"));
if (!inputName) throw new Error(`no .in case file in ${inputDir}`);
const input = readFileSync(join(inputDir, inputName));

// The widest output per input byte is an empty line becoming
// "INVALID\n", so eight bytes per input byte always fits.
const output = Buffer.allocUnsafe(input.length * 8 + 16);
let outPos = 0;

// Digits of the line being read, as values 0-9. A line holds at
// most 64 characters, so 128 slots are more than enough.
const digits = new Uint8Array(128);

// Lowercase value of a byte that is known to be a letter.
function lower(byte) {
  return byte | 32;
}

// Step 1: is input[start..end) exactly an extension tail?
// A marker (x, ext, ext., extension, #), blanks, 1-6 digits, blanks.
function isExtension(start, end) {
  let i = start;
  const first = input[i];
  if (first === 35) {
    i++; // #
  } else if (lower(first) === 120) {
    i++; // x
  } else if (lower(first) === 101) {
    // e: either "extension" or "ext" with an optional dot.
    if (
      i + 9 <= end &&
      lower(input[i + 1]) === 120 && // x
      lower(input[i + 2]) === 116 && // t
      lower(input[i + 3]) === 101 && // e
      lower(input[i + 4]) === 110 && // n
      lower(input[i + 5]) === 115 && // s
      lower(input[i + 6]) === 105 && // i
      lower(input[i + 7]) === 111 && // o
      lower(input[i + 8]) === 110 // n
    ) {
      i += 9;
    } else if (
      i + 3 <= end &&
      lower(input[i + 1]) === 120 && // x
      lower(input[i + 2]) === 116 // t
    ) {
      i += 3;
      if (i < end && input[i] === 46) i++; // the dot of ext.
    } else {
      return false;
    }
  } else {
    return false;
  }
  while (i < end && (input[i] === 32 || input[i] === 9)) i++;
  let count = 0;
  while (i < end && input[i] >= 48 && input[i] <= 57) {
    i++;
    count++;
  }
  if (count < 1 || count > 6) return false;
  while (i < end && (input[i] === 32 || input[i] === 9)) i++;
  return i === end;
}

function writeInvalid() {
  output.set(INVALID, outPos);
  outPos += 8;
}

// Write "+" and digits[from..to), then a newline. When skip >= 0
// that one digit position (a dropped trunk 0) is left out.
function writeNumber(from, to, skip) {
  output[outPos++] = 43; // +
  for (let i = from; i < to; i++) {
    if (i !== skip) output[outPos++] = digits[i] + 48;
  }
  output[outPos++] = 10;
}

let lineStart = 0;
while (lineStart < input.length) {
  let lineEnd = input.indexOf(10, lineStart);
  if (lineEnd === -1) lineEnd = input.length;
  let end = lineEnd;
  if (end > lineStart && input[end - 1] === 13) end--; // CR of CR LF

  // Steps 1 and 2: collect the digits of the number part until the
  // first letter or # (the tail) or a character that settles the
  // line as INVALID.
  let count = 0;
  let plus = false;
  let bad = false;
  let tail = -1;
  for (let i = lineStart; i < end; i++) {
    const byte = input[i];
    if (byte >= 48 && byte <= 57) {
      // A line far past the brief's length cannot be a valid number;
      // refuse it instead of overflowing the digit buffer.
      if (count >= digits.length) {
        bad = true;
        break;
      }
      digits[count++] = byte - 48;
    } else if (byte === 43) {
      // A second +, or a + with a digit before it, is INVALID.
      if (plus || count > 0) {
        bad = true;
        break;
      }
      plus = true;
    } else if (
      byte === 32 || byte === 9 || byte === 45 || byte === 46 ||
      byte === 47 || byte === 40 || byte === 41
    ) {
      // Noise: space, tab, hyphen, dot, slash, brackets.
    } else if (
      (byte >= 65 && byte <= 90) || (byte >= 97 && byte <= 122) ||
      byte === 35
    ) {
      tail = i;
      break;
    } else {
      bad = true;
      break;
    }
  }
  if (!bad && tail !== -1 && !isExtension(tail, end)) bad = true;
  if (bad || count === 0) {
    writeInvalid();
    lineStart = lineEnd + 1;
    continue;
  }

  // Step 3: the international prefix decides where the calling
  // code starts, or settles the line on its own.
  let start = 0;
  if (!plus) {
    if (count >= 2 && digits[0] === 0 && digits[1] === 0) {
      start = 2; // 00 stands for +
    } else if (
      count >= 3 && digits[0] === 0 && digits[1] === 1 && digits[2] === 1
    ) {
      start = 3; // 011 stands for +
    } else if (digits[0] === 0) {
      writeInvalid(); // a trunk 0 naming no country
      lineStart = lineEnd + 1;
      continue;
    } else if (count === 10 && digits[0] >= 2) {
      // Ten digits with no prefix: a North American national number.
      output[outPos++] = 43;
      output[outPos++] = 49; // the calling code 1
      for (let i = 0; i < 10; i++) output[outPos++] = digits[i] + 48;
      output[outPos++] = 10;
      lineStart = lineEnd + 1;
      continue;
    }
  }

  // Step 4: the calling code, one, two or three digits.
  let packed = 0;
  let codeLength = 0;
  let code = 0;
  if (start < count && digits[start] === 1) {
    packed = northAmerica;
    codeLength = 1;
    code = 1;
  } else if (start + 1 < count) {
    const two = digits[start] * 10 + digits[start + 1];
    if (byTwo[two] !== 0) {
      packed = byTwo[two];
      codeLength = 2;
      code = two;
    } else if (start + 2 < count) {
      const three = two * 10 + digits[start + 2];
      if (byThree[three] !== 0) {
        packed = byThree[three];
        codeLength = 3;
        code = three;
      }
    }
  }
  if (packed === 0) {
    writeInvalid();
    lineStart = lineEnd + 1;
    continue;
  }

  // Step 5: drop one trunk 0 where the table gives one.
  let national = start + codeLength;
  let skip = -1;
  if ((packed & (1 << 20)) !== 0 && national < count && digits[national] === 0) {
    skip = national;
    national++;
  }

  // Step 6: the national number's length and first digit.
  const length = count - national;
  const first = national < count ? digits[national] : 0;
  // No row allows more than 11 digits; the bound also keeps the
  // mask shift honest, since a shift of 32 or more wraps in JS.
  const lengthOk =
    length >= 1 && length <= 11 && (packed & (1 << length)) !== 0;
  const firstOk =
    code === 39 ? true : code === 1 ? first >= 2 : first !== 0;
  if (!lengthOk || !firstOk) {
    writeInvalid();
    lineStart = lineEnd + 1;
    continue;
  }

  // Step 7: + calling code national number.
  writeNumber(start, count, skip);
  lineStart = lineEnd + 1;
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(
  join(outputDir, inputName.replace(/\.in$/, ".out")),
  output.subarray(0, outPos),
);
