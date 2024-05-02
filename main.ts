import {
  Command,
  ValidationError,
} from "https://deno.land/x/cliffy@v1.0.0-rc.4/command/mod.ts";
import { tmuxBufferManager, tmuxSessionManager } from "./tmux.ts";

await new Command()
  .name("bsterm")
  .description("boost my terminal")
  .command("tmux <operation:string>", "tmux helpers")
  .option("-w, --workspace-dir <workspace-dir>", "workspace dir")
  .action((options, operation, ..._args) => {
    // TODO: session に対して attach 他各種指定したい
    if (operation === "session") {
      const workspaceDir = options.workspaceDir || Deno.cwd();
      try {
        if (!Deno.statSync(workspaceDir).isDirectory) {
          throw new ValidationError("workspace dir not found.");
        }
      } catch (_e) {
        throw new ValidationError("workspace dir not found.");
      }

      tmuxSessionManager(workspaceDir);
    } else if (operation === "buffer") {
      // TODO: use enum type
      tmuxBufferManager();
    }
  })
  .parse(Deno.args);
