import { app } from "./app.js";
import { connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";

async function start(): Promise<void> {
  try {
    await connectDatabase();
    app.listen(env.API_PORT, () => console.info(`WildlifeOS API listening on port ${env.API_PORT}`));
  } catch (error) {
    console.error("Unable to start WildlifeOS API", error);
    process.exitCode = 1;
  }
}

void start();
