import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
const root = process.cwd();
const results = [];
for (const script of ["typecheck", "test", "build"]) {
  const result = spawnSync(
    process.platform === "win32" ? "cmd.exe" : "npm",
    process.platform === "win32" ? ["/d", "/c", "npm.cmd", "run", script] : ["run", script],
    { cwd: root, stdio: "inherit", shell: process.platform === "win32" },
  );
  results.push({ check: script, passed: result.status === 0 });
  if (result.status !== 0) break;
}
const audit = path.resolve(
  root,
  "../.agents/skills/anti-slop-design-audit/scripts/slop_audit.mjs",
);
if (fs.existsSync(audit)) {
  // Audit first-party source as one application, excluding bundled React in Studio.html.
  const auditRoot = fs.mkdtempSync(path.join(os.tmpdir(),"YFindStudio-source-audit-"));
  fs.mkdirSync(auditRoot,{recursive:true});
  for (const entry of ["src","editor","public","index.html"]) fs.cpSync(path.join(root,entry),path.join(auditRoot,entry),{recursive:true});
  const result = spawnSync(process.execPath, [audit, auditRoot, "--json"], {
    encoding: "utf8",
  });
  console.log(result.stdout);
  if (result.stderr) console.error(result.stderr);
  results.push({
    check: "anti-slop and safety audit",
    passed: result.status === 0,
  });
} else {
  results.push({
    check: "anti-slop and safety audit",
    passed: false,
    note: "Workspace audit script missing",
  });
}
const assetDir = path.join(root, "dist/assets");
let leaked = false;
if (fs.existsSync(assetDir))
  for (const filename of fs
    .readdirSync(assetDir)
    .filter((f) => f.endsWith(".js"))) {
    const text = fs.readFileSync(path.join(assetDir, filename), "utf8");
    if (/__studio-editor|儲存到本機|@puckeditor/.test(text)) leaked = true;
  }
results.push({
  check: "production excludes editor APIs and code",
  passed: fs.existsSync(assetDir) && !leaked,
});
if (results.every((r) => r.passed)) {
  const browser = spawnSync(process.execPath, ["scripts/verify-design.mjs"], { cwd: root, stdio: "inherit", timeout: 120000 });
  results.push({ check: "desktop/mobile design in six languages", passed: browser.status === 0 });
}
fs.mkdirSync(path.join(root, "reports"), { recursive: true });
const allPassed = results.every((r) => r.passed);
fs.writeFileSync(
  path.join(root, "reports/verification-summary.json"),
  JSON.stringify(
    { generatedAt: new Date().toISOString(), allPassed, results },
    null,
    2,
  ),
);
console.log(JSON.stringify({ allPassed, results }, null, 2));
process.exitCode = allPassed ? 0 : 1;
