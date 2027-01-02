// The Office prototype: who works there, what they are doing, and how they get around the floor.
// Everything is simulated for now. No DOM or React here.

export type WorkerStatus = "planning" | "working" | "review" | "break";

export interface Worker {
  id: string;
  name: string;
  role: string;
  project: string;
  task: string;
  status: WorkerStatus;
  /** How far along the task is, 0 to 100. */
  progress: number;
  /** Which desk is theirs. */
  desk: number;
  /** Which character they are. */
  look: number;
  /** Tasks waiting their turn, next one first. */
  queue?: string[];
  /** Approved tasks, newest first. */
  done?: string[];
  note?: string;
  /** What they may do without asking, by permission id. */
  access?: string[];
}

/** Nothing enforces these yet; they are choices for when Claude Code is connected. */
export const PERMISSIONS: readonly { id: string; name: string; about: string }[] = [
  { id: "read", name: "Read the project", about: "Open any file in their project." },
  { id: "edit", name: "Edit files", about: "Change files without asking each time." },
  { id: "run", name: "Run commands", about: "Run tests, builds and scripts." },
  { id: "web", name: "Use the web", about: "Look things up online." },
  { id: "push", name: "Open pull requests", about: "Push a branch and open it for review." },
];
const FIRST_ACCESS = ["read", "edit"];
export const accessOf = (worker: Worker): readonly string[] => worker.access ?? FIRST_ACCESS;
export const DONE_KEPT = 20;

export const STATUS_LABEL: Record<WorkerStatus, string> = {
  planning: "Planning",
  working: "Working",
  review: "Needs you",
  break: "On a break",
};

export const WORKER_NAMES = [
  "Juno",
  "Orion",
  "Vega",
  "Io",
  "Lyra",
  "Rigel",
  "Mira",
  "Atlas",
] as const;
export const WORKER_NAME_MAX = 24;
export const WORKER_TEXT_MAX = 120;
export const PLANNING_UNTIL = 12;

export interface Role {
  name: string;
  about: string;
  tasks: readonly string[];
  steps: readonly string[];
}

/** The jobs going, in the same order as the names: Juno does Frontend, Orion does Backend. */
export const ROLES: readonly Role[] = [
  {
    name: "Frontend",
    about: "Builds the pages and components people see, and keeps them tidy on a phone.",
    tasks: ["Build the settings page", "Tidy the mobile layout", "Add empty states"],
    steps: [
      "Read the page components",
      "Sketch the layout",
      "Write the component",
      "Check it on a phone size",
    ],
  },
  {
    name: "Backend",
    about: "Looks after the database, the endpoints and everything that has to be fast.",
    tasks: ["Add the sync endpoint", "Speed up the people query", "Write the migration"],
    steps: ["Read the schema", "Plan the change", "Write the query", "Run the tests"],
  },
  {
    name: "Design",
    about: "Explores a few directions, then polishes the one you pick.",
    tasks: ["Draw the onboarding flow", "Pick the icon set", "Polish the dashboard"],
    steps: [
      "Collect references",
      "Try three directions",
      "Refine the best one",
      "Export the assets",
    ],
  },
  {
    name: "Research",
    about: "Reads around a question and comes back with a short summary and sources.",
    tasks: ["Compare three competitors", "Summarise user feedback", "Size the market"],
    steps: ["Gather sources", "Take notes", "Compare the findings", "Write the summary"],
  },
  {
    name: "QA",
    about: "Tries to break things before your users do, and writes up what fails.",
    tasks: ["Test the sign-up flow", "Hunt for layout bugs", "Cover the calendar"],
    steps: ["List the cases", "Walk through each one", "Write up the failures", "Check the fixes"],
  },
  {
    name: "Writing",
    about: "Drafts docs, release notes and the words inside the product.",
    tasks: ["Write the release notes", "Draft the help page", "Tighten the landing copy"],
    steps: ["Read what changed", "Outline it", "Write a draft", "Cut it down"],
  },
  {
    name: "Operations",
    about: "Keeps deploys, dependencies and error logs under control.",
    tasks: ["Update the dependencies", "Speed up the build", "Sort the error log"],
    steps: ["Check what is running", "Plan the change", "Apply it", "Watch for errors"],
  },
  {
    name: "Data",
    about: "Answers questions with numbers and keeps the charts honest.",
    tasks: ["Chart weekly sign-ups", "Clean the import", "Find where people drop off"],
    steps: ["Pull the data", "Clean it up", "Look for the pattern", "Draw the chart"],
  },
];

