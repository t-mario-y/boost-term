import {
  Command,
  ValidationError,
} from "https://deno.land/x/cliffy@v1.0.0-rc.4/command/mod.ts";
import { tmuxSessionManager } from "./tmux.ts";

await new Command()
  .name("bsterm")
  .description("boost my terminal")
  .command("tmux", "tmux helpers")
  .arguments("<attach>")
  .option("-w, --workspace-dir <workspace-dir>", "workspace dir")
  .action((options, ..._args) => {
    const workspaceDir = options.workspaceDir || Deno.cwd();
    try {
      if (!Deno.statSync(workspaceDir).isDirectory) {
        throw new ValidationError("workspace dir not found.");
      }
    } catch (_e) {
      throw new ValidationError("workspace dir not found.");
    }

    tmuxSessionManager(workspaceDir);
  })
  .parse(Deno.args);
