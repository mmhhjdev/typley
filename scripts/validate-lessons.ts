import fs from 'node:fs';
import path from 'node:path';
import { LessonSchema } from '../src/features/lessons/schema';

function main() {
  const lessonsDir = path.resolve(process.cwd(), 'content', 'lessons');
  if (!fs.existsSync(lessonsDir)) {
    console.error('Missing content/lessons directory');
    process.exit(1);
  }

  const foundIds = new Set<number>();
  const stageDirs = fs
    .readdirSync(lessonsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name.startsWith('stage-'));

  let count = 0;
  for (const dir of stageDirs) {
    const fullDir = path.join(lessonsDir, dir.name);
    const files = fs.readdirSync(fullDir).filter((f) => f.endsWith('.json'));
    for (const file of files) {
      const filePath = path.join(fullDir, file);
      const raw = fs.readFileSync(filePath, 'utf-8');
      const parsed = LessonSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) {
        console.error(`Validation failed in ${filePath}:`, parsed.error.format());
        process.exit(1);
      }
      if (foundIds.has(parsed.data.id)) {
        console.error(`Duplicate lesson id ${parsed.data.id} in ${filePath}`);
        process.exit(1);
      }
      foundIds.add(parsed.data.id);
      count++;
    }
  }

  for (let i = 1; i <= 100; i++) {
    if (!foundIds.has(i)) {
      console.error(`Missing lesson id ${i} (expected 100 lessons). Run npm run generate:lessons.`);
      process.exit(1);
    }
  }

  console.log(`Validated ${count} Typlay lessons successfully.`);
}

main();
