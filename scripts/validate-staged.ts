// Pre-commit: o repositório é um único pacote, então qualquer mudança em código ou dependência roda os dois checks.
const result = Bun.spawnSync(["bun", "run", "check-types"], { stderr: "inherit", stdout: "inherit" });
if (result.exitCode) process.exit(result.exitCode);
const build = Bun.spawnSync(["bun", "run", "build"], { stderr: "inherit", stdout: "inherit" });
process.exit(build.exitCode);
