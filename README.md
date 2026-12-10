# CODE QUEST ACADEMY

CODE QUEST ACADEMY is a static, modular, game-based programming learning platform created for GitHub Pages.

## Run locally
```powershell
cd D:\websites\Code_Quest_Academy
py -m http.server 8000
```
Open `http://localhost:8000`.

## Deploy to GitHub Pages
1. Create a GitHub repository.
2. Upload the project folder.
3. Open repository Settings > Pages.
4. Select the main branch and `/ (root)`.
5. Save and open the generated Pages URL.
Use relative paths and do not require a build step.

## Add a subject or lesson
- Add or update an entry in `data/subjects.json`.
- Set `available` to `true` only after adding a valid course file.
- Create `data/courses/<subject-id>/lessons.json`.
- Follow the lesson fields used by the C, Python and MATLAB examples.

## Add a PDF book
Place an authorized PDF below `assets/books/` and map its path and page numbers in the lesson JSON. The current static viewer clearly indicates when no PDF is available.
