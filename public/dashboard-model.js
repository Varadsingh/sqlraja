export function summarizeProgress(lessons, completedIds) {
  const completed = new Set(Array.isArray(completedIds) ? completedIds : []);
  const count = lessons.filter(lesson => completed.has(lesson.id)).length;
  const next = lessons.find(lesson => !completed.has(lesson.id)) ?? null;
  return { count, total: lessons.length, percent: lessons.length ? Math.round(count / lessons.length * 100) : 0, next };
}
