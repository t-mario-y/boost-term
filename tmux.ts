import { parse } from "https://deno.land/std@0.224.0/path/mod.ts";

export const tmuxSessionManager = (workspaceDir: string) => {
  const tempFile = Deno.makeTempFileSync();
  Deno.writeTextFileSync(
    tempFile,
    attachSessionCommands(workspaceDir).join("\n")
  );

  console.log("@@@@@@@@@@@@@@");
  console.log(Deno.readTextFileSync(tempFile));
  console.log("@@@@@@@@@@@@@@");

  // I need spawn to handle tmux properly
  new Deno.Command(Deno.env.get("SHELL") as string, {
    args: [tempFile],
  }).spawn();
};

const attachSessionCommands = (workspaceDir: string) => {
  const path = parse(workspaceDir);
  const isInsideTmux = Deno.env.get("TERM_PROGRAM") === "tmux";
  const session = path.name;
  const alreadyExistsSession = existingTmuxSessions().includes(session);

  if (alreadyExistsSession) {
    if (isInsideTmux) {
      return [`tmux switch-client -t ${session}`];
    } else {
      return [`tmux attach-session -t ${session}`];
    }
  } else {
    return [
      `tmux new-session -s ${session} -c ${workspaceDir} -d`,
      isInsideTmux
        ? `tmux switch-client -t ${session}`
        : `tmux attach-session -t ${session}`,
    ];
  }
};

const existingTmuxSessions = () => {
  const { stdout } = new Deno.Command("tmux", {
    args: ["list-session", "-F#S"],
  }).outputSync();

  return new TextDecoder().decode(stdout).trim().split("\n");
};
