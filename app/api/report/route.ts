import { report } from '../../../src/service';
export const GET = () => Response.json(report(), { headers: { 'cache-control': 'public, max-age=300' } });
