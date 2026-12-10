const state = {
  subjects: [], course: null, lesson: null, subjectId: "c",
  activeTab: "game", difficulty: 1, mistakes: 3, wrong: 0,
  selected: [], bank: [], restarts: 0, score: 0, completed: new Set(), curriculum: null,
  questionIndex: 0, topicIndex: 0, theoryDepth: "intermediate", language: "en",
  tabStates: {}, simIndex: 0, simTimer: null
};

const storageKey = "codeQuestAcademyProgress";
const progress = loadProgress();

async function init() {
  state.subjects = await fetchJson("data/subjects.json");
  renderSubjects();
  bindGlobalEvents();
  const hash = parseHash();
  await selectSubject(hash.subject || "c", hash.chapter, hash.lesson, false);
  if (hash.tab) switchTab(hash.tab);
}

async function fetchJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Could not load ${path}`);
  return response.json();
}

function renderSubjects(filter = "") {
  const list = document.querySelector("#subject-list");
  list.textContent = "";
  const navigationOrder = ["html","css","javascript","sql","python","java","php","w3css","c","cpp","csharp","howto","bootstrap","react","mysql","jquery","excel","xml","django","numpy","pandas","node","dsa","typescript","angular","angularjs","git","postgresql","mongodb","aspnet","ai","r","go","kotlin","swift","sass","vue","genai","scipy","aws","cyber","datascience","bash","rust"];
  const visibleSubjects = navigationOrder.map(id => state.subjects.find(subject => subject.id === id)).filter(Boolean);
  state.subjects
    .filter(subject => visibleSubjects.includes(subject) && subject.name.toLowerCase().includes(filter.toLowerCase()))
    .forEach(subject => {
      const button = document.createElement("button");
      button.className = `subject-btn${subject.id === state.subjectId ? " active" : ""}`;
      button.innerHTML = `<span aria-hidden="true">${subject.icon}</span>&nbsp; ${subject.name}`;
      button.addEventListener("click", () => {
        if (!subject.available) {
          state.subjectId = subject.id;
          renderSubjects(filter);
          renderComingSoon(subject);
        } else selectSubject(subject.id);
      });
      list.appendChild(button);
    });
  requestAnimationFrame(() => list.querySelector(".active")?.scrollIntoView({block:"nearest",inline:"center",behavior:"smooth"}));
}

async function selectSubject(subjectId, chapterId, lessonId, updateHash = true) {
  state.subjectId = subjectId;
  const subject = state.subjects.find(item => item.id === subjectId);
  if (!subject?.available) return renderComingSoon(subject);
  try {
    state.course = await fetchJson(`data/courses/${subjectId}/lessons.json`);
  } catch (error) {
    return renderLoadError(subject, error);
  }
  const subjectTitle=document.querySelector("#subject-title");
  const subjectIcon=document.querySelector("#subject-icon");
  const courseKicker=document.querySelector("#course-kicker");
  if(subjectTitle) subjectTitle.textContent=subject.name;
  if(subjectIcon) subjectIcon.textContent=subject.icon;
  if(courseKicker) courseKicker.textContent=subject.category;
  renderSubjects(document.querySelector("#global-search").value);
  await renderCurriculum(subjectId);
  const chapter = state.course.chapters[0];
  renderProgramOptions(chapter, lessonId);
  if (updateHash) updateHashLink();
}

function renderProgramOptions(chapter, lessonId) {
  const programSelect = document.querySelector("#program-select");
  if (programSelect) {
    programSelect.textContent = "";
    chapter.lessons.forEach(lesson => {
      const option = document.createElement("option");
      option.value = lesson.id; option.textContent = `Program ${lesson.number} · ${lesson.title}`;
      programSelect.appendChild(option);
    });
  }
  const lesson = chapter.lessons.find(item => item.id === lessonId) || chapter.lessons[0];
  programSelect.value = lesson.id;
  loadLesson(lesson);
}

function loadLesson(lesson) {
  state.lesson = lesson;
  state.questionIndex = 0;
  state.topicIndex = 0;
  state.selected = [];
  state.wrong = 0;
  state.score = 0;
  state.restarts = 0;
  state.simIndex = 0;
  stopSimulation();
  const lessonNumber=document.querySelector("#lesson-number");
  if(lessonNumber) lessonNumber.textContent=`PROGRAM ${lesson.number}`;
  const lessonTitle=document.querySelector("#lesson-title");
  if(lessonTitle) lessonTitle.textContent=lesson.title;
  if (state.subjectId === "c") {
    selectLoopQuestion(0);
    return;
  }
  renderQuestionSelector();
  renderGame();
  renderTheory();
  renderSimulation();
  renderPractice();
  renderQuiz();
  renderBook();
  updateHashLink();
}

function selectLoopQuestion(index) {
  state.questionIndex = index;
  const base = state.course.chapters[0].lessons.find(item => item.id === "c-loop");
  const resources = [
    {title:"Print 1 to 5",code:"#include <stdio.h>\n\nint main(void) {\n    int i;\n    for (i = 1; i <= 5; i++) {\n        printf(\"%d\\n\", i);\n    }\n    return 0;\n}",output:"1\n2\n3\n4\n5",algorithm:["Start","Initialize i to 1","Check i <= 5","Print i","Increase i","Repeat or stop"],question:"Print numbers from 1 to 5 using a for loop.",simulationType:"loop"},
    {title:"Print even numbers",code:"#include <stdio.h>\n\nint main(void) {\n    int i;\n    for (i = 2; i <= 20; i += 2) {\n        printf(\"%d \", i);\n    }\n    return 0;\n}",output:"2 4 6 8 10 12 14 16 18 20 ",algorithm:["Start","Initialize i to 2","Check i <= 20","Print i","Add 2","Repeat or stop"],question:"Print even numbers from 2 to 20.",simulationType:"loop"},
    {title:"Sum natural numbers",code:"#include <stdio.h>\n\nint main(void) {\n    int i, sum = 0;\n    for (i = 1; i <= 5; i++) {\n        sum += i;\n    }\n    printf(\"%d\", sum);\n    return 0;\n}",output:"15",algorithm:["Start","Set sum to 0","Initialize i to 1","Check i <= 5","Add i to sum","Update i","Print sum"],question:"Calculate the sum of natural numbers from 1 to 5.",simulationType:"sum"},
    {title:"Multiplication table",code:"#include <stdio.h>\n\nint main(void) {\n    int i, number = 7;\n    for (i = 1; i <= 10; i++) {\n        printf(\"%d x %d = %d\\n\", number, i, number * i);\n    }\n    return 0;\n}",output:"7 x 1 = 7\n7 x 2 = 14\n...\n7 x 10 = 70",algorithm:["Start","Choose number 7","Initialize i to 1","Check i <= 10","Print number multiplied by i","Update i","Repeat or stop"],question:"Generate the multiplication table for 7.",simulationType:"table"},
    {title:"Factorial",code:"#include <stdio.h>\n\nint main(void) {\n    int i, number = 5;\n    long long factorial = 1;\n    for (i = 1; i <= number; i++) {\n        factorial *= i;\n    }\n    printf(\"%lld\", factorial);\n    return 0;\n}",output:"120",algorithm:["Start","Set factorial to 1","Initialize i to 1","Check i <= 5","Multiply factorial by i","Update i","Print factorial"],question:"Calculate the factorial of 5.",simulationType:"factorial"},
    {title:"Sum even numbers",code:"#include <stdio.h>\n\nint main(void) {\n    int i, sum = 0;\n    for (i = 2; i <= 10; i += 2) {\n        sum += i;\n    }\n    printf(\"%d\", sum);\n    return 0;\n}",output:"30",algorithm:["Start","Set sum to 0","Initialize i to 2","Check i <= 10","Add i to sum","Add 2","Print sum"],question:"Calculate the sum of even numbers from 2 to 10.",simulationType:"sum"},
    {title:"Number pattern",code:"#include <stdio.h>\n\nint main(void) {\n    int row, column;\n    for (row = 1; row <= 5; row++) {\n        for (column = 1; column <= row; column++) {\n            printf(\"%d \", column);\n        }\n        printf(\"\\n\");\n    }\n    return 0;\n}",output:"1\n1 2\n1 2 3\n1 2 3 4\n1 2 3 4 5",algorithm:["Start","Initialize row to 1","Check row <= 5","Print columns 1 through row","Move to next row","Repeat or stop"],question:"Print a number pattern with increasing row lengths.",simulationType:"pattern"},
    {title:"Star pattern",code:"#include <stdio.h>\n\nint main(void) {\n    int row, column;\n    for (row = 1; row <= 5; row++) {\n        for (column = 1; column <= row; column++) {\n            printf(\"*\");\n        }\n        printf(\"\\n\");\n    }\n    return 0;\n}",output:"*\n**\n***\n****\n*****",algorithm:["Start","Initialize row to 1","Check row <= 5","Print row stars","Move to a new line","Repeat or stop"],question:"Print a right-triangle star pattern.",simulationType:"pattern"},
    {title:"Attendance report",code:"#include <stdio.h>\n\nint main(void) {\n    int student;\n    for (student = 1; student <= 5; student++) {\n        printf(\"Student %d: Present\\n\", student);\n    }\n    return 0;\n}",output:"Student 1: Present\nStudent 2: Present\nStudent 3: Present\nStudent 4: Present\nStudent 5: Present",algorithm:["Start","Initialize student to 1","Check student <= 5","Print a present entry","Update student","Repeat or stop"],question:"Generate a simple attendance report for five students.",simulationType:"loop"},
    {title:"Weekly sales total",code:"#include <stdio.h>\n\nint main(void) {\n    int day, sales[] = {120, 150, 90, 200, 180, 250, 220};\n    int total = 0;\n    for (day = 0; day < 7; day++) {\n        total += sales[day];\n    }\n    printf(\"%d\", total);\n    return 0;\n}",output:"1210",algorithm:["Start","Store seven sales values","Set total to 0","Visit each day","Add sales to total","Print total"],question:"Calculate the total sales recorded over seven days.",simulationType:"sum"}
  ];
  const resource = resources[index] || resources[0];
  state.lesson = {
    ...base,
    number:"01",
    title:resource.title,
    concept:"For Loop",
    question:resource.question,
    algorithm:resource.algorithm,
    code:resource.code,
    lines:resource.code.split("\n"),
    output:resource.output,
    simulation:[{line:3,vars:{i:"1"},message:resource.question},{line:5,vars:{i:"current value"},message:"Update and repeat"}],
    quiz:{question:`Which loop construct is used in this ${resource.title.toLowerCase()} program?`,options:["for loop","switch","union","struct"],answer:0,explanation:"The repeated work is controlled by a for loop."}
  };
  state.selected=[];state.wrong=0;state.score=0;state.restarts=0;
  renderQuestionSelector();
  renderGame();renderTheory();renderSimulation();renderPractice();renderQuiz();renderBook();updateHashLink();
}

function getPracticalQuestions() {
  const topic = state.curriculum?.topics?.[state.topicIndex];
  return topic?.questions || [];
}

function renderQuestionSelector() {
  const question = getPracticalQuestions()[state.questionIndex];
  const title=document.querySelector("#lesson-title");
  if (question && title) title.textContent = `Q${String(question.number).padStart(2,"0")} · ${question.title}`;
}

function bindGlobalEvents() {
  document.querySelector("#subject-left").addEventListener("click", () => scrollSubjects(-420));
  document.querySelector("#subject-right").addEventListener("click", () => scrollSubjects(420));
  document.querySelector("#engineering-menu").addEventListener("click", () => {
    const names = ["MATLAB","Digital Image Processing","Verilog","VLSI","Arduino","IoT","Digital Electronics"];
    const choice = prompt("Select Engineering Lab:\n" + names.join("\n"));
    if (!choice) return;
    const subject = state.subjects.find(item => item.name.toLowerCase() === choice.trim().toLowerCase()) ||
      {id:"engineering",name:choice.trim(),icon:"Lab",category:"Engineering"};
    renderComingSoon(subject);
  });
  document.querySelector("#sidebar-toggle")?.addEventListener("click", () => document.querySelector("#course-sidebar").classList.add("open"));
  document.querySelector("#sidebar-close")?.addEventListener("click", () => document.querySelector("#course-sidebar").classList.remove("open"));
  document.querySelector("#concept-search")?.addEventListener("input", event => renderCurriculumTree(event.target.value));
  document.querySelector("#concept-prev")?.addEventListener("click", () => navigateConcept(-1));
  document.querySelector("#concept-next")?.addEventListener("click", () => navigateConcept(1));
  document.querySelector("#global-search").addEventListener("input", event => renderSubjects(event.target.value));
  document.querySelectorAll(".tab").forEach(tab => tab.addEventListener("click", () => switchTab(tab.dataset.tab)));
  document.querySelector("#theme-toggle").addEventListener("click", toggleTheme);
  document.querySelector("#language-toggle").addEventListener("change", event => {
    state.language = event.target.value;
    renderTheory();
  });
  document.querySelector("#fullscreen-toggle").addEventListener("click", () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
  document.querySelector("#progress-open").addEventListener("click", openDashboard);
  document.querySelector("#progress-close").addEventListener("click", closeDashboard);
  document.querySelector("#drawer-overlay").addEventListener("click", closeDashboard);
  window.addEventListener("hashchange", async () => {
    const hash = parseHash();
    if (hash.subject && hash.subject !== state.subjectId) await selectSubject(hash.subject, hash.chapter, hash.lesson, false);
  });
  if (localStorage.getItem("cq-theme")) document.documentElement.dataset.theme = "dark";
}

function scrollSubjects(amount) { document.querySelector("#subject-list").scrollBy({left:amount,behavior:"smooth"}); }

async function renderCurriculum(subjectId) {
  if (subjectId !== "c") {
    state.curriculum = null;
    document.querySelector("#curriculum-tree").innerHTML = `<div style="font-size:12px;color:var(--muted);padding:10px 6px">Verified curriculum is available for C. Other courses are planned.</div>`;
    return;
  }
  try {
    state.curriculum = await fetchJson("data/courses/c/curriculum.json");
    renderCurriculumTree();
  } catch (error) {
    document.querySelector("#curriculum-tree").innerHTML = `<div style="font-size:12px;color:var(--red);padding:10px 6px">${escapeHtml(error.message)}</div>`;
  }
}

function renderCurriculumTree(filter = "") {
  const tree = document.querySelector("#curriculum-tree");
  if (!tree || !state.curriculum) return;
  const query = filter.trim().toLowerCase();
  tree.textContent = "";
  state.curriculum.topics.forEach((topic, topicIndex) => {
    if (query && !topic.title.toLowerCase().includes(query) && !topic.questions.some(question => question.title.toLowerCase().includes(query))) return;
    const section = document.createElement("div");
    section.className = `chapter${topicIndex === state.topicIndex ? " open" : ""}`;
    section.innerHTML = `<button class="chapter-row">${String(topic.number).padStart(2,"0")} · ${escapeHtml(topic.title)}<span>⌄</span></button><div class="concept-list"></div>`;
    const list = section.querySelector(".concept-list");
    topic.questions.forEach((question, questionIndex) => {
      const button = document.createElement("button");
      button.className = `concept-button${topicIndex === state.topicIndex && questionIndex === state.questionIndex ? " active" : ""}`;
      button.textContent = `${String(question.number).padStart(2,"0")} · ${question.title}`;
      button.addEventListener("click", () => {
        section.classList.add("open");
        state.topicIndex = topicIndex;
        state.questionIndex = questionIndex;
        if (topic.status === "complete" && topicIndex === 0) {
          selectLoopQuestion(questionIndex);
        } else {
          renderConceptPlaceholder(topic, question);
        }
        document.querySelector("#course-sidebar").classList.remove("open");
        renderCurriculumTree(filter);
      });
      list.appendChild(button);
    });
    section.querySelector(".chapter-row").addEventListener("click", () => section.classList.toggle("open"));
    tree.appendChild(section);
  });
}

function navigateConcept(direction) {
  if (!state.curriculum) return;
  const topic = state.curriculum.topics[state.topicIndex];
  const nextIndex = Math.max(0, Math.min(topic.questions.length - 1, state.questionIndex + direction));
  if (topic.status === "complete") {
    state.questionIndex = nextIndex;
    selectLoopQuestion(nextIndex);
  } else renderConceptPlaceholder(topic, topic.questions[nextIndex]);
  renderCurriculumTree(document.querySelector("#concept-search")?.value || "");
}

function renderConceptPlaceholder(topic, question) {
  const title=document.querySelector("#lesson-title");
  if(title) title.textContent = `Q${String(question.number).padStart(2,"0")} · ${question.title}`;
  document.querySelector("#game-panel").innerHTML = `<article class="theory-card"><h3>${escapeHtml(topic.title)}</h3><p>${escapeHtml(question.title)} content is planned for a future development batch.</p></article>`;
  switchTab("game");
}

function switchTab(tabName) {
  state.activeTab = tabName;
  document.querySelectorAll(".tab").forEach(tab => tab.classList.toggle("active", tab.dataset.tab === tabName));
  document.querySelectorAll(".tab-panel").forEach(panel => panel.classList.toggle("active", panel.id === `${tabName}-panel`));
  updateHashLink();
}

function renderGame() {
  const lesson = state.lesson;
  const panel = document.querySelector("#game-panel");
  const lives = Math.max(0, state.mistakes - state.wrong);
  const progress = lesson.lines ? Math.round(state.selected.length / lesson.lines.filter(Boolean).length * 100) : 0;
  panel.innerHTML = `
    <div class="question-heading"><span>Q${String(state.questionIndex+1).padStart(2,"0")}</span><strong>${escapeHtml(lesson.question)}</strong></div>
    <div class="game-settings">
      <label>Difficulty<select id="game-difficulty"><option value="1" ${state.difficulty===1?"selected":""}>1 · Beginner</option><option value="2" ${state.difficulty===2?"selected":""}>2 · Easy</option><option value="3" ${state.difficulty===3?"selected":""}>3 · Medium</option><option value="4" ${state.difficulty===4?"selected":""}>4 · Hard</option><option value="5" ${state.difficulty===5?"selected":""}>5 · Expert</option></select></label>
      <label>Mistakes<select id="game-mistakes"><option ${state.mistakes===0?"selected":""}>0</option><option ${state.mistakes===1?"selected":""}>1</option><option ${state.mistakes===2?"selected":""}>2</option><option ${state.mistakes===3?"selected":""}>3</option><option ${state.mistakes===4?"selected":""}>4</option><option ${state.mistakes===5?"selected":""}>5</option></select></label>
    </div>
    <div class="game-layout">
      <div class="game-column left-column">
        <article class="lesson-card algorithm-panel">
          <div class="game-panel-head"><h3>Algorithm</h3><button class="collapse-btn" aria-label="Collapse algorithm">−</button></div>
          <div class="algorithm"><ol>${lesson.algorithm.map(step => `<li>${escapeHtml(step)}</li>`).join("")}</ol></div>
        </article>
        <article class="lesson-card flowchart-panel">
          <div class="game-panel-head"><h3>Flowchart</h3><button class="collapse-btn" aria-label="Collapse flowchart">−</button></div>
          <div class="flowchart">${flowchartSvg(lesson.concept)}</div>
        </article>
      </div>
      <div class="game-column right-column">
        <article class="game-card code-bank-panel">
          <div class="game-panel-head"><h3>Random Code Bank</h3><div class="status-pills"><span class="pill danger">♥ ${lives}</span><span class="pill">↻ ${state.restarts}</span><span class="pill score">${state.score} XP</span></div></div>
          <div id="token-bank" class="token-bank"></div>
        </article>
        <article class="game-card code-editor-panel">
          <div class="game-panel-head"><h3>Code Editor</h3><span class="pill" id="arrange-progress">${progress}%</span></div>
          <div id="editor-box" class="editor-box"></div>
          <div class="editor-actions"><button class="action-btn" data-game-action="undo">Undo</button><button class="action-btn" data-game-action="hint">Hint</button></div>
        </article>
      </div>
    </div>
    <div class="game-navigation"><button class="action-btn" data-game-action="previous">Previous</button><button class="action-btn" data-game-action="restart">Restart</button><button class="action-btn primary" data-game-action="run">Run</button><button class="action-btn" data-game-action="next">Next</button></div>
    <div class="mentor"><div class="mentor-avatar">${mentorSvg("welcome")}</div><div class="mentor-copy"><div class="mentor-name">Dr. Vivek Tiwari — Virtual Mentor</div><div id="mentor-message" class="mentor-message">Welcome! First understand the logic, then arrange the code.</div></div><div class="mentor-controls"><button id="mentor-speak" title="Speak">🔊</button></div></div>`;
  buildTokens();
  renderEditor();
  panel.querySelectorAll("[data-game-action]").forEach(button => button.addEventListener("click", () => gameAction(button.dataset.gameAction)));
  panel.querySelectorAll(".collapse-btn").forEach(button => button.addEventListener("click", () => {
    const card = button.closest(".lesson-card");
    card.classList.toggle("collapsed");
  }));
  panel.querySelector("#game-difficulty")?.addEventListener("change", event => {
    state.difficulty=Number(event.target.value);renderGame();
  });
  panel.querySelector("#game-mistakes")?.addEventListener("change", event => {
    state.mistakes=Number(event.target.value);state.wrong=0;renderGame();
  });
  panel.querySelector("#mentor-speak")?.addEventListener("click", speakMentor);
}

function buildTokens() {
  const lines = state.lesson.lines;
  let tokens;
  if (state.difficulty === 1) {
    tokens = lines.filter(line => line.trim()).map((line, i) => ({id:`t${i}`,text:line,expected:i,blank:false}));
  }
  else {
    tokens = [];
    lines.forEach((line, lineIndex) => {
      if (!line) return;
      const pieces = state.difficulty <= 2 ? splitLineBlock(line, state.difficulty) : line.match(/"(?:[^"\\]|\\.)*"|\/\/.*|\b\d+\b|[A-Za-z_][A-Za-z0-9_]*|[^\s]/g) || [line];
      pieces.forEach((piece, pieceIndex) => tokens.push({id:`t${lineIndex}-${pieceIndex}`,text:piece,expected:`${lineIndex}:${pieceIndex}`,lineIndex,pieceIndex}));
    });
  }
  if (state.difficulty === 5) {
    const distractors = [`wrongVar`, `=`, `break;`, `i--`, `printf("x");`, `true`];
    distractors.slice(0,4).forEach((text,i) => tokens.push({id:`d${i}`,text,expected:null,distractor:true}));
  }
  state.bank = shuffle([...tokens]);
  const bank = document.querySelector("#token-bank");
  if (!bank) return;
  bank.textContent = "";
  state.bank.forEach(token => {
    const button = document.createElement("button");
    button.className = "token"; button.textContent = token.text || "↵";
    button.addEventListener("click", () => selectToken(token));
    bank.appendChild(button);
  });
}

function splitLineBlock(line, level) {
  if (level === 2) {
    const parts = line.match(/(?:printf\([^;]+\)|for\s*\([^)]*\)|int\s+\w+|return\s+\d+|#include\s+<[^>]+>)/g);
    return parts || [line];
  }
  return [line];
}

function selectToken(token) {
  if (token.distractor) return wrongSelection(token);
  const expected = state.difficulty === 1 ? state.selected.length : state.selected.length;
  if (state.difficulty === 1) {
    if (token.expected !== expected) return wrongSelection(token);
  } else {
    const sequence = state.lesson.lines.filter(Boolean).flatMap((line, lineIndex) =>
      (line.match(/"(?:[^"\\]|\\.)*"|\/\/.*|\b\d+\b|[A-Za-z_][A-Za-z0-9_]*|[^\s]/g) || [line]).map((piece,pieceIndex) => `${lineIndex}:${pieceIndex}`)
    );
    if (token.expected !== sequence[expected]) return wrongSelection(token);
  }
  state.selected.push(token);
  state.score += 4;
  state.bank = state.bank.filter(item => item.id !== token.id);
  const selectedButton = [...document.querySelectorAll(".token")].find(button => button.textContent === token.text && !button.classList.contains("used"));
  selectedButton?.remove();
  setMentor("Excellent! You selected the correct token.", "correct");
  renderEditor();
  if (state.difficulty === 1 && state.selected.length >= state.lesson.lines.filter(Boolean).length) {
    completeChallenge();
  } else if (state.difficulty > 1) {
    const sequence = state.lesson.lines.filter(Boolean).flatMap((line, lineIndex) =>
      (line.match(/"(?:[^"\\]|\\.)*"|\/\/.*|\b\d+\b|[A-Za-z_][A-Za-z0-9_]*|[^\s]/g) || [line]).map((piece,pieceIndex) => `${lineIndex}:${pieceIndex}`)
    );
    if (state.selected.length >= sequence.length) completeChallenge();
  }
}

function wrongSelection(token) {
  state.wrong++;
  setMentor(state.wrong > state.mistakes ? "Don't give up. Try once more." : "Think again. Check the algorithm carefully.", "wrong");
  const buttons = [...document.querySelectorAll(".token")];
  const button = buttons.find(item => item.textContent === token.text);
  button?.classList.add("wrong");
  setTimeout(() => button?.classList.remove("wrong"), 500);
  if (state.wrong > state.mistakes) {
    state.restarts++;
    state.wrong = 0; state.selected = []; state.score = 0;
    setTimeout(() => { buildTokens(); renderEditor(); setMentor("The challenge restarted with fresh code. You can try again!", "restart"); }, 650);
  }
  renderStatus();
}

function gameAction(action) {
  if (action === "previous") {
    if (state.questionIndex > 0) selectLoopQuestion(state.questionIndex - 1);
    else setMentor("This is the first question.","welcome");
  }
  if (action === "next") {
    if (state.questionIndex < 9) selectLoopQuestion(state.questionIndex + 1);
    else setMentor("This is the last question in Topic 01.","welcome");
  }
  if (action === "undo" && state.selected.length) {
    const removed = state.selected.pop();
    state.bank.push(removed); state.score = Math.max(0,state.score-4); setMentor("One step undone. Continue arranging carefully.","welcome"); buildTokens(); renderEditor();
  }
  if (action === "restart") {
    state.restarts++; state.wrong=0; state.selected=[]; state.score=0; setMentor("Challenge restarted. Read the algorithm before choosing.","restart"); buildTokens(); renderEditor();
  }
  if (action === "hint") setMentor(state.lesson.hints[Math.floor(Math.random()*state.lesson.hints.length)],"hint");
  if (action === "run") runChallenge();
  renderStatus();
}

function runChallenge() {
  const complete = state.difficulty === 1
    ? state.selected.length === state.lesson.lines.filter(Boolean).length
    : state.selected.length >= 2;
  if (complete) completeChallenge();
  else setMentor("Arrange the code first, then run it.","hint");
}

function completeChallenge() {
  const key = `${state.subjectId}:${state.lesson.id}:${state.difficulty}`;
  if (!progress.completed[key]) progress.completed[key] = true, progress.xp += 20, progress.completedCount++;
  progress.attempts++;
  saveProgress();
  state.score += 100;
  setMentor("Congratulations! You have completed this programming challenge.","success");
  renderStatus();
  const editor = document.querySelector("#editor-box");
  if (editor) editor.innerHTML = highlightedCode(state.lesson.code);
  document.querySelector("#arrange-progress").textContent = "100%";
  document.querySelector(".game-card .primary")?.classList.replace("primary","success");
}

function renderEditor() {
  const editor = document.querySelector("#editor-box");
  if (!editor) return;
  if (!state.selected.length) { editor.innerHTML = `<span class="line-number">1</span><span class="line-code"> </span>`; return; }
  if (state.difficulty === 1) {
    const visible = state.selected.map(token => token.text);
    editor.textContent = visible.join("\n");
  } else {
    editor.textContent = state.selected.map(token => token.text).join(" ");
  }
  const progress = state.lesson.lines ? Math.min(100, Math.round(state.selected.length / state.lesson.lines.filter(Boolean).length * 100)) : 0;
  document.querySelector("#arrange-progress").textContent = `${progress}%`;
}

function renderStatus() {
  const lives = document.querySelector(".pill.danger");
  if (lives) lives.textContent = `♥ ${Math.max(0,state.mistakes-state.wrong)} lives`;
  const restart = document.querySelector(".pill:not(.danger):not(.score)");
  if (restart) restart.textContent = `↻ ${state.restarts}`;
  const score = document.querySelector(".pill.score");
  if (score) score.textContent = `${state.score} XP`;
}

function setMentor(message, expression) {
  const text = document.querySelector("#mentor-message");
  if (text) text.textContent = message;
  const avatar = document.querySelector(".mentor-avatar");
  if (avatar) avatar.innerHTML = mentorSvg(expression);
}

function mentorSvg(expression) {
  const eye = expression === "wrong" ? "•" : "●";
  const smile = expression === "success" || expression === "correct" ? "M25 35 Q31 42 37 35" : "M26 38 Q31 35 36 38";
  return `<svg viewBox="0 0 60 60" role="img" aria-label="Virtual mentor"><circle cx="30" cy="30" r="27" fill="#dbeafe"/><circle cx="30" cy="27" r="17" fill="#f4bf96"/><path d="M14 24 Q16 5 31 8 Q47 7 47 24 Q38 16 14 24" fill="#334155"/><circle cx="23" cy="27" r="2" fill="#334155"/><circle cx="37" cy="27" r="2" fill="#334155"/><path d="${smile}" fill="none" stroke="#334155" stroke-width="2"/><path d="M16 46 Q30 54 44 46 L48 60H12Z" fill="#2563eb"/></svg>`;
}

function speakMentor() {
  if (!("speechSynthesis" in window)) return;
  const message = document.querySelector("#mentor-message")?.textContent;
  speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(message));
}

function flowchartSvg(concept) {
  return `<svg viewBox="0 0 360 200" role="img" aria-label="${escapeHtml(concept)} flowchart">
    <defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#64748b"/></marker></defs>
    <rect x="145" y="8" rx="20" width="70" height="28" fill="#dcfce7" stroke="#16a34a"/><text x="180" y="26" text-anchor="middle" font-size="11">Start</text>
    <path d="M180 36V48" stroke="#64748b" marker-end="url(#arrow)"/>
    <rect x="125" y="50" width="110" height="34" rx="4" fill="#eaf1ff" stroke="#2563eb"/><text x="180" y="71" text-anchor="middle" font-size="10">Initialize i = 1</text>
    <path d="M180 84V96" stroke="#64748b" marker-end="url(#arrow)"/>
    <polygon points="180,98 235,125 180,152 125,125" fill="#fef3c7" stroke="#f59e0b"/><text x="180" y="122" text-anchor="middle" font-size="9">i <= 5?</text>
    <path d="M235 125H292V70H235" fill="none" stroke="#64748b" marker-end="url(#arrow)"/><text x="258" y="114" font-size="9">Yes</text>
    <rect x="125" y="166" width="110" height="28" rx="4" fill="#eaf1ff" stroke="#2563eb"/><text x="180" y="184" text-anchor="middle" font-size="9">Print i</text>
    <path d="M180 152V166" stroke="#64748b" marker-end="url(#arrow)"/>
    <path d="M125 180H80V125H125" fill="none" stroke="#64748b" marker-end="url(#arrow)"/><text x="94" y="155" font-size="9">Update i</text>
  </svg>`;
}

function renderTheory() {
  const lesson = state.lesson;
  const depthText = {
    basic:"A for loop repeats one action a known number of times. A bottle-filling machine can fill one bottle, update the counter, then repeat until the selected number is reached.",
    intermediate:"A for loop combines initialization, condition checking and update in one statement. Initialization runs once, the condition controls repetition, and the update runs after each body execution.",
    advanced:"The loop is equivalent to initialization followed by repeated condition checks and state updates. For integer i, cost is linear in the number of iterations; changing i by larger increments changes the iteration count."
  };
  const english = depthText[state.theoryDepth];
  const hindi = "for लूप ज्ञात पुनरावृत्ति संख्या के लिए एक क्रिया को बार-बार चलाता है। पहले i को प्रारंभ करें, शर्त जांचें, और प्रत्येक पुनरावृत्ति के बाद i बढ़ाएं।";
  const content = state.language === "hi" ? `<div class="bilingual-block hindi">${hindi}</div>` :
    state.language === "bilingual" ? `<div class="theory-bilingual"><div class="bilingual-block">${english}</div><div class="bilingual-block hindi">${hindi}</div></div>` :
    `<p>${english}</p>`;
  document.querySelector("#theory-panel").innerHTML = `
    <div class="theory-toolbar"><label>Theory <select id="theory-depth"><option value="basic">Basic</option><option value="intermediate" ${state.theoryDepth==="intermediate"?"selected":""}>Intermediate</option><option value="advanced" ${state.theoryDepth==="advanced"?"selected":""}>Advanced</option></select></label></div>
    <article class="theory-card"><div class="theory-hero"><div><p class="problem-title">Illustrated theory · ${escapeHtml(lesson.concept)}</p><h2>01 — Understanding ${escapeHtml(lesson.concept)}</h2>${content}</div><div class="theory-illustration"><svg width="220" height="150" viewBox="0 0 220 150" role="img" aria-label="Bottle filling loop"><circle cx="38" cy="75" r="20" fill="#2563eb"/><path d="M75 75H160" stroke="#64748b" stroke-width="5" marker-end="url(#arrow2)"/><defs><marker id="arrow2" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#64748b"/></marker></defs><rect x="164" y="45" width="42" height="60" rx="6" fill="#dcfce7" stroke="#16a34a"/><text x="185" y="80" text-anchor="middle" font-size="12">Repeat</text></svg></div></div>
    <div class="theory-grid"><section class="theory-section"><h3>02 — Real-life story</h3><p>An automatic bottle-filling machine fills one bottle, updates the completed counter, and repeats until the target is reached.</p></section><section class="theory-section"><h3>03 — Working principle</h3><ol><li>Initialize i</li><li>Check i <= 5</li><li>Fill and print i</li><li>Update i</li></ol></section><section class="theory-section"><h3>10 — Complete program</h3><pre><code>${escapeHtml(lesson.code)}</code></pre></section></div></article>`;
  document.querySelector("#theory-depth")?.addEventListener("change", event => {
    state.theoryDepth = event.target.value;
    renderTheory();
  });
}

function renderSimulation() {
  const lesson = state.lesson;
  document.querySelector("#simulation-panel").innerHTML = `
    <article class="simulation-card"><div class="panel-head"><h3>Live execution laboratory</h3><span class="pill" id="sim-step">Step 1</span></div>
      <div class="simulation-lab">
        <section class="simulation-panel"><h3>A · Input Parameters</h3><div class="simulation-panel-body"><label>Number of bottles<br><input id="bottle-count" type="number" min="1" max="10" value="5"></label><label>Speed<br><input id="sim-speed" type="range" min="300" max="1800" value="900"></label></div></section>
        <section class="simulation-panel simulation-code-panel"><h3>B · Active Source Code</h3><div id="simulation-code" class="simulation-panel-body simulation-code">${lesson.lines.map((line,i)=>`<div data-sim-line="${i}" class="${i===0?"active-line":""}">${i+1}. ${escapeHtml(line||" ")}</div>`).join("")}</div></section>
        <section class="simulation-panel simulation-main"><h3>C · Bottle-Filling Visualization</h3><div id="bottle-grid" class="simulation-panel-body loop-bottles"></div></section>
        <section class="simulation-panel"><h3>D · Variable and Memory Table</h3><div id="simulation-vars" class="simulation-panel-body"></div></section>
        <section class="simulation-panel simulation-flow"><h3>E · Execution Flowchart</h3><div class="simulation-panel-body">${flowchartSvg(lesson.concept)}</div></section>
        <section class="simulation-panel simulation-output"><h3>F · Output Terminal</h3><pre id="simulation-output" class="simulation-panel-body practice-output"></pre></section>
        <section class="simulation-panel simulation-trace"><h3>G · Execution Trace</h3><div id="simulation-trace" class="simulation-panel-body"></div></section>
      </div>
      <div class="simulation-controls"><button class="action-btn primary" id="sim-run">▶ Run</button><button class="action-btn" id="sim-pause">Ⅱ Pause</button><button class="action-btn" id="sim-prev">‹ Previous</button><button class="action-btn" id="sim-next">Next ›</button><button class="action-btn" id="sim-reset">↻ Reset</button></div>
      <p style="font-size:11px;color:var(--muted)">Educational simulation — not output from an actual C compiler.</p></article>`;
  renderSimStep();
  document.querySelector("#sim-run").addEventListener("click", runSimulation);
  document.querySelector("#sim-pause").addEventListener("click", () => stopSimulation());
  document.querySelector("#bottle-count").addEventListener("change", () => {stopSimulation();state.simIndex=0;renderSimStep();});
  document.querySelector("#sim-prev").addEventListener("click", () => {state.simIndex=Math.max(0,state.simIndex-1);renderSimStep();});
  document.querySelector("#sim-next").addEventListener("click", () => {
    const count=document.querySelector("#bottle-count")?Math.max(1,Math.min(10,Number(document.querySelector("#bottle-count").value)||5)):5;
    const length=lesson.id==="c-loop"?count+2:lesson.simulation.length;
    state.simIndex=Math.min(length-1,state.simIndex+1);renderSimStep();
  });
  document.querySelector("#sim-reset").addEventListener("click", () => {stopSimulation();state.simIndex=0;renderSimStep();});
}

function renderSimStep() {
  const lesson = state.lesson;
  const countInput = document.querySelector("#bottle-count");
  const count = countInput ? Math.max(1, Math.min(10, Number(countInput.value)||5)) : 5;
  const customSteps = Array.from({length: count+2}, (_,index) => {
    if (index === 0) return {line:3,vars:{i:"undefined"},message:"Start main()"};
    if (index === count+1) return {line:5,vars:{i:"out of range"},message:`Stop after ${count} bottles`};
    return {line:5,vars:{i:index},message:`Fill bottle ${index}`};
  });
  const step = (lesson.id === "c-loop" ? customSteps : lesson.simulation)[state.simIndex];
  if (!step) return;
  document.querySelectorAll("[data-sim-line]").forEach(line => line.classList.toggle("active-line", Number(line.dataset.simLine) === step.line));
  document.querySelector("#sim-step").textContent = `Step ${state.simIndex+1}`;
  document.querySelector("#simulation-vars").innerHTML = `<strong>${escapeHtml(step.message)}</strong>${Object.entries(step.vars).map(([key,value])=>`<div class="var-row"><span>${escapeHtml(key)}</span><strong>${escapeHtml(String(value))}</strong></div>`).join("")}`;
  const grid=document.querySelector("#bottle-grid");
  if(grid) grid.innerHTML=Array.from({length:count},(_,i)=>`<div class="bottle ${typeof step.vars.i==="number"&&i+1<=step.vars.i?"filled":""}"></div>`).join("");
  document.querySelector("#simulation-output").textContent=typeof step.vars.i==="number"?Array.from({length:step.vars.i},(_,i)=>i+1).join("\n"):"";
  document.querySelector("#simulation-trace").textContent=`Step ${state.simIndex+1}: ${step.message}`;
}

function runSimulation() {
  stopSimulation();
  const countInput=document.querySelector("#bottle-count");
  const count=countInput?Math.max(1,Math.min(10,Number(countInput.value)||5)):5;
  const length=state.lesson.id==="c-loop"?count+2:state.lesson.simulation.length;
  state.simIndex=0;
  renderSimStep();
  const speed=document.querySelector("#sim-speed")?Number(document.querySelector("#sim-speed").value):900;
  state.simTimer=setInterval(()=>{
    if(state.simIndex>=length-1)return stopSimulation();
    state.simIndex++;
    renderSimStep();
  },speed);
}
function stopSimulation() { if (state.simTimer) clearInterval(state.simTimer); state.simTimer=null; }

function renderPractice() {
  const lesson = state.lesson;
  document.querySelector("#practice-panel").innerHTML = `<article class="practice-card"><div class="panel-head"><h3>Independent Practice</h3><span class="pill">Browser editor</span></div><textarea id="practice-editor" class="practice-editor" spellcheck="false">${escapeHtml(lesson.code)}</textarea><div class="editor-actions"><button class="action-btn" id="practice-reset">Reset</button><button class="action-btn primary" id="practice-run">Run sample</button><button class="action-btn" id="practice-copy">Copy</button></div><pre id="practice-output" class="practice-output">Expected output:\n${escapeHtml(lesson.output)}</pre></article>`;
  document.querySelector("#practice-reset").addEventListener("click",()=>document.querySelector("#practice-editor").value=lesson.code);
  document.querySelector("#practice-copy").addEventListener("click",()=>navigator.clipboard?.writeText(document.querySelector("#practice-editor").value));
  document.querySelector("#practice-run").addEventListener("click",()=>{document.querySelector("#practice-output").textContent=`Educational preview — native execution is not available.\n\nExpected output:\n${lesson.output}`});
}

function renderQuiz() {
  const source = state.lesson.quiz;
  const quizzes = [
    source,
    {question:"Which loop part runs only once?",options:["Condition","Initialization","Update","Loop body"],answer:1,explanation:"The initialization expression runs once before the loop starts."},
    {question:"What happens after the loop body when i++ is used?",options:["i is reset","i is checked before increment","i increases by 1","The program stops"],answer:2,explanation:"i++ increases i by one after the loop body."},
    {question:"When does for (i = 1; i <= 5; i++) stop?",options:["When i is 5","When i becomes 6","Before i is 1","Never"],answer:1,explanation:"The condition becomes false when i is 6."},
    {question:"True or false: the update step initializes i.",options:["True","False"],answer:1,explanation:"Initialization creates or assigns i before the loop; the update changes i after each iteration."}
  ];
  document.querySelector("#quiz-panel").innerHTML = `<article class="quiz-card"><p class="problem-title">Knowledge check · ${quizzes.length} questions</p><div id="quiz-list">${quizzes.map((quiz,index)=>`<section style="border-top:1px solid var(--line);padding-top:12px;margin-top:12px"><h2>${index+1}. ${escapeHtml(quiz.question)}</h2><div class="quiz-options">${quiz.options.map((option,i)=>`<button class="quiz-option" data-quiz="${index}" data-answer="${i}">${String.fromCharCode(65+i)}. ${escapeHtml(option)}</button>`).join("")}</div><div id="quiz-feedback-${index}" class="mentor-message"></div></section>`).join("")}</div></article>`;
  document.querySelectorAll("[data-quiz]").forEach(button => button.addEventListener("click",()=>answerQuiz(Number(button.dataset.quiz),Number(button.dataset.answer))));
}

function answerQuiz(quizIndex,answer) {
  const source=state.lesson.quiz;
  const quizzes=[source,{question:"",options:["Condition","Initialization","Update","Loop body"],answer:1,explanation:"The initialization expression runs once before the loop starts."},{question:"",options:["i is reset","i is checked before increment","i increases by 1","The program stops"],answer:2,explanation:"i++ increases i by one after the loop body."},{question:"",options:["When i is 5","When i becomes 6","Before i is 1","Never"],answer:1,explanation:"The condition becomes false when i is 6."},{question:"",options:["True","False"],answer:1,explanation:"Initialization creates or assigns i before the loop; the update changes i after each iteration."}];
  const quiz=quizzes[quizIndex];
  document.querySelectorAll(`[data-quiz="${quizIndex}"]`).forEach(button=>{
    const index=Number(button.dataset.answer);
    button.classList.toggle("correct",index===quiz.answer);
    if(index===answer&&index!==quiz.answer) button.classList.add("wrong");
  });
  document.querySelector(`#quiz-feedback-${quizIndex}`).textContent=`${answer===quiz.answer?"Correct. ":"Not quite. "}${quiz.explanation}`;
}

