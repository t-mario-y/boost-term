import {
  Command,
  ValidationError,
} from "https://deno.land/x/cliffy@v1.0.0-rc.4/command/mod.ts";
import { clearBuffer, listBuffer, tmuxSessionManager } from "./tmux.ts";

await new Command()
  .name("bstmux")
  .description("boost my tmux")
  .command("attach-session")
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
  .command("buffer")
  .option("-l, --list", "list buffers")
  .option("-c, --clear", "clear all buffers")
  .option("-m, --min-bytes <minBytes:integer>", "minimum clean buffer size")
  .action(async (option) => {
    if (option.list) {
      listBuffer();
    } else if (option.clear) {
      await clearBuffer(option.minBytes ?? 9999);
    }
  })
  .parse(Deno.args);
