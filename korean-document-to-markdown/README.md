# HWP to Markdown: Korean HWP / HWPX Document Converter

Turn Korean Hangul word processor files into Markdown that AI models and RAG pipelines can read. Most Korean government notices, tender documents and internal reports are shared as `.hwp` or `.hwpx`, which general AI tools cannot open.

**$0.015 per document, whatever its length. Failed files are free.**

## What it does

- Reads **HWP 5.x, HWP 3.x, HWPX and HWPML** (PDF, DOCX and XLSX links work too)
- Keeps **headings, numbered lists (□ ○ - 1. 가.) and tables**, including merged cells
- Three outputs: **Markdown**, **RAG chunks** with a heading path for every chunk, or **plain Markdown**
- Returns title, author, dates, section count, table count and an outline

## Input

| Field | Meaning |
| --- | --- |
| `fileUrls` | Direct download links, one per document |
| `onlyNew` | For schedules: skip files that did not change since the last run, free of charge |
| `trackerName` | Optional, with `onlyNew`: a separate memory for this schedule |
| `outputFormat` | `markdown` (default), `chunks` or `plain` |
| `tableFormat` | `gfm` (Markdown tables only, default) or `html` (merged tables kept as HTML) |
| `pages` | Optional section range, e.g. `1-3` |
| `password` | Optional, for protected files |
| `maxFileSizeMb` | Skip larger files (default 30) |

## Output

One dataset item per URL:

```json
{
  "url": "https://example.go.kr/attach/plan.hwp",
  "fileName": "plan.hwp",
  "success": true,
  "fileType": "hwp",
  "pageCount": 1,
  "tableCount": 1,
  "unreadImageCount": 0,
  "charCount": 176,
  "outline": [],
  "markdown": "2027년 공공데이터 개방 추진계획\n\nⅠ 개요 ...\n\n| 구분 | 금액(백만원) | 비고 |\n| --- | --- | --- |\n| 인건비 | 120 | 3명 |",
  "warnings": []
}
```

Very large results are saved to the run's key-value store and linked in `outputUrl`. Failed downloads or unreadable files are listed with `success: false` and an `error`, and are not charged.

## Only new and changed files

With `onlyNew` the Actor remembers the content of every converted file. On the next run with the same output settings, unchanged files are skipped, give no row and are not charged. A new version behind the same link is converted again, with `changeType` set to `updated`. `contentHash` is the SHA-256 of the file.

## Pricing

**$0.015 per converted document**, less with a paid Apify plan: $0.0135 (Bronze), $0.012 (Silver), $0.0105 (Gold). The number of pages does not matter. Failed and unchanged files are not charged. The start fee is $0.00005 per GB of memory.

Example: 100 documents cost about $1.50.

## Notes

- Text inside images is not read (OCR is off). It is reported, not dropped silently: `unreadImageCount` counts the images, `warnings` has `IMAGE_NOT_READ`, and `[Image not read: image_001.png]` marks the place in `markdown` and `chunks`. `plain` has no mark in the text.
- A document that has only images, such as a scan, is listed with `success: false` and is not charged.
- Merged cells: with `gfm`, cells merged over rows and headings merged over columns are repeated. Use `html` to keep the exact layout.
- Parsing runs entirely inside the Actor; documents are not sent to any other service.
- Parsing engine: [kordoc](https://github.com/chrisryugj/kordoc) (MIT).
