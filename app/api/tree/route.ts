import { handle } from '../../../src/http';
import { TreeIn, tree } from '../../../src/service';
export const POST = (r: Request) => handle(r, TreeIn, tree);
