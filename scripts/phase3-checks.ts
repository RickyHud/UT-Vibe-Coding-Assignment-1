import { runLocalChecks } from "../src/lib/ai/local-checks";

const failures = runLocalChecks();
if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log("phase3 local checks passed");
