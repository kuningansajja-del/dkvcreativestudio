import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const path = new URL('../src/lib/academyCatalog.ts', import.meta.url);
const source = readFileSync(path, 'utf8');
const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const moduleUrl = `data:text/javascript;base64,${Buffer.from(output).toString('base64')}`;
const { ACADEMY_CATALOG, academyLessonContent } = await import(moduleUrl);
const migration = readFileSync(new URL('../supabase/migrations/20261210120000_phase3_creative_academies.sql', import.meta.url), 'utf8');

const expectedCodes = [
  'photography', 'product-photography', 'photojournalism', 'videography', 'cinematography',
  'short-film', 'live-streaming', 'audio-production', 'photo-editing', 'video-editing',
];
assert.equal(ACADEMY_CATALOG.length, 10, 'Must author all ten DKV academy modules.');
assert.deepEqual(ACADEMY_CATALOG.map((academy) => academy.code), expectedCodes, 'Academy code/order list is fixed.');
const academySeed = migration.match(/insert into public\.dkv_academy_catalog[\s\S]*?on conflict/)?.[0] ?? '';
const databaseAcademyCodes = [...academySeed.matchAll(/\('([a-z][a-z0-9-]+)',\d+,/g)].map((match) => match[1]);
assert.deepEqual(databaseAcademyCodes, expectedCodes, 'Database seed must contain the same ordered ten academy codes.');
const competencySeed = migration.match(/insert into public\.dkv_competency_catalog[\s\S]*?on conflict/)?.[0] ?? '';
const databaseCompetencies = [...competencySeed.matchAll(/\('([A-Z]{3}-\d{2})','([a-z][a-z0-9-]+)',/g)].map((match) => `${match[2]}:${match[1]}`).sort();
const authoredCompetencies = ACADEMY_CATALOG.flatMap((academy) => academy.competencies.map((item) => `${academy.code}:${item.code}`)).sort();
assert.deepEqual(databaseCompetencies, authoredCompetencies, 'Database competency seed must match the authored competency map.');

let lessonCount = 0;
let referenceCount = 0;
for (const academy of ACADEMY_CATALOG) {
  assert.ok(academy.title.trim().length >= 3 && academy.title.length <= 120, `${academy.code}: title length`);
  assert.ok(academy.description.length >= 10 && academy.description.length <= 3000, `${academy.code}: description length`);
  assert.ok(academy.outcomes.length >= 3, `${academy.code}: learning outcomes`);
  assert.ok(academy.competencies.length >= 3, `${academy.code}: competency map`);
  const competencyCodes = new Set(academy.competencies.map((item) => item.code));
  assert.equal(competencyCodes.size, academy.competencies.length, `${academy.code}: duplicate competency code`);
  assert.ok(academy.lessons.length >= 3, `${academy.code}: lesson count`);
  const mappedCodes = new Set();
  for (const lesson of academy.lessons) {
    lessonCount += 1;
    assert.ok(lesson.title.trim().length >= 2 && lesson.title.length <= 160, `${academy.code}: lesson title`);
    assert.ok(lesson.objective.length >= 10, `${academy.code}/${lesson.title}: objective`);
    assert.ok(lesson.materials.length >= 2, `${academy.code}/${lesson.title}: materials`);
    assert.ok(lesson.tutorial.length >= 3, `${academy.code}/${lesson.title}: tutorial steps`);
    assert.ok(lesson.demonstration.length >= 20, `${academy.code}/${lesson.title}: demonstration`);
    assert.ok(lesson.practiceSteps.length >= 3, `${academy.code}/${lesson.title}: practice steps`);
    assert.ok(lesson.evidence.length >= 10, `${academy.code}/${lesson.title}: evidence`);
    assert.ok(lesson.estimatedMinutes >= 1 && lesson.estimatedMinutes <= 600, `${academy.code}/${lesson.title}: duration`);
    assert.ok(lesson.competencyCodes.length > 0, `${academy.code}/${lesson.title}: competency mapping`);
    for (const code of lesson.competencyCodes) {
      assert.ok(competencyCodes.has(code), `${academy.code}/${lesson.title}: unknown competency ${code}`);
      mappedCodes.add(code);
    }
    const content = academyLessonContent(lesson);
    assert.ok(content.length <= 100_000, `${academy.code}/${lesson.title}: LMS lesson content limit`);
    for (const reference of lesson.references) {
      referenceCount += 1;
      const url = new URL(reference.url);
      assert.equal(url.protocol, 'https:', `${academy.code}: reference must use HTTPS`);
      assert.ok(reference.title.trim().length >= 2 && reference.title.length <= 160, `${academy.code}: reference title limit`);
    }
  }
  assert.deepEqual([...mappedCodes].sort(), [...competencyCodes].sort(), `${academy.code}: every competency must be covered by at least one lesson`);
  assert.ok(academy.quiz.questions.length >= 3 && academy.quiz.questions.length <= 10, `${academy.code}: quiz question count`);
  assert.equal(academy.quiz.questions.reduce((sum, question) => sum + question.points, 0), 100, `${academy.code}: quiz points must total 100`);
  assert.ok(academy.task.rubric.length >= 3, `${academy.code}: task rubric`);
  assert.ok(academy.project.rubric.length >= 3, `${academy.code}: project rubric`);
  assert.ok(academy.task.lessonIndex >= 0 && academy.task.lessonIndex < academy.lessons.length, `${academy.code}: task lesson index`);
  assert.ok(academy.project.lessonIndex >= 0 && academy.project.lessonIndex < academy.lessons.length, `${academy.code}: project lesson index`);
}

assert.equal(ACADEMY_CATALOG.reduce((sum, academy) => sum + academy.competencies.length, 0), 30, 'Expected three outcomes in each of ten academies.');
console.log(`Academy catalog valid: ${ACADEMY_CATALOG.length} academies, ${lessonCount} lessons, 30 competencies, ${referenceCount} HTTPS references.`);