export function roleOf(worker: Worker) {
  return ROLES.find((role) => role.name === worker.role) ?? ROLES[0]!;
}

export function sampleWorkers(): Worker[] {
  const row = (
    desk: number,
    role: number,
    project: string,
    status: WorkerStatus,
    progress: number,
  ): Worker => ({
    id: `sample-${desk}`,
    name: WORKER_NAMES[desk]!,
    role: ROLES[role]!.name,
    project,
    task: ROLES[role]!.tasks[0]!,
    status,
    progress,
    desk,
    look: desk,
  });
  return [
    row(0, 0, "Website", "working", 38),
    row(1, 1, "Mobile app", "working", 64),
    row(2, 2, "Website", "review", 100),
    row(3, 3, "Launch plan", "planning", 2),
  ];
}

export function freeDesk(workers: readonly Worker[]): number | null {
  const taken = new Set(workers.map((worker) => worker.desk));
  const desk = DESKS.findIndex((_, index) => !taken.has(index));
  return desk === -1 ? null : desk;
}

/** One beat of pretend work: plans turn into building, and finished tasks wait for a decision. */
export function tickWorker(worker: Worker, amount: number): Worker {
  if (worker.status !== "planning" && worker.status !== "working") return worker;
  const progress = Math.min(100, worker.progress + amount);
  const status = progress >= 100 ? "review" : progress >= PLANNING_UNTIL ? "working" : "planning";
  return { ...worker, progress, status };
}

export function addTask(worker: Worker, task: string): Worker {
  return { ...worker, queue: [...(worker.queue ?? []), task] };
}

export function dropTask(worker: Worker, index: number): Worker {
  return { ...worker, queue: (worker.queue ?? []).filter((_, at) => at !== index) };
}

/** Signs off what they finished; they pick up what is queued, or find something in their job. */
export function approve(worker: Worker): Worker {
  const { tasks } = roleOf(worker);
  const [queued, ...queue] = worker.queue ?? [];
  return {
    ...worker,
    task: queued ?? tasks[(tasks.indexOf(worker.task) + 1) % tasks.length]!,
    queue,
    done: [worker.task, ...(worker.done ?? [])].slice(0, DONE_KEPT),
    status: "planning",
    progress: 0,
  };
}

/** Pairs of people on the same project, who would need to talk to each other. */
export function teammates(workers: readonly Worker[]): [Worker, Worker][] {
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  return workers.flatMap((a, i) =>
    workers
      .slice(i + 1)
      .filter((b) => same(a.project, b.project))
      .map((b): [Worker, Worker] => [a, b]),
  );
}

export function askForChanges(worker: Worker): Worker {
  return { ...worker, status: "working", progress: 55 };
}

// --- The floor ---------------------------------------------------------------------------------

export const FLOOR_W = 400;
export const FLOOR_H = 248;

export type Facing = "down" | "up" | "left" | "right";
export interface Spot {
  x: number;
  y: number;
  facing: Facing;
  sitting: boolean;
}

const spot = (x: number, y: number, facing: Facing, sitting = false): Spot => ({
  x,
  y,
  facing,
  sitting,
});

/** Where each person sits, back to us; the desk and its screens are just above. */
export const DESKS: readonly Spot[] = [62, 108].flatMap((y) =>
  [238, 296, 354].map((x) => spot(x, y, "up", true)),
);
const TABLE: readonly Spot[] = [
  spot(274, 189, "down", true),
  spot(322, 189, "down", true),
  spot(298, 216, "up", true),
  spot(298, 189, "down", true),
  spot(274, 216, "up", true),
  spot(322, 216, "up", true),
];
const LOUNGE: readonly Spot[] = [
  spot(95, 175, "down", true),
  spot(28, 174, "up"),
  spot(113, 175, "down", true),
  spot(52, 174, "up"),
  spot(80, 222, "left"),
  spot(18, 222, "right"),
];
const YOUR_OFFICE: readonly Spot[] = [
  spot(88, 74, "left"),
  spot(122, 74, "left"),
  spot(98, 98, "left"),
  spot(62, 106, "up"),
  spot(130, 110, "left"),
  spot(30, 106, "up"),
];
export const YOUR_SEAT: Spot = spot(42, 62, "down", true);
export const ELEVATOR: Spot = spot(176, 76, "down");

