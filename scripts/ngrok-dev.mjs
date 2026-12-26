import "dotenv/config";
import { spawn } from "node:child_process";

const url = process.env.NGROK_URL;
if (!url) {
  console.log("Set NGROK_URL to start the optional Google Form webhook tunnel.");
} else {
  const ngrok = spawn("ngrok", ["http", `--url=${url}`, "3000"], { stdio: "inherit" });
  ngrok.on("error", (error) => {
    console.error(`Could not start ngrok: ${error.message}`);
    process.exitCode = 1;
  });
  ngrok.on("exit", (code) => { process.exitCode = code ?? 1; });
}
