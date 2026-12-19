import { env, validateEnv } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { createApp } from "./app.js";

async function start() {
  validateEnv();
  await connectDB();

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`Smart Helmet API running at http://localhost:${env.port}`);
    console.log(`Health check: http://localhost:${env.port}/api/v1/health`);
  });
}

start().catch((err) => {
  console.error("Failed to start Smart Helmet backend:", err.message);
  process.exit(1);
});
