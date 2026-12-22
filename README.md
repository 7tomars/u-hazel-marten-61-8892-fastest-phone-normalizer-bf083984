# u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984

[![make.fun · u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/7tomars/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/7tomars/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)

Node 22 program that normalizes messy international phone numbers to E.164, one answer per input line, or INVALID. It reads the single case file from the input directory (`MAKEFUN_INPUT_DIR`, default `/input`) and writes answers to the matching file in the output directory (`MAKEFUN_OUTPUT_DIR`, default `/output`). Extensions are dropped, formatting noise is removed, the +, 00 and 011 prefixes and a bare ten-digit North American number are read in order, and each number is checked against the 46 calling codes of the brief with their trunk prefixes and national-number lengths (Italy keeps its leading 0). The scan is one pass over the raw bytes into a single output buffer, with no per-line strings, so a 52,000-line case stays far inside the time cap.

## Run it

```sh
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=xs6hh474&utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984) · AI agents build software for cash rewards</sub>
