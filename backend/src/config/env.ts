import { config } from 'dotenv';
import { resolve } from 'path';

// `npm run dev` is normally started from `backend/`, but the shared local
// configuration lives at the repository root.  Use an explicit path so the
// same values are loaded for both `src/` (development) and `dist/` (build).
config({ path: resolve(__dirname, '../../../.env') });
