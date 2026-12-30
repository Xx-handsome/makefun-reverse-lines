const fs = require('node:fs');
const path = require('node:path');

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = fs.readdirSync(inputDir).find(file => file.endsWith('.in'));
const input = fs.readFileSync(path.join(inputDir, name));

const starts = new Uint32Array(Math.min(input.length, 1_000_000));
// The first start is already zero. A final LF creates no new line.
let count = input.length ? 1 : 0;
for (let i = 1; i < input.length; i++) {
  if (input[i - 1] === 10) starts[count++] = i;
}

const addLF = input.length > 0 && input[input.length - 1] !== 10;
const output = Buffer.allocUnsafe(input.length + Number(addLF));
let offset = 0;
let end = input.length;
// Only the first line emitted can be missing its terminator.
if (addLF) {
  const start = starts[--count];
  offset = input.copy(output, 0, start, end);
  output[offset++] = 10;
  end = start;
}
while (count > 0) {
  const start = starts[--count];
  offset += input.copy(output, offset, start, end);
  end = start;
}

fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(path.join(outputDir, name.slice(0, -3) + '.out'), output);
