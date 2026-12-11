import { loadCohort } from '../../../src/data';
export const GET = () => { const c = loadCohort(); return Response.json({ ok: true, mode: c.mode, pools: c.data.length }); };
