"""Run with: python3 -m pytest tests (needs fontconfig; LibreOffice only for the render test)."""
import json
import os
import shutil
import sys

import pytest
from pptx import Presentation

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'src'))
import fitter  # noqa: E402

HERE = os.path.dirname(__file__)
SAMPLE = os.path.join(HERE, '..', 'examples', 'sample-ko.pptx')
TRANSLATIONS = json.load(open(os.path.join(HERE, '..', 'examples', 'translations-en.json')))


def test_extract_tags_emphasis():
    segs = {s['id']: s['text'] for s in fitter.extract(SAMPLE)['segments']}
    assert segs['s2/sh3/p0'] == '물류센터 3곳의 평균 출고 리드타임은 <r2>2.4일</r2>로 업계 평균보다 길다'
    assert 's4/sh3/r4c3/p0' in segs


def test_translate_keeps_emphasis_and_fits(tmp_path):
    out = tmp_path / 'out.pptx'
    report = fitter.translate_deck(SAMPLE, out, TRANSLATIONS, lang='en-US', min_font_size=14)
    assert report.translated == report.total and not report.missing
    assert not [i for items in report.slides.values() for i in items if i['severity'] == 'review']
    prs = Presentation(out)
    para = prs.slides[1].placeholders[1].text_frame.paragraphs[0]
    bold = [r.text for r in para.runs if r.font.bold]
    assert bold == ['2.4 days']
    assert all(r.font.language_id is not None for r in para.runs)
    sizes = [r.font.size.pt for sh in prs.slides[2].shapes if sh.has_text_frame
             for p in sh.text_frame.paragraphs for r in p.runs if r.font.size]
    assert min(sizes) >= 14


def test_overflow_is_reported_when_min_size_too_large(tmp_path):
    report = fitter.translate_deck(SAMPLE, tmp_path / 'o.pptx', TRANSLATIONS, min_font_size=22)
    reasons = {i['reason'] for items in report.slides.values() for i in items}
    assert {'text_overflow', 'table_overflow'} <= reasons


def test_missing_and_unknown_ids(tmp_path):
    tr = dict(TRANSLATIONS)
    del tr['s3/sh6/p0']
    tr['s9/sh1/p0'] = 'nope'
    report = fitter.translate_deck(SAMPLE, tmp_path / 'o.pptx', tr)
    assert report.missing == ['s3/sh6/p0'] and report.unknown_ids == ['s9/sh1/p0']
    assert report.slides[3][0]['reason'] == 'missing_translation'


def test_replacements_by_source_text(tmp_path):
    report = fitter.translate_deck(SAMPLE, tmp_path / 'o.pptx', replacements=[{'source': '추진 전략', 'target': 'Strategy'}])
    assert report.translated == 1
    assert Presentation(tmp_path / 'o.pptx').slides[2].shapes.title.text == 'Strategy'


@pytest.mark.skipif(not shutil.which('soffice'), reason='LibreOffice not installed')
def test_render(tmp_path):
    out = tmp_path / 'out.pptx'
    fitter.translate_deck(SAMPLE, out, TRANSLATIONS)
    pdf = fitter.render_pdf(str(out), str(tmp_path))
    assert os.path.getsize(pdf) > 1000