function renderBook() {
  const lesson=state.lesson;
  document.querySelector("#book-panel").innerHTML = `<article class="book-card"><div class="panel-head"><h3>Illustrated Lesson Resource</h3><span class="pill">Print to PDF</span></div><div class="print-actions"><button class="action-btn primary" id="print-pdf">Print / Save as PDF</button><button class="action-btn" id="zoom-pdf-out">− Zoom</button><button class="action-btn" id="zoom-pdf-in">+ Zoom</button></div><div id="pdf-preview" class="pdf-preview"><p class="problem-title">CODE QUEST ACADEMY · For Loop</p><h2>${escapeHtml(lesson.title)}</h2><h3>01 · Concept Story</h3><p>An automatic bottle-filling machine repeats one operation until the target number of filled bottles is reached.</p><h3>02 · Working Principle</h3><p>Initialize i, check i <= 5, execute the loop body, then update i by one.</p><h3>03 · Algorithm</h3><ol>${lesson.algorithm.map(step=>`<li>${escapeHtml(step)}</li>`).join("")}</ol><h3>04 · Verified Program</h3><pre><code>${escapeHtml(lesson.code)}</code></pre><h3>05 · Expected Output</h3><pre><code>${escapeHtml(lesson.output)}</code></pre></div><p style="font-size:12px;color:var(--muted)">This is an accurate browser Print-to-PDF resource. No authorized original book PDF is linked.</p></article>`;
  document.querySelector("#print-pdf").addEventListener("click",()=>window.print());
  let scale=1;
  document.querySelector("#zoom-pdf-in").addEventListener("click",()=>{scale=Math.min(1.4,scale+.1);document.querySelector("#pdf-preview").style.transform=`scale(${scale})`;document.querySelector("#pdf-preview").style.transformOrigin="top left";});
  document.querySelector("#zoom-pdf-out").addEventListener("click",()=>{scale=Math.max(.7,scale-.1);document.querySelector("#pdf-preview").style.transform=`scale(${scale})`;document.querySelector("#pdf-preview").style.transformOrigin="top left";});
}

