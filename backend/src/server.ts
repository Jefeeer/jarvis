import { PORT } from "./config.js";
import { createApp } from "./app.js";

const app = createApp();

app.listen(PORT, () => {
  console.log(`JARVIS backend listening on http://localhost:${PORT}`);
});
