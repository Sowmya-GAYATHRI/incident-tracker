# Code0 Activities

I used the Code0 VS Code extension (OpenRouter provider, free auto model) on the backend. Code0's default Copilot provider would not start on my Mac (macOS 13.5), so I switched provider. I treated its output as a draft: I read each change, ran the tests, and rejected what was wrong.

## Activity 1: Reviewing the server for bugs and validation gaps
- **What I asked Code0:** "Review this file for bugs, missing validation and error-handling problems. Explain each issue briefly." It reviewed the server files and produced a 7-item fix plan.
- **How it helped:** It flagged the unescaped `search` regex, error responses that could leak internal messages, and missing rate limiting.
- **What I verified myself:** I checked each item against my code. Item 4 (add ObjectId checks to update, status and comment) was unnecessary because `incidentRoutes.js` already validates ids with `idRule`. Item 6 (remove `.select('+password')` from login) would have broken login, because `password` is `select: false` and login needs the hash to compare.
- **What I changed or rejected:** I rejected items 4, 6 and 7 and told Code0 to do only three things: escape the search, improve the error handler, and add a test. Rate limiting is listed under known limitations.
- **Outcome:** Three focused changes, all tests passing.

## Activity 2: Mongoose-aware error handler
- **What I asked Code0:** Update `errorHandler.js` so Mongoose validation and cast errors return 400, duplicate keys return 409, and 500 responses do not leak details in production.
- **What Code0 got wrong:** Its first version checked `err.name === 'MongooseValidationError'`, but Mongoose's real name is `ValidationError`, so validation errors would still have returned 500. It also changed the response shape to `{ error }` while the rest of the API uses `{ message }`.
- **What I verified myself:** I read the diff before accepting it, caught both problems and asked for a fix. The final version uses `ValidationError`, keeps `{ message }`, `console.error` and the `statusCode` fallback.
- **Outcome:** `server/middleware/errorHandler.js` updated. It is not yet covered by a dedicated test.

## Activity 3: Safe search, and tests that prove it
- **What I asked Code0:** Escape regex special characters in the `search` query and add a test.
- **What Code0 got wrong:** Its first escape list, `[.^$+{}?()|\\]`, missed `*`, `[` and `]`, so searching for `*` could still crash. Its `a.b` test also passed with or without escaping, so it proved nothing.
- **What I verified myself:** I rewrote the test so it fails without escaping: it creates `Server a.b down` and `Server axb down` and expects `search=a.b` to return only one. I added a second test for `search=*`. With escaping removed, these tests failed with 500 responses. With it restored, all 17 tests pass. A later stats test also failed in that run because a crashed test left data behind.
- **Outcome:** `getIncidents` escapes the search with `/[.*+?^${}()|[\]\\]/g`. 17 passing tests, up from 15.

## What I learned
- AI suggestions can be partly wrong: two of the seven items in Code0's plan would have been harmful or pointless.
- A test is only useful if it fails without the fix.