function renderComingSoon(subject) {
  const subjectTitle=document.querySelector("#subject-title");
  const subjectIcon=document.querySelector("#subject-icon");
  const lessonTitle=document.querySelector("#lesson-title");
  if(subjectTitle) subjectTitle.textContent=subject.name;
  if(subjectIcon) subjectIcon.textContent=subject.icon;
  if(lessonTitle) lessonTitle.textContent="Coming Soon";
  document.querySelector("#game-panel").innerHTML=`<article class="theory-card"><div class="theory-hero"><div><p class="problem-title">${escapeHtml(subject.category)}</p><h2>${escapeHtml(subject.name)} lessons are coming soon</h2><p>This subject is preserved in the master catalog. Verified lessons will be added through its modular course JSON file.</p></div><div class="theory-illustration"><div style="font-size:48px">${subject.icon}</div></div></div></article>`;
  switchTab("game");
}

function renderLoadError(subject,error) {
  document.querySelector("#game-panel").innerHTML=`<article class="theory-card"><h2>Lesson unavailable</h2><p>${escapeHtml(error.message)}</p><p>The static site will continue to work when the course file is restored.</p></article>`;
  switchTab("game");
}

function openDashboard() {
  const drawer=document.querySelector("#progress-drawer"),overlay=document.querySelector("#drawer-overlay");
  const completed=progress.completedCount||0;
  document.querySelector("#progress-content").innerHTML=`<div class="dashboard-grid"><div class="stat-card"><strong>${completed}</strong><span>Completed challenges</span></div><div class="stat-card"><strong>${progress.xp||0}</strong><span>Total XP</span></div><div class="stat-card"><strong>${progress.attempts||0}</strong><span>Attempts</span></div><div class="stat-card"><strong>${Object.keys(progress.completed).length}</strong><span>Saved completions</span></div></div><p style="font-size:12px;color:var(--muted);margin-top:18px">Progress is browser-specific and stored locally until cloud accounts are implemented.</p><button class="action-btn" id="delete-progress">Delete local progress</button>`;
  drawer.classList.add("open"); drawer.setAttribute("aria-hidden","false"); overlay.classList.add("open");
  document.querySelector("#delete-progress").addEventListener("click",()=>{localStorage.removeItem(storageKey);location.reload();});
}
function closeDashboard(){document.querySelector("#progress-drawer").classList.remove("open");document.querySelector("#progress-drawer").setAttribute("aria-hidden","true");document.querySelector("#drawer-overlay").classList.remove("open");}

