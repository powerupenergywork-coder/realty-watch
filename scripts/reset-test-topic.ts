import 'dotenv/config';
import { db } from '../src/db/client.js';
import { digestRuns, sentItems } from '../src/db/schema.js';
import { eq } from 'drizzle-orm';

const topicId = 3;
await db.delete(sentItems).where(eq(sentItems.topicId, topicId));
await db.delete(digestRuns).where(eq(digestRuns.topicId, topicId));
console.log(`✅ Сброшена история для темы #${topicId}`);
