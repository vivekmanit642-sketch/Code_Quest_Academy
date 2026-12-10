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

const curriculumFile = path.join(root,"data","courses","c","curriculum.json");
if (!fs.existsSync(curriculumFile)) {
  console.error("FAIL: C curriculum manifest is missing");
  process.exit(1);
}
const curriculum = JSON.parse(fs.readFileSync(curriculumFile,"utf8"));
if (!Array.isArray(curriculum.topics) || curriculum.topics.length !== 10) {
  console.error("FAIL: C curriculum manifest is incomplete");
  process.exit(1);
}
const questionCount = curriculum.topics.reduce((total,topic)=>{
  if (!Array.isArray(topic.questions) || topic.questions.length !== 10) {
    failures++;
  }
  return total+topic.questions.length;
},0);
if (failures) process.exit(1);
console.log(`PASS: C curriculum manifest validated with 10 topics and ${questionCount} questions`);
