# Clearline CSV

Clearline checks tracker CSV files in your browser and shows the result for every row before you download anything. The file is read and processed on your device; it is not uploaded.

## Run the app

From the `Full_Stack` folder:

```sh
npm run dev
```

The app itself is in `Full Stack/`. To install or update its dependencies, run:

```sh
npm --prefix "Full Stack" install
```

`npm run build` and `npm run lint` are also available from the `Full_Stack` folder.

## Use it

1. Choose or drop a `.csv` file.
2. Select **Inspect my CSV**. The app reads the file and applies the rules below locally.
3. Review the counts, processing receipt, and row-by-row reasons.
4. Download the clean rows and/or the review CSV. The clean file preserves the original header and accepted rows. The review file includes each rejected row, its source line number, and the validation reason.

The table previews up to 12 rows at a time; all rows are processed and included in exports. Filters let you view all, accepted, or rejected rows.

## Validation rules

The expected columns are `title`, `description`, `owner`, `category`, and `status`.

- `title` is required and must be 3–120 characters after trimming.
- `owner` is required and must be 1–80 characters after trimming.
- `description` may be empty and can be up to 2,000 characters.
- `category` is required and must be `hardware`, `software`, `access`, or `other`.
- `status` must be `new`, `in_review`, `approved`, `fulfilled`, or `rejected`. If the column is absent, it defaults to `new`; an empty status cell is invalid.
- Unknown columns are reported as row validation errors. Column names and allowed values are case-sensitive.

Malformed CSV structure stops processing the file: examples include a missing header, duplicate header names, invalid quotes, or a row with a different number of values than the header. Blank lines and a leading byte-order mark are ignored.

## Command-line processing

The same validation module is used by the command-line script:

```sh
node "Full Stack/Javascript.js" path/to/input.csv
```

It creates `input.good.csv` and `input.rejected.csv` beside the source file and does not overwrite existing outputs.
