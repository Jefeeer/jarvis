import "dotenv/config";

// Loading this module runs dotenv.config() as a side effect. Import it before
// any module that reads process.env at load time (services read env eagerly).
export const PORT = Number(process.env.PORT) || 3000;
export const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:5173";
