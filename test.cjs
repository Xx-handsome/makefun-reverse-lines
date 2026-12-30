const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const kit = '/home/hatch/workspace/makefun-kit/reverse-lines/kit/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c-kit';
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reverse-lines-'));
const began = performance.now();
let passed = 0;

function check(id, input, expected) {
  const src = path.join(root, id);
  const dest = path.join(src, 'output');
  fs.mkdirSync(src);
  fs.writeFileSync(path.join(src, id + '.in'), input);
  const start = performance.now();
  const child = spawnSync(process.execPath, ['main.ts'], {
    cwd: __dirname,
    env: { ...process.env, MAKEFUN_INPUT_DIR: src, MAKEFUN_OUTPUT_DIR: dest }
  });
  const elapsed = performance.now() - start;
  if (child.error) throw child.error;
  assert.equal(child.status, 0, id + ' ' + child.stderr);
  assert.equal(child.stdout.length, 0, id);
  const actual = fs.readFileSync(path.join(dest, id + '.out'));
  const wanted = Buffer.isBuffer(expected) ? expected : Buffer.from(expected);
  if (!actual.equals(wanted)) {
    let i = 0;
    while (actual[i] === wanted[i]) i++;
    assert.fail(`${id} byte ${i}: expected ${wanted[i]}, got ${actual[i]}`);
  }
  console.log(`PASS ${id} (${elapsed.toFixed(1)} ms)`);
  passed++;
}

try {
  check('empty', '', '');
  check('single', 'abc', 'abc\n');
  check('terminated', 'abc\n', 'abc\n');
  check('lf', '\n', '\n');
  check('empty-lines', '\n\n\n', '\n\n\n');
  check('empty-last', 'a\n\n', '\na\n');
  check('cr', 'a\r\nb\rc', 'b\rc\na\r\n');
  check('no-final-lf', 'a\nb', 'b\na\n');
  check('final-lf', 'a\nb\n', 'b\na\n');
  check('spaces', ' a \n\t  \n', '\t  \n a \n');
  check('unicode', '\uFEFF猫\0\n🌙\v\f\u0085\u2028\u2029',
    '🌙\v\f\u0085\u2028\u2029\n\uFEFF猫\0\n');
  check('binary', Buffer.from([255,10,128]), Buffer.from([128,10,255,10]));
  const wide = Buffer.alloc(2_000_000, 97);
  check('wide', Buffer.concat([Buffer.from('b\n'), wide]),
    Buffer.concat([wide, Buffer.from('\nb\n')]));
  const lines = Buffer.alloc(10_000_000);
  const reversed = Buffer.alloc(lines.length);
  for (let i = 0; i < 1_000_000; i++) {
    const line = String(i).padStart(9, '0') + '\n';
    lines.write(line, i * 10);
    reversed.write(line, lines.length - (i + 1) * 10);
  }
  check('million', lines, reversed);

  if (!fs.existsSync(kit)) {
    console.log('SKIP public examples, kit unavailable at ' + kit);
  } else {
    const examples = path.join(kit, 'examples');
    const files = fs.readdirSync(path.join(examples, 'input')).filter(f => f.endsWith('.in'));
    assert.ok(files.length);
    for (const file of files) {
      const id = file.slice(0, -3);
      check(id, fs.readFileSync(path.join(examples, 'input', file)),
        fs.readFileSync(path.join(examples, 'reference', id + '.out')));
    }
  }
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
console.log(`${passed} passed in ${(performance.now() - began).toFixed(1)} ms`);
