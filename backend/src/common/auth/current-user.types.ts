import { Role } from '../types/role.enum';

export interface CurrentUserPayload {
  id: number;
  role: Role;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: CurrentUserPayload | null;
  }
}
