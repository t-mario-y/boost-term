import { statSync } from "node:fs";
import process from "node:process";
import { Command, ValidationError } from "@cliffy/command";
import {
  attachSession,
  clearBuffer,
  listBuffer,
  sessionsInfo,
} from "./tmux.ts";

await new Command()
  .name("bstmux")
  .description("boost my tmux")
  .command("session:attach")
  .option("-w, --workspace-dir <workspace-dir>", "workspace dir")
  .action((options) => {
    const workspaceDir = options.workspaceDir || process.cwd();
    try {
      if (!statSync(workspaceDir).isDirectory()) {
        throw new ValidationError("workspace dir not found.");
      }
    } catch (_e) {
      throw new ValidationError("workspace dir not found.");
    }

    attachSession(workspaceDir);
  }).command("session:print")
  .action(() => {
    console.log(JSON.stringify(sessionsInfo()));
  })
  .command("buffer:list")
  .action(() => listBuffer())
  .command("buffer:clear")
  .option("-m, --min-bytes <minBytes:integer>", "minimum clean buffer size")
  .action((option) => clearBuffer(option.minBytes ?? 9999))
  .parse(process.argv.slice(2));
