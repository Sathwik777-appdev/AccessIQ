#!/usr/bin/env node
// Prints an scrypt hash (salt:hex) for AUTH_PASSWORD_HASH.
// The password is read from stdin, so it never lands in shell history:
//   npm run hash-password -w server            (prompts, input hidden)
//   printf '%s' "$PASSWORD" | npm run hash-password -w server --silent
import crypto from 'node:crypto';
import readline from 'node:readline';

const hash = (password) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const key = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${key}`;
};

async function readPassword() {
  if (!process.stdin.isTTY) {
    let data = '';
    for await (const chunk of process.stdin) data += chunk;
    return data.replace(/\r?\n$/, '');
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stderr, terminal: true });
  rl._writeToOutput = (s) => {
    if (s.startsWith('Password')) process.stderr.write(s);
  };
  const password = await new Promise((resolve) => rl.question('Password: ', resolve));
  rl.close();
  process.stderr.write('\n');
  return password;
}

const password = await readPassword();
if (password.length < 12) {
  console.error('Use a password of at least 12 characters.');
  process.exit(1);
}
console.log(hash(password));
