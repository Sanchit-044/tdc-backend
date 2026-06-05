require("dotenv").config();
const app = require("./app");
const { initPasswords } = require("./services/auth.service");
const { loadProfiles } = require("./utils/profilePool");

const PORT = process.env.PORT || 5000;

async function start() {
  // Hash passwords before accepting any requests
  await initPasswords();

  // Load the 100-profile pool into app-level memory
  app.locals.profilePool = loadProfiles();

  app.listen(PORT, () => {
    console.log(`\n🚀  TDC Matchmaker API running on http://localhost:${PORT}`);
    console.log(`📋  Health check: http://localhost:${PORT}/api/health`);
    console.log(`👥  Profile pool: ${app.locals.profilePool.length} profiles loaded`);
    console.log(`\nSample credentials:`);
    console.log(`  Matchmaker: priya.sharma / TDC@2024`);
    console.log(`  Matchmaker: rahul.verma  / TDC@2024`);
    console.log(`  Admin:      admin         / Admin@123\n`);
  });
}

start().catch((err) => {
  console.error("❌  Failed to start server:", err);
  process.exit(1);
});