import { z } from 'zod';

const email = z.string().trim().toLowerCase().pipe(z.email());

export const bootstrapSchema = z.object({
  displayName: z.string().trim().min(1).max(100),
  email,
  password: z.string().min(10).max(200),
});
export type BootstrapInput = z.infer<typeof bootstrapSchema>;

export const loginSchema = z.object({ email, password: z.string().min(1).max(200) });
export type LoginInput = z.infer<typeof loginSchema>;

export interface AuthStatus {
  /** False until the first (owner) account exists. */
  bootstrapped: boolean;
}
export interface CurrentUser {
  id: string;
  email: string;
  displayName: string;
}
export interface AuthSession {
  token: string;
  user: CurrentUser;
}
