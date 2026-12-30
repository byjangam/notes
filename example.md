---
notebook: JavaScript
section: Fundamentals
section_order: 1
class_number: 6
title: Arrays
tags: [arrays, javascript]
---

An array holds an ordered list of values. Each position has a number, starting at zero.

## Example

```js
const courses = ["JavaScript", "Python"];
courses.push("HTML");
console.log(courses[0]);
console.log(courses.length);
```

## Expected output

```text
JavaScript
3
```

## Practice

Print the final item without hardcoding its position.

## Quick revision

- Use `push()` to add an item to the end.
- The final index is `length - 1`.
