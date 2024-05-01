import { Command } from "https://deno.land/x/cliffy@v1.0.0-rc.4/command/mod.ts";
import { attachSessionCommands } from "./tmux.ts";

await new Command()
  .name("bsterm")
  .description("boost my terminal")
  .command("tmux")
  .description("tmux helpers")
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

    const tempFile = Deno.makeTempFileSync();
    Deno.writeTextFileSync(
      tempFile,
      attachSessionCommands(options.workspaceDir).join("\n")
    );

    console.log("@@@@@@@@@@@@@@");
    console.log(Deno.readTextFileSync(tempFile));
    console.log("@@@@@@@@@@@@@@");

    // I need spawn to handle tmux properly
    new Deno.Command(Deno.env.get("SHELL") as string, {
      args: [tempFile],
    }).spawn();
  })
  .parse(Deno.args);
