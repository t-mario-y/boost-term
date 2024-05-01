import { Command } from "https://deno.land/x/cliffy@v1.0.0-rc.4/command/mod.ts";
import { tmuxSessionManager } from "./tmux.ts";

await new Command()
  .name("bsterm")
  .description("boost my terminal")
  .command("tmux", "tmux helpers")
  .arguments("<attach>")
  .option("-w, --workspace-dir <workspace-dir>", "workspace dir")
  .action((options, ..._args) => {
    if (!options.workspaceDir) {
      console.error("workspace dir must be specified.");
      Deno.exit(1);
    }
    const isDirExists = (() => {
      try {
        return Deno.statSync(options.workspaceDir).isDirectory;
      } catch (_e) {
        return false;
      }
    })();

    // current dirで起動する？
    if (!isDirExists) {
      console.error("workspace directory not found.");
      Deno.exit(1);
    }

    tmuxSessionManager(options.workspaceDir);
  })
  .parse(Deno.args);
