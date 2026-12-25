import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, parse } from "node:path";
import process from "node:process";

export const attachSession = (workspaceDir: string) => {
  const tempFile = join(tmpdir(), `bstmux-${randomUUID()}`);
  writeFileSync(
    tempFile,
    createAttachSessionCommands(workspaceDir).join("\n"),
    { flag: "wx", mode: 0o600 },
  );

  // I need spawn to handle tmux properly
  spawn(process.env.SHELL as string, [tempFile], { stdio: "inherit" });
};

export const listBuffer = () => {
  const buffers = getBuffers().reduce<Readonly<Buffer>[]>((acc, e) => {
    if (e.bytes > 10) {
      return [...acc, e];
    } else {
      deleteBuffer(e.id); // short buffers are noisy
      return acc;
    }
  }, []);
  process.stdout.write(buffers.map((e) => JSON.stringify(e)).join("\n"));
};

export const clearBuffer = (minBytes: number) => {
  getBuffers()
    .filter((e) => e.bytes < minBytes)
    .forEach((e) => {
      deleteBuffer(e.id);
    });
};

const createAttachSessionCommands = (workspaceDir: string) => {
  const path = parse(workspaceDir);
  const isInsideTmux = process.env.TERM_PROGRAM === "tmux";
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
  const { stdout } = tmux(["list-session", "-F#S"]);

  return stdout.trim().split("\n");
};

const getBuffers = () => {
  const { stdout } = tmux(["list-buffers"]);
  return stdout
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

const deleteBuffer = (id: string) => {
  tmux(["delete-buffer", "-b", id]);
};

const tmux = (args: string[]) => {
  const { stdout, stderr, status, error } = spawnSync("tmux", args, {
    encoding: "utf8",
  });
  // Don't rely on error alone: old Bun also sets it on non-zero exit
  if (status == null) {
    throw error; // e.g. tmux is not installed
  }
  return { stdout, stderr };
};

export const sessionsInfo = () => {
  const { stdout, stderr } = tmux([
    "list-panes",
    "-a",
    "-F\#{session_name},#{session_id}@#{window_name},#{window_index}@#{pane_index},#{pane_pid}",
  ]);
  if (stderr !== "") {
    console.error(stderr);
    return [];
  }

  const sessionsInternal = stdout
    .trim()
    .split("\n").map((e) => {
      const [sessionStr, windowStr, paneStr] = e.split("@");

      const [sessionName, sessionId] =
        ((arr) => [arr[0], parseInt(arr[1].split("$")[1])])(
          sessionStr.split(","),
        );
      const [windowName, windowIdx] = ((arr) => [arr[0], parseInt(arr[1])])(
        windowStr.split(","),
      );
      const [paneIdx, panePid] =
        ((arr) => [parseInt(arr[0]), parseInt(arr[1])])(paneStr.split(","));

      return {
        sessionName,
        sessionId,
        windowName,
        windowIdx,
        paneIdx,
        panePid,
      };
    });

  const processes = getProcesses();

  return sessionsInternal.reduce<Session[]>((acc, e) => {
    const subProcesses = processes.filter((p) => p.ppid === e.panePid).map(
      (p) => {
        return { command: p.command, processId: p.pid };
      },
    );
    const session = acc.find((s) => s.id === e.sessionId);
    if (!session) {
      acc.push({
        name: e.sessionName,
        id: e.sessionId,
        windows: [{
          index: e.windowIdx,
          name: e.windowName,
          panes: [
            {
              index: e.paneIdx,
              processId: e.panePid,
              subProcesses,
            },
          ],
        }],
      });
    } else {
      const window = session.windows.find((w) => w.index === e.windowIdx);
      if (!window) {
        session.windows.push({
          index: e.windowIdx,
          name: e.windowName,
          panes: [
            { index: e.paneIdx, processId: e.panePid, subProcesses },
          ],
        });
        acc.pop();
        acc.push(session);
      } else {
        session.windows.slice(-1)[0].panes.push(
          { index: e.paneIdx, processId: e.panePid, subProcesses },
        );
        acc.slice(-1)[0].windows.pop();
        acc.slice(-1)[0].windows.push(window);
      }
    }

    return acc;
  }, []);
};

const getProcesses = () => {
  const { stdout, status, error } = spawnSync(
    "ps",
    ["-A", "-o", "ppid=,pid=,comm="],
    { encoding: "utf8" },
  );
  if (error || status !== 0) {
    throw new Error("failed to get processes.", { cause: error });
  }

  return stdout.trim().split("\n").map((line) => {
    // comm comes last because it may contain spaces
    const [ppid, pid, ...command] = line.trim().split(/\s+/);
    return {
      ppid: parseInt(ppid),
      pid: parseInt(pid),
      command: command.join(" "),
    };
  });
};

interface Buffer {
  id: string;
  bytes: number;
  preview: string;
}

interface Session {
  name: string;
  id: number;
  windows: Readonly<Window>[];
}

interface Window {
  index: number;
  name: string;
  panes: Readonly<Pane>[];
}
interface Pane {
  index: number;
  processId: number;
  subProcesses: Readonly<SubProcess>[];
}

interface SubProcess {
  command: string;
  processId: number;
}
