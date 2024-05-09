import {
  Command,
  ValidationError,
} from "https://deno.land/x/cliffy@v1.0.0-rc.4/command/mod.ts";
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
    const workspaceDir = options.workspaceDir || Deno.cwd();
    try {
      if (!Deno.statSync(workspaceDir).isDirectory) {
        throw new ValidationError("workspace dir not found.");
      }
    } catch (_e) {
      throw new ValidationError("workspace dir not found.");
    }

    attachSession(workspaceDir);
  }).command("session:print")
  .action(async () => {
    console.log(JSON.stringify(await sessionsInfo()));
  })
  .command("buffer:list")
  .action(() => listBuffer())
  .command("buffer:clear")
  .option("-m, --min-bytes <minBytes:integer>", "minimum clean buffer size")
  .action((option) => clearBuffer(option.minBytes ?? 9999))
  .parse(Deno.args);
