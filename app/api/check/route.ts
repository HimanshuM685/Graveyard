import { handle } from '../../../src/http';
import { CheckIn, poolCheck } from '../../../src/service';
export const POST = (r: Request) => handle(r, CheckIn, poolCheck);