function toggleTheme(){const root=document.documentElement;root.dataset.theme=root.dataset.theme==="dark"?"light":"dark";localStorage.setItem("cq-theme",root.dataset.theme==="dark");}
function parseHash(){const params=new URLSearchParams(location.hash.slice(1));return {subject:params.get("subject"),chapter:params.get("chapter"),lesson:params.get("lesson"),tab:params.get("tab")};}
function updateHashLink(){if(!state.subjectId||!state.lesson)return;location.hash=new URLSearchParams({subject:state.subjectId,topic:`topic-${String(state.topicIndex+1).padStart(2,"0")}`,question:String(state.questionIndex+1),lesson:state.lesson.id,tab:state.activeTab}).toString();}

function loadProgress(){try{return JSON.parse(localStorage.getItem(storageKey)||'{"completed":{},"xp":0,"attempts":0,"completedCount":0}')}catch{return {completed:{},xp:0,attempts:0,completedCount:0}}}
function saveProgress(){localStorage.setItem(storageKey,JSON.stringify(progress))}
function shuffle(array){for(let i=array.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[array[i],array[j]]=[array[j],array[i]]}return array}
function escapeHtml(value){const span=document.createElement("span");span.textContent=String(value);return span.innerHTML}
function highlightedCode(code){return `<pre style="white-space:pre-wrap">${escapeHtml(code)}</pre>`}

init().catch(error=>{document.querySelector("#game-panel").innerHTML=`<article class="theory-card"><h2>Unable to start the app</h2><p>${escapeHtml(error.message)}</p></article>`});

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(() => {}));
}
