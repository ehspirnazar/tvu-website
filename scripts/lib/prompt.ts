import { Writable } from "node:stream";
import { createInterface, type Interface } from "node:readline";

/** پرسش تعاملی با مخفی‌کردن ورودی رمز عبور روی ترمینال. */
export async function askHidden(question: string): Promise<string> {
  let muted = false;
  const stdout = process.stdout;
  const mutableOutput = new Writable({
    write(chunk, encoding, callback) {
      if (!muted) stdout.write(chunk, encoding);
      callback();
    },
  });
  const rl: Interface = createInterface({ input: process.stdin, output: mutableOutput, terminal: true });
  try {
    return await new Promise<string>((resolve) => {
      rl.question(question, (answer) => {
        muted = false;
        stdout.write("\n");
        resolve(answer);
      });
      muted = true;
    });
  } finally {
    if (!muted) {
      // no-op
    }
    rl.close();
  }
}

export async function askVisible(question: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return await new Promise<string>((resolve) => rl.question(question, (answer) => resolve(answer)));
  } finally {
    rl.close();
  }
}
