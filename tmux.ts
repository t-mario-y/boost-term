import { parse } from "https://deno.land/std@0.224.0/path/mod.ts";

export const attachSessionCommands = (
  workspaceDir: string,
  specifiedSession?: string
) => {
  const path = parse(workspaceDir);
  const isInsideTmux = Deno.env.get("TERM_PROGRAM") === "tmux";
  const session = specifiedSession ?? path.name;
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
