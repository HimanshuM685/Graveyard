import { handle } from '../../../src/http';
import { LabIn, lab } from '../../../src/service';
export const POST = (r: Request) => handle(r, LabIn, lab);
