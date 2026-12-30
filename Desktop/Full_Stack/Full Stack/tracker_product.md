# Tracker

A record of requests, loaded from a CSV file by `tracker.mjs`.

## Fields

| Field         | Rule                                                    | If missing |
| ------------- | ------------------------------------------------------- | ---------- |
| `title`       | 3-120 characters after trimming                         | Rejected   |
| `description` | Up to 2000 characters after trimming                    | Empty      |
| `owner`       | 1-80 characters after trimming                          | Rejected   |
| `category`    | `hardware`, `software`, `access`, `other`               | Rejected   |
| `status`      | `new`, `in_review`, `approved`, `fulfilled`, `rejected` | `new`      |

"Missing" means the column is absent. An empty `status` cell is an invalid choice. Unknown columns are rejected. Choices and column names are case-sensitive.

## CSV format

A header row, comma delimiter, LF or CRLF line endings. Fields may be wrapped in double quotes, with a quote inside doubled. Blank lines and a leading byte-order mark are ignored.

```csv
title,description,owner,category,status
New laptop,"Replacement for a broken screen, urgent",Asha,hardware,new
```

## Errors

Invalid values reject only that row. A malformed file is refused as a whole: no header, an unterminated or misplaced quote, a wrong field count, or a duplicate header name.

## Usage

```
node tracker.mjs input.csv
```

This writes `input.good.csv` and `input.rejected.csv`. Existing files are not overwritten.
