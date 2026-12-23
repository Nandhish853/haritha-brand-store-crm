const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const rootDir = path.resolve(__dirname, "..");
const zipName = "Brand-Store-CRM-Final.zip";
const zipPath = path.join(rootDir, zipName);
const testExtractDir = path.join(rootDir, "test_extract_verification");

console.log("==========================================================");
console.log("PACKAGING BRAND STORE CRM INTO FINAL ZIP DELIVERABLE");
console.log("==========================================================\n");

// List of files and folders to include
const includeList = [
  "app",
  "components",
  "lib",
  "prisma",
  "public",
  "scripts",
  "install.bat",
  "setup.bat",
  "start.bat",
  "stop.bat",
  "docker-compose.yml",
  ".env.example",
  ".gitignore",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "tailwind.config.js",
  "postcss.config.js",
  "middleware.ts",
  "README.md",
];

// Clean existing zip if present
if (fs.existsSync(zipPath)) {
  fs.unlinkSync(zipPath);
  console.log(`[INFO] Removed previous ${zipName}`);
}

if (fs.existsSync(testExtractDir)) {
  fs.rmSync(testExtractDir, { recursive: true, force: true });
}

// Build PowerShell compression command
const itemsToCompress = includeList
  .filter((item) => fs.existsSync(path.join(rootDir, item)))
  .map((item) => `"${item}"`)
  .join(", ");

console.log(`[INFO] Compressing items: ${itemsToCompress}`);

const psCommand = `powershell -NoProfile -Command "Compress-Archive -Path ${itemsToCompress} -DestinationPath '${zipName}' -Force"`;

try {
  execSync(psCommand, { cwd: rootDir, stdio: "inherit" });
  console.log(`\n✔ [SUCCESS] Generated: ${zipPath}`);

  const stats = fs.statSync(zipPath);
  console.log(`[INFO] ZIP Archive Size: ${(stats.size / (1024 * 1024)).toFixed(2)} MB`);

  // Verification: Test Extracting into clean directory
  console.log("\n[INFO] Verifying archive integrity by extracting into clean test directory...");
  fs.mkdirSync(testExtractDir, { recursive: true });

  const psExtractCommand = `powershell -NoProfile -Command "Expand-Archive -Path '${zipName}' -DestinationPath '${testExtractDir}' -Force"`;
  execSync(psExtractCommand, { cwd: rootDir, stdio: "inherit" });

  // Verify key files inside extracted directory
  const requiredChecks = [
    "package.json",
    "install.bat",
    "start.bat",
    "setup.bat",
    "stop.bat",
    "README.md",
    "prisma/schema.prisma",
    "app/layout.tsx",
    "app/login/page.tsx",
    "app/register/page.tsx",
    "app/admin/dashboard/page.tsx",
    "app/salesperson/dashboard/page.tsx",
    "scripts/run-tests.js",
  ];

  let allChecksPassed = true;
  for (const check of requiredChecks) {
    const p = path.join(testExtractDir, check);
    if (!fs.existsSync(p)) {
      console.error(`✖ Missing verified file in extract: ${check}`);
      allChecksPassed = false;
    } else {
      console.log(`  ✓ Verified file: ${check}`);
    }
  }

  // Clean up test extract directory
  fs.rmSync(testExtractDir, { recursive: true, force: true });

  if (allChecksPassed) {
    console.log("\n==========================================================");
    console.log("✔ ARCHIVE VERIFICATION PASSED: Brand-Store-CRM-Final.zip");
    console.log("==========================================================");
  } else {
    console.error("\n✖ ARCHIVE VERIFICATION FAILED!");
    process.exit(1);
  }
} catch (err) {
  console.error("Packaging execution error:", err);
  process.exit(1);
}
