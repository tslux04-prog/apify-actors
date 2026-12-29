# PowerPoint Translation Fitter: Put Translated Text Back into PPTX

Translating a deck is easy. Delivering it is not: English runs 30–60% longer than Korean, so titles wrap, text spills out of boxes, table rows push into the footer, and the bold or coloured words lose their formatting. This Actor takes the **original .pptx and your approved translations** and returns an **editable, delivery-ready PPTX**, a **PDF preview**, and the **exact slides a person should check**.

**Extracting the text is free. Fitting costs $0.10 per slide.**

![Original, text replaced only, and this Actor](examples/before-after.png)

It does not translate. Use any translator or LLM; this Actor does the part they cannot: making the result fit the original design.

## How agents use it (two calls)

1. **Extract** (free) – `{"mode": "extract", "pptxUrl": "https://…/deck.pptx"}` returns every paragraph with a stable id:
   ```json
   {"id": "s2/sh3/p0", "slide": 2, "where": "Content Placeholder 2",
    "text": "평균 출고 리드타임은 <r2>2.4일</r2>로 업계 평균보다 길다"}
   ```
   `<r2>…</r2>` marks words with their own formatting (bold, colour). Keep the tag around the matching translated words.
2. **Translate** – send the same deck with `translations`:
   ```json
   {"mode": "translate", "pptxUrl": "https://…/deck.pptx", "targetLanguage": "en-US", "minFontSize": 14,
    "translations": {"s2/sh3/p0": "Average lead time is <r2>2.4 days</r2>, longer than the industry average"}}
   ```
   No ids? Pass `replacements: [{"source": "원문", "target": "translation"}]` instead.

## What you get

| Field | Meaning |
|---|---|
| `translatedPptxUrl` | The edited deck. Original layouts, themes, colours and images are untouched. |
| `previewPdfUrl` | Whole deck rendered to PDF. |
| `reviewSlideNumbers` | Slides a person must look at, each with reasons and a PNG in `slidesToReview`. |
| `adjustments` | Every automatic change, e.g. `font_reduced 20 pt → 17 pt`, `table_rows_taller`. |
| `missingSegmentIds` / `unknownSegmentIds` | Paragraphs left untranslated, ids that did not match. |

Review reasons: `text_overflow` (still does not fit at the minimum size), `table_overflow` (table would run into the next object or off the slide), `missing_translation`, `untranslated_object` (charts and SmartArt still holding source text). Info only: `title_wraps`, `pictures` (text inside images is not translated).

## What it fixes automatically

- Text boxes, placeholders and shapes: shrinks all runs in the box together, never below `minFontSize`. Accounts for inherited sizes (layouts, masters, theme fonts), autofit settings, internal margins and rounded/elliptic shapes.
- Auto-growing boxes: grows them only down to the next object.
- Tables: recalculates row heights; shrinks the table text only if the table would overlap what is under it.
- Keeps emphasis formatting through `<rN>` tags and sets the language tag for spell-check.
- Optional `fontMap` to switch fonts for the target language, e.g. `{"맑은 고딕": "Arial"}`.

## Limits of version 0.1

Charts, SmartArt, WordArt and text inside images are not edited; slides that contain them are listed. Fit is measured with metric-compatible open fonts (Carlito for Calibri, Liberation for Arial/Times, Noto CJK); with uncommon brand fonts, check the listed slides in PowerPoint.

## Pricing

**Extract is free. Translate costs $0.10 per slide** of the delivered deck, less with a paid Apify plan: $0.09 (Bronze), $0.08 (Silver), $0.07 (Gold). The start fee is $0.00005 per GB of memory.

Example: a deck of 20 slides costs about $2.

## Local test

```
pip install -r requirements.txt pytest
python3 -m pytest tests
```