export function spotFor(worker: Worker): Spot {
  const places = { planning: TABLE, working: DESKS, review: YOUR_OFFICE, break: LOUNGE };
  return places[worker.status][worker.desk]!;
}

const CELL = 8;
const COLS = FLOOR_W / CELL;
const ROWS = FLOOR_H / CELL;
type Box = readonly [x1: number, y1: number, x2: number, y2: number];
const OPEN: readonly Box[] = [
  [10, 42, 146, 116],
  [156, 72, 196, 240],
  [206, 42, 390, 116],
  [10, 160, 146, 238],
  [206, 160, 390, 238],
  // Doorways.
  [144, 86, 160, 104],
  [194, 86, 210, 104],
  [144, 198, 160, 216],
  [194, 198, 210, 216],
];
const SOLID: readonly Box[] = [
  ...DESKS.map((desk): Box => [desk.x - 24, desk.y - 26, desk.x + 24, desk.y - 6]),
  [18, 50, 66, 78],
  [128, 42, 146, 58],
  [256, 180, 338, 208],
  [10, 150, 68, 164],
  [82, 156, 126, 176],
  [28, 198, 66, 226],
];
const inside = (x: number, y: number, [x1, y1, x2, y2]: Box) =>
  x >= x1 && x <= x2 && y >= y1 && y <= y2;
const centre = (cell: number) => ({
  x: (cell % COLS) * CELL + CELL / 2,
  y: Math.floor(cell / COLS) * CELL + CELL / 2,
});
const WALKABLE: readonly boolean[] = Array.from({ length: COLS * ROWS }, (_, cell) => {
  const { x, y } = centre(cell);
  return OPEN.some((box) => inside(x, y, box)) && !SOLID.some((box) => inside(x, y, box));
});

function nearestCell(x: number, y: number): number {
  let best = 0;
  let distance = Infinity;
  WALKABLE.forEach((open, cell) => {
    if (!open) return;
    const at = centre(cell);
    const d = (at.x - x) ** 2 + (at.y - y) ** 2;
    if (d < distance) {
      distance = d;
      best = cell;
    }
  });
  return best;
}

/** The way from one place to another, around the walls and furniture. */
export function findPath(
  from: { x: number; y: number },
  to: { x: number; y: number },
): { x: number; y: number }[] {
  const start = nearestCell(from.x, from.y);
  const goal = nearestCell(to.x, to.y);
  const cameFrom = new Map<number, number>([[start, start]]);
  const queue = [start];
  for (let i = 0; i < queue.length && !cameFrom.has(goal); i++) {
    const cell = queue[i]!;
    const col = cell % COLS;
    for (const [next, ok] of [
      [cell - 1, col > 0],
      [cell + 1, col < COLS - 1],
      [cell - COLS, true],
      [cell + COLS, true],
    ] as const) {
      if (!ok || !WALKABLE[next] || cameFrom.has(next)) continue;
      cameFrom.set(next, cell);
      queue.push(next);
    }
  }
  const path = [{ x: to.x, y: to.y }];
  if (cameFrom.has(goal)) {
    for (let cell = goal; cell !== start; cell = cameFrom.get(cell)!) path.push(centre(cell));
    path.push(centre(start));
  }
  return path.reverse();
}

/** Someone's body on the floor; `worker` says where it should be heading. */
export interface Actor {
  x: number;
  y: number;
  facing: Facing;
  sitting: boolean;
  walking: boolean;
  target: Spot;
  path: { x: number; y: number }[];
}

export function placeActor(at: Spot): Actor {
  return { ...at, walking: false, target: at, path: [] };
}

const SPEED = 42;

export function moveActor(actor: Actor, target: Spot, seconds: number): void {
  if (actor.target !== target) {
    actor.target = target;
    actor.path = findPath(actor, target);
  }
  let left = SPEED * seconds;
  while (left > 0 && actor.path.length > 0) {
    const next = actor.path[0]!;
    const dx = next.x - actor.x;
    const dy = next.y - actor.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 0.01)
      actor.facing =
        Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
    if (distance <= left) {
      actor.x = next.x;
      actor.y = next.y;
      actor.path.shift();
      left -= distance;
    } else {
      actor.x += (dx / distance) * left;
      actor.y += (dy / distance) * left;
      left = 0;
    }
  }
  actor.walking = actor.path.length > 0;
  actor.sitting = !actor.walking && target.sitting;
  if (!actor.walking) actor.facing = target.facing;
}
