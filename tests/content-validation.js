const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname,"..");
const subjects = JSON.parse(fs.readFileSync(path.join(root,"data","subjects.json"),"utf8"));
const availableIds = subjects.filter(subject => subject.available).map(subject => subject.id);
let failures = 0;

for (const id of availableIds) {
  const file = path.join(root,"data","courses",id,"lessons.json");
  if (!fs.existsSync(file)) {
    console.error(`FAIL: available subject ${id} has no course file`);
    failures++;
    continue;
  }
  const course = JSON.parse(fs.readFileSync(file,"utf8"));
  if (!course.subject?.id || !Array.isArray(course.chapters) || !course.chapters.length) {
    console.error(`FAIL: invalid course structure for ${id}`);
    failures++;
    continue;
  }
  for (const chapter of course.chapters) {
    for (const lesson of chapter.lessons) {
      if (!lesson.id || !lesson.code || !lesson.output || !lesson.algorithm || !lesson.quiz) {
        console.error(`FAIL: incomplete lesson ${lesson.id || "(missing id)"}`);
        failures++;
      }
    }
  }
  console.log(`PASS: ${id} course structure`);
}

if (failures) process.exit(1);
console.log(`PASS: ${availableIds.length} available course files validated`);
