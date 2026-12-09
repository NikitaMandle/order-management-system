import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

// Loads .env from the project root first, then from backend/ (existing values are never overridden).
const dir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(dir, "../../../.env") });
dotenv.config({ path: path.resolve(dir, "../../.env") });
