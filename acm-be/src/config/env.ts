import dotenv from 'dotenv';
import { EnvConfig, envSchema } from '../validators/env.validator';

dotenv.config();

const { value, error } = envSchema.validate(process.env);

if (error) {
  const details = error.details.map((d) => d.message).join('; ');
  throw new Error(`Environment configuration validation failed: ${details}`);
}

export const env: EnvConfig = value;
