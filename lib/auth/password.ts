import bcrypt from "bcrypt";

// No "server-only" import here: prisma/seed.ts runs this outside Next.js.

const COST = 12;

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, COST);
}

// A real hash of a random value. Comparing against it when the account does not
// exist keeps the response time the same as for a wrong password, so the login
// endpoint does not reveal which emails are registered.
let dummyHash: Promise<string> | undefined;

export async function verifyPassword(
  password: string,
  passwordHash: string | null | undefined,
): Promise<boolean> {
  if (!passwordHash) {
    dummyHash ??= bcrypt.hash(crypto.randomUUID(), COST);
    await bcrypt.compare(password, await dummyHash);
    return false;
  }
  return bcrypt.compare(password, passwordHash);
}
