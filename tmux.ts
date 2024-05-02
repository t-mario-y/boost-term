import { parse } from "https://deno.land/std@0.224.0/path/mod.ts";

export const attachSession = (workspaceDir: string) => {
  const tempFile = Deno.makeTempFileSync();
  Deno.writeTextFileSync(
    tempFile,
    createAttachSessionCommands(workspaceDir).join("\n")
  );

  console.log("@@@@@@@@@@@@@@");
  console.log(Deno.readTextFileSync(tempFile));
  console.log("@@@@@@@@@@@@@@");

  // I need spawn to handle tmux properly
  new Deno.Command(Deno.env.get("SHELL") as string, {
    args: [tempFile],
  }).spawn();
};

export const listBuffer = () => {
  const buffers = getBuffers().reduce<Readonly<Buffer>[]>((acc, e) => {
    if (e.bytes > 10) {
      return [...acc, e];
    } else {
      deleteBufferCommand(e.id).outputSync(); // short buffers are noisy
      return acc;
    }
  }, []);
  Deno.stdout.writeSync(
    new TextEncoder().encode(buffers.map((e) => JSON.stringify(e)).join("\n"))
  );
};

export const clearBuffer = async (minBytes: number) => {
  await getBuffers()
    .filter((e) => e.bytes < minBytes)
    .forEach((e) => {
      deleteBufferCommand(e.id).output();
    });
};

const createAttachSessionCommands = (workspaceDir: string) => {
  const path = parse(workspaceDir);
  const isInsideTmux = Deno.env.get("TERM_PROGRAM") === "tmux";
  const session = path.name;
  const alreadyExistsSession = getExistingSessions().includes(session);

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

const getExistingSessions = () => {
  const { stdout } = new Deno.Command("tmux", {
    args: ["list-session", "-F#S"],
  }).outputSync();

  return new TextDecoder().decode(stdout).trim().split("\n");
};

const getBuffers = () => {
  const { stdout } = new Deno.Command("tmux", {
    args: ["list-buffers"],
  }).outputSync();
  return new TextDecoder()
    .decode(stdout)
    .trim()
    .split("\n")
    .reduce<Readonly<Buffer>[]>((acc, e) => {
      const [id, bytes, ...contents] = e.split(":");
      return [
        ...acc,
        { id, bytes: parseInt(bytes), preview: contents.join(":") },
      ];
    }, []);
};

const deleteBufferCommand = (id: string) => {
  return new Deno.Command("tmux", {
    args: ["delete-buffer", "-b", id],
  });
};

interface Buffer {
  id: string;
  bytes: number;
  preview: string;
}
