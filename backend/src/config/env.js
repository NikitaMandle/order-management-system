
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const currentDir = path.dirname(fileURLToPath(import.meta.url));

// Load local environment files.
// Render environment variables are automatically available through process.env.
dotenv.config({
  path: path.resolve(currentDir, "../../../.env")
});

dotenv.config({
  path: path.resolve(currentDir, "../../.env")
});
