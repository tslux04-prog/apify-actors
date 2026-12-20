"""Apify entry point: download a deck, extract text or put translations in, return files and a review list."""
from __future__ import annotations

import base64
import os
import tempfile
import urllib.request

from apify import Actor
from pptx import Presentation

from . import fitter

MAX_BYTES = 100 * 1024 * 1024
PPTX_TYPE = 'application/vnd.openxmlformats-officedocument.presentationml.presentation'


def download(url: str, dest: str):
    if not url.lower().startswith(('http://', 'https://')):
        raise ValueError('pptxUrl must be an http(s) link.')
    req = urllib.request.Request(url, headers={'User-Agent': 'pptx-translation-fitter/0.1'})
    with urllib.request.urlopen(req, timeout=120) as resp, open(dest, 'wb') as f:
        size = 0
        while chunk := resp.read(1 << 16):
            size += len(chunk)
            if size > MAX_BYTES:
                raise ValueError('The file is larger than 100 MB.')
            f.write(chunk)


def as_translation_map(value) -> dict:
    """Accept {id: text} or [{id, text}]."""
    if not value:
        return {}
    if isinstance(value, dict):
        return {str(k): str(v) for k, v in value.items()}
    out = {}
    for item in value:
        if isinstance(item, dict) and item.get('id') is not None and item.get('text') is not None:
            out[str(item['id'])] = str(item['text'])
    return out


async def fail(message: str):
    await Actor.push_data({'status': 'error', 'error': message})
    await Actor.fail(status_message=message)


async def main():
    async with Actor:
        inp = await Actor.get_input() or {}
        mode = inp.get('mode') or 'translate'
        work = tempfile.mkdtemp(prefix='pptx-')
        src = os.path.join(work, 'source.pptx')
        try:
            if inp.get('pptxUrl'):
                download(inp['pptxUrl'], src)
            elif inp.get('pptxBase64'):
                with open(src, 'wb') as f:
                    f.write(base64.b64decode(inp['pptxBase64']))
            else:
                return await fail('Give the deck as pptxUrl (a direct download link) or pptxBase64.')
        except Exception as e:
            return await fail(f'Could not download the deck: {e}')

        try:
            if mode == 'extract':
                result = fitter.extract(src, include_notes=inp.get('includeNotes', True))
                await Actor.push_data({'status': 'ok', 'mode': 'extract', **result,
                                       'howToTranslate': 'Translate each segment text. Keep <rN>...</rN> tags around the '
                                                         'words that carry that formatting (for example bold or a colour). '
                                                         'Then run again with mode "translate" and translations {id: text}.'})
                return

            translations = as_translation_map(inp.get('translations'))
            replacements = inp.get('replacements') or []
            if not translations and not replacements:
                return await fail('Give translations ({segment id: text}) or replacements ([{source, target}]). '
                                  'Run with mode "extract" first to get the segment ids.')
            out = os.path.join(work, 'translated.pptx')
            report = fitter.translate_deck(
                src, out, translations, replacements,
                lang=inp.get('targetLanguage') or None,
                min_font_size=float(inp.get('minFontSize') or 10),
                font_map=inp.get('fontMap') or None,
                include_notes=inp.get('includeNotes', True),
                auto_fit=inp.get('autoFit', True),
            )
        except Exception as e:
            Actor.log.exception('Processing failed')
            return await fail(f'Could not process the deck. Is it a valid .pptx file? ({type(e).__name__}: {e})')

        kvs = await Actor.open_key_value_store()
        with open(out, 'rb') as f:
            await kvs.set_value('translated.pptx', f.read(), content_type=PPTX_TYPE)
        result = {
            'status': 'ok',
            'mode': 'translate',
            'translatedPptxUrl': await kvs.get_public_url('translated.pptx'),
            'previewPdfUrl': None,
            'segmentsTotal': report.total,
            'segmentsTranslated': report.translated,
            'missingSegmentIds': report.missing,
            'unknownSegmentIds': report.unknown_ids,
            'slidesToReview': [],
            'adjustments': report.adjustments,
            'fontsSubstitutedForMeasuring': sorted(report.fonts_substituted),
        }

        pdf = None
        if inp.get('renderPreview', True):
            try:
                pdf = fitter.render_pdf(out, work)
                with open(pdf, 'rb') as f:
                    await kvs.set_value('preview.pdf', f.read(), content_type='application/pdf')
                result['previewPdfUrl'] = await kvs.get_public_url('preview.pdf')
            except Exception as e:
                Actor.log.warning(f'Preview failed: {e}')
                result['previewError'] = str(e)

        for slide in sorted(report.slides):
            items = report.slides[slide]
            entry = {'slide': slide,
                     'needsReview': any(i['severity'] == 'review' for i in items),
                     'reasons': items}
            if pdf and entry['needsReview']:
                try:
                    png = fitter.render_slide_png(pdf, slide, os.path.join(work, f'slide-{slide}'), dpi=80)
                    with open(png, 'rb') as f:
                        await kvs.set_value(f'review-slide-{slide}.png', f.read(), content_type='image/png')
                    entry['previewImageUrl'] = await kvs.get_public_url(f'review-slide-{slide}.png')
                except Exception as e:
                    Actor.log.warning(f'Slide image failed: {e}')
            result['slidesToReview'].append(entry)
        result['reviewSlideNumbers'] = [e['slide'] for e in result['slidesToReview'] if e['needsReview']]

        await Actor.push_data(result)
        await kvs.set_value('OUTPUT', result)
        if report.translated:
            slides = len(Presentation(out).slides)
            try:
                await Actor.charge('translated-slide', count=slides)
            except Exception as e:
                Actor.log.debug(f'charge skipped: {e}')
