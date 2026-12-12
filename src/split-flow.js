function buildLevels(graph, source) {
  const level = Array(graph.length).fill(-1);
  const queue = [source];
  level[source] = 0;
  for (const from of queue) {
    for (const edge of graph[from]) {
      if (edge.capacity <= 0 || level[edge.to] !== -1) continue;
      level[edge.to] = level[from] + 1;
      queue.push(edge.to);
    }
  }
  return level;
}

async function maximizeFlow(graph, source, sink, checkpoint) {
  while (await checkpoint(true)) {
    const level = buildLevels(graph, source);
    if (level[sink] < 0) return;
    const next = Array(graph.length).fill(0);
    function push(id, amount) {
      if (id === sink) return amount;
      for (; next[id] < graph[id].length; next[id]++) {
        const edge = graph[id][next[id]];
        if (edge.capacity <= 0 || level[edge.to] !== level[id] + 1) continue;
        const sent = push(edge.to, Math.min(amount, edge.capacity));
        if (sent) {
          edge.capacity -= sent;
          graph[edge.to][edge.reverse].capacity += sent;
          return sent;
        }
      }
      return 0;
    }
    while (push(source, Infinity)) if (!(await checkpoint(false))) return;
  }
}

export async function allocateSplitMinutes({days, tasks, checkpoint, onProgress}) {
  const graph = [];
  const node = () => graph.push([]) - 1;
  const source = node(),
    sink = node();
  function connect(from, to, capacity) {
    const edge = {to, capacity, original: capacity, reverse: graph[to].length};
    graph[from].push(edge);
    graph[to].push({to: from, capacity: 0, reverse: graph[from].length - 1});
    return edge;
  }

  const ordered = [...tasks].sort((a, b) => a.end - b.end || a.key.localeCompare(b.key));
  const boundaries = ordered.flatMap((task) => [task.start, task.end]);
  const taskNodes = new Map();
  for (const task of ordered) {
    const id = node();
    connect(id, sink, task.minutes);
    taskNodes.set(task.key, id);
  }

  const slices = [];
  for (const day of days) {
    if (!(await checkpoint(true))) return null;
    onProgress({phase: 'arranging', day: day.day});
    if (day.budgetMinutes <= 0) continue;
    const dayNode = node();
    connect(source, dayNode, day.budgetMinutes);
    for (const interval of day.intervals) {
      const begin = Date.parse(interval.startAt),
        end = Date.parse(interval.endAt);
      const cuts = [...new Set([begin, end, ...boundaries.filter((value) => value > begin && value < end)])].sort(
        (a, b) => a - b
      );
      for (let i = 1; i < cuts.length; i++) {
        const start = cuts[i - 1],
          finish = cuts[i];
        const eligible = ordered.filter((task) => task.start <= start && task.end >= finish);
        if (!eligible.length) continue;
        const sliceNode = node(),
          capacity = (finish - start) / 60000;
        connect(dayNode, sliceNode, capacity);
        const assignments = eligible.map((task) => ({
          key: task.key,
          edge: connect(sliceNode, taskNodes.get(task.key), capacity)
        }));
        slices.push({start, assignments});
      }
    }
  }
  await maximizeFlow(graph, source, sink, checkpoint);
  const placements = [];
  for (const slice of slices) {
    let start = slice.start;
    for (const {key, edge} of slice.assignments) {
      const minutes = edge.original - edge.capacity;
      if (minutes > 0) {
        placements.push({key, start, minutes});
        start += minutes * 60000;
      }
    }
  }
  return placements;
}
