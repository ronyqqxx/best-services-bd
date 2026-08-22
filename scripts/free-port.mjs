import { execSync } from "node:child_process";

const port = process.argv[2] || "3000";

function listeningPids(targetPort) {
  const pids = new Set();
  try {
    const out = execSync("netstat -ltnp 2>/dev/null", { encoding: "utf8" });
    for (const line of out.split("\n")) {
      if (!line.includes("LISTEN")) continue;
      if (!line.includes(`:${targetPort} `) && !line.includes(`:${targetPort}\t`)) continue;
      const match = line.match(/(\d+)\//);
      if (match) pids.add(Number(match[1]));
    }
  } catch {
    // netstat unavailable
  }
  return [...pids];
}

function killPid(pid, signal) {
  try {
    process.kill(pid, signal);
    console.log(`Stopped PID ${pid} on port ${port} (${signal})`);
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && err.code === "ESRCH") return;
    throw err;
  }
}

for (const pid of listeningPids(port)) killPid(pid, "SIGTERM");
try {
  execSync("sleep 0.4");
} catch {
  // ignore
}
for (const pid of listeningPids(port)) killPid(pid, "SIGKILL");
