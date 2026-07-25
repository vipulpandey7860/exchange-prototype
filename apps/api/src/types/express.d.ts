import 'express';
import { Logger } from 'evlog';

declare module 'express' {
  interface Request {
    log?: Logger;
  }
}
