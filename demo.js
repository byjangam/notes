const demo = { books: [], sections: [], notes: [] };
for (const [i, [name, groups]] of [
  [
    "JavaScript",
    [
      [
        "Fundamentals",
        ["Variables & constants", "Data types", "Operators & expressions"],
      ],
      ["Control flow", ["Conditional statements", "Loops"]],
    ],
  ],
  [
    "Python",
    [
      ["Getting started", ["Numbers & strings", "Lists & tuples"]],
      ["Functions", ["Defining a function"]],
    ],
  ],
  [
    "HTML & CSS",
    [
      ["Structure", ["Semantic HTML"]],
      ["Layout", ["The box model", "Flexbox basics"]],
    ],
  ],
].entries()) {
  let b = "b" + i;
  demo.books.push({ id: b, name, color: i });
  groups.forEach(([name, titles], j) => {
    let s = b + "s" + j;
    demo.sections.push({ id: s, name, b, order: j + 1 });
    titles.forEach((title, k) => {
      const [intro, lang, code, task] = [
        [
          "Use const for a binding you won’t reassign. Use let when the value needs to change.",
          "js",
          'const course = "JavaScript";\nlet lessons = 0;\nlessons += 1;\nconsole.log(course, lessons);',
          "Track the number of pages you read.",
        ],
        [
          "A value has a type. A number and a string can look identical on screen but behave differently in an expression.",
          "js",
          'console.log(5 + 2);   // 7\nconsole.log("5" + 2); // "52"',
          "Predict the result of typeof null, then test it.",
        ],
        [
          "Operators combine values into expressions. Multiplication happens before addition unless parentheses change the order.",
          "js",
          "const total = 3 * 20 + 5;\nconsole.log(total); // 65",
          "Apply a 10% discount before adding delivery.",
        ],
        [
          "A condition lets your program choose which block to run. The first matching branch wins.",
          "js",
          'const score = 82;\nif (score >= 80) {\n  console.log("Ready for the next lesson");\n} else {\n  console.log("Review this section");\n}',
          "Add a third branch for scores below 50.",
        ],
        [
          "Use for…of to visit each value in a collection.",
          "js",
          "for (const n of [1,2,3]) console.log(n);",
          "Sum the numbers in a list.",
        ],
        [
          "Python repeats strings with * and multiplies numbers with the same operator.",
          "python",
          'print("3" * 2)\nprint(3 * 2)',
          "Convert a numeric string to an integer.",
        ],
        [
          "Lists allow items to be replaced. A tuple keeps its item references fixed.",
          "python",
          'topics = ["HTML"]\ntopics.append("CSS")\npoint = (4, 8)',
          "Print the last topic.",
        ],
        [
          "A function groups reusable steps. Return sends the result back to the caller.",
          "python",
          "def double(n):\n    return n * 2\n\nprint(double(7))",
          "Write a function that triples a number.",
        ],
        [
          "Use landmarks to help people find the main content and navigation.",
          "html",
          "<main>\n  <article><h1>My notes</h1></article>\n</main>",
          "Add a navigation landmark.",
        ],
        [
          "With border-box the declared width includes padding and borders.",
          "css",
          ".card { box-sizing: border-box; width: 240px; padding: 16px; }",
          "Compare the width with content-box.",
        ],
        [
          "A flex container distributes its children along a main axis.",
          "css",
          ".row { display: flex; gap: 1rem; flex-wrap: wrap; }",
          "Change the main axis to a column.",
        ],
      ][demo.notes.length];
      demo.notes.push({
        s,
        id: "n" + demo.notes.length,
        title,
        num: k + 1,
        body:
          intro +
          "\n\n## Example\n\n~~~" +
          lang +
          "\n" +
          code +
          "\n~~~\n\n## Practice\n\n" +
          task +
          "\n\n## Quick revision\n\n" +
          intro,
        extra: { tags: [name] },
        updated: 0,
      });
    });
  });
}
