"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = require("dotenv");
const path_1 = require("path");
// `npm run dev` is normally started from `backend/`, but the shared local
// configuration lives at the repository root.  Use an explicit path so the
// same values are loaded for both `src/` (development) and `dist/` (build).
(0, dotenv_1.config)({ path: (0, path_1.resolve)(__dirname, '../../../.env') });
//# sourceMappingURL=env.js.map