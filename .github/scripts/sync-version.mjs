import fs from "node:fs";

const version = process.argv[2];
if (!version) {
  console.error("Usage: node sync-version.mjs <version>");
  process.exit(1);
}

const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
pkg.version = version;
fs.writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n");

const lock = JSON.parse(fs.readFileSync("package-lock.json", "utf8"));
lock.version = version;
if (lock.packages?.[""]) {
  lock.packages[""].version = version;
}
fs.writeFileSync("package-lock.json", JSON.stringify(lock, null, 2) + "\n");

console.log(`Synced version to ${version}`);
