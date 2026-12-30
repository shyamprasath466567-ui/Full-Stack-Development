# AI usage

AI tool: Claude (Anthropic), used in a chat conversation.

## Where it was used

| Item | What I provided | What Claude did |
|---|---|---|
| `clean-csv.js` | The request and the five column names | Wrote the first cleaning script (later replaced) |
| `tracker.mjs` | The TypeScript API and seven behaviour rules | Wrote all the code |
| `tracker_product.md` | A request for a separate file | Wrote the contents from the API and script, then updated them to the rules |
| Testing | | Wrote and ran tests on made-up sample data |
| Timing | A question about speed | Benchmarked an earlier version of `tracker.mjs` |
| `AI_usage.md` | A question about where AI was used | Wrote this file |

## Choices Claude made where the rules did not say

- An empty `status` cell is `invalid_choice`; only an absent column defaults to `new`.
- An empty `title` or `owner` is `required`.
- Header names and choices are case-sensitive.
- The command-line mode and its two output files.

## Not verified

- The code was not run on my real CSV file in this conversation.
- The temporary tests are not included with the delivered files.

## My own review

_Add what you checked, changed or tested yourself._
