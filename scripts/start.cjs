const { spawn, execFileSync } = require("node:child_process");
const fs = require("node:fs");
if (!fs.existsSync("mock/server.js"))
  execFileSync(
    "git",
    [
      "clone",
      "--depth",
      "1",
      "https://github.com/simplify-money/track-api-mock.git",
      "mock",
    ],
    { stdio: "inherit" },
  );
const server = spawn(process.execPath, ["mock/server.js"], {
  stdio: "inherit",
});
const expo = spawn(
  process.execPath,
  [require.resolve("expo/bin/cli"), "start", ...process.argv.slice(2)],
  { stdio: "inherit" },
);
expo.on("exit", () => server.kill());
process.on("SIGINT", () => {
  server.kill();
  expo.kill();
});
