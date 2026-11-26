import fs from 'node:fs';
import path from 'node:path';
import { LessonSchema, type Lesson } from '@/features/lessons/schema';

export function loadAllLessons(): Lesson[] {
  const baseDir = path.resolve(process.cwd(), 'content', 'lessons');
  if (!fs.existsSync(baseDir)) return [];

  const stages = fs
    .readdirSync(baseDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name.startsWith('stage-'))
    .sort((a, b) => {
      const numA = Number(a.name.replace('stage-', ''));
      const numB = Number(b.name.replace('stage-', ''));
      return numA - numB;
    });

  const lessons: Lesson[] = [];
  for (const stageDir of stages) {
    const dirPath = path.join(baseDir, stageDir.name);
    const files = fs
      .readdirSync(dirPath)
      .filter((f) => f.endsWith('.json'))
      .sort();

    for (const file of files) {
      const raw = fs.readFileSync(path.join(dirPath, file), 'utf-8');
      const parsed = LessonSchema.parse(JSON.parse(raw));
      lessons.push(parsed);
    }
  }

  return lessons.sort((a, b) => a.id - b.id);
}

export function loadLessonById(id: number): Lesson | null {
  const all = loadAllLessons();
  return all.find((l) => l.id === id) ?? null;
}
