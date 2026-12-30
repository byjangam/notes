# ByJangam Notes

## Set up once
1. Unzip the files directly into your existing Notes repository. Keep your .git folder and README.md. index.html and data should be next to README.md. No installation, Python, server or API key needed.
2. Double-click index.html in desktop Chrome or Edge. Use **Open folder**, select your Notes project root and allow write access. You will see editable sample classes. **Clear library** removes all classes from the working draft, so only use it when starting fresh.
3. Choose **Import notes**. Drop one or more .md files or paste Markdown. Check the notebook and section in the preview. Click Import. For manual entry choose New notebook → New section → New class. Use the pencil or … to edit, move or delete.
4. Click **Save to folder** and select Notes if prompted. Wait for the saved message. Browser drafts alone will not be published. If the folder picker is unavailable, **Export data ZIP**, back up your old data folder outside the repo and replace it with the entire extracted data folder. Do not merge folders when removing notes.
5. Review the changes in PowerShell from the repository root.

~~~powershell
git status
git add -- index.html app.js demo.js style.css assets data .nojekyll START-HERE.md example.md
git diff --cached --stat
git commit -m "Build my learning library"
git push
~~~

Keep Pages set to main and / (root). After deployment visit https://byjangam.github.io/notes/ . A hosted site is a reader. To edit, open the local index.html in a browser. Do not upload anything private or course transcripts. The entire Git repository and its history are public. Deleting a class does not remove it from history.

## Daily routine
Open the local file, choose Open folder to refresh from disk, edit, then Save to folder. Keep one editing tab open. A browser draft is restored on the same browser and path while local storage is available. If you see a restored draft, save or export it before reloading from disk. When working from multiple computers, push changes before switching, then git pull --ff-only on the next machine before Open folder. Avoid simultaneous edits. Review staged files before each commit.

~~~powershell
git add -A -- data
git diff --cached --stat
git commit -m "Add JavaScript class notes"
git push
~~~

## Prompt for your AI
Use this with a transcript you can access. Fill in the course and class details first.

> Write one original, concise study note from the following transcript. Return only a UTF-8 .md file. Use the YAML header below, substituting my exact notebook, section, order, class number and title. Quote text in YAML. Start the body with an overview. Use ## headings for concepts, examples with fenced code and expected output, practice, interview questions and Quick revision. Label extra examples clearly. Avoid copying the transcript. Keep the summary accurate. Do not include personal details, HTML or external media.

~~~markdown
---
notebook: "JavaScript"
section: "Fundamentals"
section_order: 1
class_number: 1
title: "Variables"
tags: [javascript, variables]
---

An overview in your own words.

## Quick revision

- A concise takeaway.
~~~

Match notebook and section names consistently. Class numbers must be positive and unique within a section. Existing sections keep their position until edited. Import the same number into that section to replace a lesson with confirmation. Next and Previous follow section order and then class number across a notebook. Revision collects Quick revision, Key takeaways or Cheat sheet, with the opening paragraph as fallback.

## Storage and limits
The editor writes data/index.json and Markdown files with stable IDs. Use Import to add notes. Files copied directly into data are not indexed. Back up before batch operations. Folder writes are sequential, so retry or restore from Git if interrupted. Clearing browser data can erase unexported drafts, bookmarks, reading history and completion marks. These personal controls stay on each browser. Browser storage limits apply to the working copy. Use for text notes and code. Embedded images and interactive HTML are disabled. No AI service runs in the site. Libraries, font and icons are bundled locally. See assets/NOTICE.txt for licenses.
