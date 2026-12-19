"""Put translated text into an existing PowerPoint file and make it fit.

The module has no Apify dependency so it can be tested and reused on its own.
"""
from __future__ import annotations

import copy
import functools
import math
import os
import re
import shutil
import subprocess
import tempfile
from dataclasses import dataclass, field

from lxml import etree
from PIL import ImageFont
from pptx import Presentation
from pptx.enum.shapes import PP_PLACEHOLDER
from pptx.opc.constants import RELATIONSHIP_TYPE as RT
from pptx.shapes.group import GroupShape

A = 'http://schemas.openxmlformats.org/drawingml/2006/main'
P = 'http://schemas.openxmlformats.org/presentationml/2006/main'
NS = {'a': A, 'p': P}
EMU_PER_PT = 12700
DEFAULT_SIZE = 18.0
FIT_MARGIN = 0.97  # PowerPoint and LibreOffice lay text out slightly differently; keep a small buffer

CJK_RE = re.compile(r'[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef\u3130-\u318f]')
LETTER_RE = re.compile(r'[^\W\d_]', re.UNICODE)
TAG_RE = re.compile(r'<r(\d+)>(.*?)</r\1>', re.S)
VOLATILE_ATTRS = ('lang', 'altLang', 'dirty', 'err', 'noProof', 'smtClean', 'smtId', 'bmk')
CJK_LANGS = ('ko', 'ja', 'zh')


def q(tag: str) -> str:
    pfx, name = tag.split(':')
    return '{%s}%s' % (NS[pfx], name)


# --------------------------------------------------------------------------- fonts

@functools.lru_cache(maxsize=None)
def font_file(family: str | None, bold: bool, italic: bool, lang: str | None = None):
    """Return (path, exact_match) for a font family using fontconfig."""
    pattern = (family or 'sans-serif').replace(':', ' ').replace('-', '\\-')
    if bold:
        pattern += ':bold'
    if italic:
        pattern += ':italic'
    if lang:
        pattern += ':lang=' + lang
    try:
        out = subprocess.run(['fc-match', '--format=%{file}\n%{family}', pattern],
                             capture_output=True, text=True, timeout=10).stdout
        path, fams = (out.split('\n', 1) + [''])[:2]
    except Exception:  # fontconfig missing
        return None, False
    exact = bool(family) and family.lower() in [f.strip().lower() for f in fams.split(',')]
    return path or None, exact


@functools.lru_cache(maxsize=None)
def load_font(path: str | None):
    try:
        return ImageFont.truetype(path, 200) if path else ImageFont.load_default(size=200)
    except Exception:
        return ImageFont.load_default(size=200)


@dataclass
class RunStyle:
    size: float
    latin: str | None
    ea: str | None
    bold: bool
    italic: bool

    def fonts(self):
        latin_path, exact = font_file(self.latin, self.bold, self.italic)
        cjk_path, _ = font_file(self.ea or self.latin, self.bold, self.italic, 'ko')
        return latin_path, cjk_path, exact


def measure(text: str, style: RunStyle, size: float) -> float:
    """Width of text in points."""
    latin_path, cjk_path, _ = style.fonts()
    width = 0.0
    for chunk in re.findall(CJK_RE.pattern + '+|' + r'[^' + CJK_RE.pattern[1:-1] + ']+', text):
        path = cjk_path if CJK_RE.match(chunk) else latin_path
        width += load_font(path).getlength(chunk)
    return width * size / 200


def line_height(style: RunStyle, size: float) -> float:
    latin_path, cjk_path, _ = style.fonts()
    asc, desc = load_font(latin_path).getmetrics()
    return (asc + desc) / 200 * size


# --------------------------------------------------------------------------- style inheritance

def _attr_chain(elems, path, attr):
    for e in elems:
        if e is None:
            continue
        node = e.find(path, NS) if path else e
        if node is not None and node.get(attr) is not None:
            return node.get(attr)
    return None


class TextContext:
    """Everything needed to resolve the look of text in one text body."""

    def __init__(self, txBody, lst_styles, theme, font_scale=1.0):
        self.txBody = txBody
        self.lst_styles = [s for s in lst_styles if s is not None]
        self.theme = theme
        self.font_scale = font_scale

    def lvl_props(self, p):
        pPr = p.find('a:pPr', NS)
        lvl = int(pPr.get('lvl', '0')) if pPr is not None else 0
        name = 'a:lvl%dpPr' % (lvl + 1)
        return [pPr] + [s.find(name, NS) for s in self.lst_styles]

    def run_style(self, p, rPr) -> RunStyle:
        lvls = [x for x in self.lvl_props(p) if x is not None]
        chain = [rPr] + [x.find('a:defRPr', NS) for x in lvls]
        sz = _attr_chain(chain, None, 'sz')
        size = int(sz) / 100 if sz else DEFAULT_SIZE
        latin = _attr_chain(chain, 'a:latin', 'typeface')
        ea = _attr_chain(chain, 'a:ea', 'typeface')
        bold = _attr_chain(chain, None, 'b') in ('1', 'true')
        italic = _attr_chain(chain, None, 'i') in ('1', 'true')
        return RunStyle(size, self.theme.get(latin, latin), self.theme.get(ea, ea), bold, italic)

    def para_props(self, p):
        lvls = [x for x in self.lvl_props(p) if x is not None]
        marL = int(_attr_chain(lvls, None, 'marL') or 0) / EMU_PER_PT
        indent = int(_attr_chain(lvls, None, 'indent') or 0) / EMU_PER_PT
        spacing = {}
        for key in ('lnSpc', 'spcBef', 'spcAft'):
            pct = _attr_chain(lvls, 'a:%s/a:spcPct' % key, 'val')
            pts = _attr_chain(lvls, 'a:%s/a:spcPts' % key, 'val')
            spacing[key] = ('pct', int(pct.rstrip('%')) / 100000) if pct else ('pts', int(pts) / 100) if pts else None
        return marL, indent, spacing


# --------------------------------------------------------------------------- paragraph helpers

def para_items(p):
    """Content children of a paragraph: runs, fields and line breaks."""
    return [c for c in p if c.tag in (q('a:r'), q('a:fld'), q('a:br'))]


def item_text(c):
    if c.tag == q('a:br'):
        return '\n'
    t = c.find('a:t', NS)
    return t.text or '' if t is not None else ''


def fmt_key(rPr):
    if rPr is None:
        return ''
    c = copy.deepcopy(rPr)
    for a in VOLATILE_ATTRS:
        c.attrib.pop(a, None)
    return etree.tostring(c, method='c14n')


def para_plain(p):
    return ''.join(item_text(c) for c in para_items(p))


def base_run_index(p):
    counts = {}
    runs = [c for c in para_items(p) if c.tag != q('a:br')]
    for c in runs:
        k = fmt_key(c.find('a:rPr', NS))
        counts[k] = counts.get(k, 0) + len(item_text(c))
    if not runs:
        return None, {}
    base_key = max(counts, key=counts.get)
    return base_key, counts


def para_tagged(p):
    """Paragraph text where runs formatted unlike the main run are wrapped as <rN>..</rN>."""
    base_key, _ = base_run_index(p)
    out, open_tag, open_key = [], None, None
    for i, c in enumerate(para_items(p), start=1):
        if c.tag == q('a:br'):
            if open_tag:
                out.append('</r%d>' % open_tag); open_tag = None; open_key = None
            out.append('\n'); continue
        k = fmt_key(c.find('a:rPr', NS))
        text = item_text(c)
        if k == base_key or not text.strip():
            if open_tag and not text.strip() and text:
                out.append(text); continue
            if open_tag:
                out.append('</r%d>' % open_tag); open_tag = None; open_key = None
            out.append(text)
        else:
            if open_tag and k != open_key:
                out.append('</r%d>' % open_tag); open_tag = None
            if not open_tag:
                out.append('<r%d>' % i); open_tag = i; open_key = k
            out.append(text)
    if open_tag:
        out.append('</r%d>' % open_tag)
    return ''.join(out)


def strip_tags(text):
    return re.sub(r'</?r\d+>', '', text)


def normalize(text):
    return re.sub(r'\s+', ' ', strip_tags(text)).strip()


def set_para_text(p, tagged: str, lang: str | None):
    items = para_items(p)
    rprs = {i: c.find('a:rPr', NS) for i, c in enumerate(items, start=1) if c.tag != q('a:br')}
    base_key, _ = base_run_index(p)
    base_rpr = next((r for r in rprs.values() if fmt_key(r) == base_key), None)
    end = p.find('a:endParaRPr', NS)
    if base_rpr is None and end is not None:
        base_rpr = copy.deepcopy(end); base_rpr.tag = q('a:rPr')
    for c in items:
        p.remove(c)

    pieces, pos = [], 0
    for m in TAG_RE.finditer(tagged):
        if m.start() > pos:
            pieces.append((None, tagged[pos:m.start()]))
        pieces.append((int(m.group(1)), m.group(2)))
        pos = m.end()
    if pos < len(tagged):
        pieces.append((None, tagged[pos:]))

    def make_rpr(idx):
        src = rprs.get(idx) if idx else base_rpr
        if src is None:
            src = base_rpr
        r = copy.deepcopy(src) if src is not None else etree.Element(q('a:rPr'))
        for a in ('dirty', 'err', 'smtClean'):
            r.attrib.pop(a, None)
        if lang:
            r.set('lang', lang)
        return r

    new = []
    for idx, text in pieces:
        text = strip_tags(text)
        for j, line in enumerate(text.split('\n')):
            if j:
                br = etree.Element(q('a:br')); br.append(make_rpr(idx)); new.append(br)
            if line:
                r = etree.Element(q('a:r')); r.append(make_rpr(idx))
                t = etree.SubElement(r, q('a:t')); t.text = line
                new.append(r)
    anchor = end
    for e in new:
        if anchor is not None:
            anchor.addprevious(e)
        else:
            p.append(e)


# --------------------------------------------------------------------------- layout

def layout_paragraphs(ctx: TextContext, width: float, scale: float, min_size: float, wrap=True):
    """Return (height_pt, line_count, widest_line_pt) of all paragraphs in ctx.txBody."""
    total, lines_total, widest = 0.0, 0, 0.0
    for p in ctx.txBody.findall('a:p', NS):
        marL, indent, spacing = ctx.para_props(p)
        avail = max(width - marL, 1.0)
        runs = []
        for c in para_items(p):
            st = ctx.run_style(p, c.find('a:rPr', NS))
            runs.append((item_text(c), st))
        if not runs:
            end = p.find('a:endParaRPr', NS)
            st = ctx.run_style(p, end)
            runs = [('', st)]
        sizes = [eff_size(st.size * ctx.font_scale, scale, min_size) for _, st in runs]
        max_size = max(sizes)
        lh = max(line_height(st, s) for (_, st), s in zip(runs, sizes))
        lines, cur, widest_line = 1, max(indent, 0.0), 0.0
        word_open = False
        for (text, st), size in zip(runs, sizes):
            if text == '\n':
                widest_line = max(widest_line, cur); lines += 1; cur = 0.0; word_open = False
                continue
            for tok in re.findall(r'\S+|\s+', text):
                w = measure(tok, st, size)
                if tok.isspace():
                    cur += w; word_open = False; continue
                if wrap and cur + w > avail and cur > 0 and not word_open:
                    widest_line = max(widest_line, cur); lines += 1; cur = 0.0
                if wrap and w > avail:  # word longer than the line: broken by characters
                    extra = int(w // avail)
                    lines += extra; cur = w - extra * avail
                else:
                    cur += w
                word_open = True
        widest_line = max(widest_line, cur + marL)
        factor = 1.0
        ln = spacing.get('lnSpc')
        if ln and ln[0] == 'pct':
            factor = ln[1]
        height = lines * lh * factor if not (ln and ln[0] == 'pts') else lines * ln[1] * scale
        for key in ('spcBef', 'spcAft'):
            sp = spacing.get(key)
            if sp:
                height += sp[1] * scale if sp[0] == 'pts' else sp[1] * max_size * 1.2
        total += height
        lines_total += lines
        widest = max(widest, widest_line)
    return total, lines_total, widest


def eff_size(size, scale, min_size):
    s = size * scale
    if s < min_size:
        s = min(size, min_size)
    return round(s * 2) / 2


def apply_sizes(ctx: TextContext, scale: float, min_size: float):
    for p in ctx.txBody.findall('a:p', NS):
        for c in para_items(p) + ([p.find('a:endParaRPr', NS)] if p.find('a:endParaRPr', NS) is not None else []):
            rPr = c if c.tag == q('a:endParaRPr') else c.find('a:rPr', NS)
            if rPr is None:
                rPr = etree.Element(q('a:rPr')); c.insert(0, rPr)
            st = ctx.run_style(p, rPr)
            rPr.set('sz', str(int(eff_size(st.size * ctx.font_scale, scale, min_size) * 100)))


# --------------------------------------------------------------------------- deck-level helpers

def theme_fonts(master):
    try:
        part = master.part.part_related_by(RT.THEME)
        root = etree.fromstring(part.blob)
    except Exception:
        return {}
    out = {}
    for key, tag in (('mj', 'a:majorFont'), ('mn', 'a:minorFont')):
        f = root.find('.//a:fontScheme/' + tag, NS)
        if f is None:
            continue
        lat = f.find('a:latin', NS)
        ea = f.find('a:ea', NS)
        hang = f.find("a:font[@script='Hang']", NS)
        out['+%s-lt' % key] = lat.get('typeface') if lat is not None else None
        out['+%s-ea' % key] = (ea.get('typeface') if ea is not None and ea.get('typeface') else None) or \
            (hang.get('typeface') if hang is not None else None)
    return out


def iter_shapes(shapes, depth=0):
    for sh in shapes:
        if isinstance(sh, GroupShape):
            yield from iter_shapes(sh.shapes, depth + 1)
        else:
            yield sh, depth


def body_pr_chain(shape):
    chain = []
    el = shape._element.find('.//p:txBody/a:bodyPr', NS)
    chain.append(el)
    ph = shape
    while getattr(ph, 'is_placeholder', False):
        try:
            ph = ph._base_placeholder
        except Exception:
            ph = None
        if ph is None:
            break
        chain.append(ph._element.find('.//p:txBody/a:bodyPr', NS))
    return [c for c in chain if c is not None]


def lst_style_chain(shape, slide, prs_default):
    chain = [shape._element.find('.//p:txBody/a:lstStyle', NS)]
    if getattr(shape, 'is_placeholder', False):
        ph = shape
        for _ in range(2):
            try:
                ph = ph._base_placeholder
            except Exception:
                ph = None
            if ph is None:
                break
            chain.append(ph._element.find('.//p:txBody/a:lstStyle', NS))
        tx = slide.slide_layout.slide_master._element.find('p:txStyles', NS)
        ptype = shape.placeholder_format.type
        if tx is not None:
            if ptype in (PP_PLACEHOLDER.TITLE, PP_PLACEHOLDER.CENTER_TITLE, PP_PLACEHOLDER.VERTICAL_TITLE):
                chain.append(tx.find('p:titleStyle', NS))
            elif ptype in (PP_PLACEHOLDER.BODY, PP_PLACEHOLDER.OBJECT, PP_PLACEHOLDER.SUBTITLE,
                           PP_PLACEHOLDER.VERTICAL_BODY, PP_PLACEHOLDER.VERTICAL_OBJECT):
                chain.append(tx.find('p:bodyStyle', NS))
            else:
                chain.append(tx.find('p:otherStyle', NS))
    chain.append(prs_default)
    return chain


def is_title(shape):
    try:
        return shape.is_placeholder and shape.placeholder_format.type in (
            PP_PLACEHOLDER.TITLE, PP_PLACEHOLDER.CENTER_TITLE, PP_PLACEHOLDER.VERTICAL_TITLE)
    except Exception:
        return False


def free_bottom(shape, slide, slide_h):
    """Lowest y (EMU) the shape may grow to before touching an object below it or the slide edge."""
    try:
        left, right = shape.left, shape.left + shape.width
        bottom = shape.top + shape.height
    except Exception:
        return slide_h
    limit = slide_h
    for o, depth in iter_shapes(slide.shapes):
        if o.shape_id == shape.shape_id or depth:
            continue
        try:
            if o.top is None or o.top < bottom - EMU_PER_PT * 2:
                continue
            if o.left < right and o.left + o.width > left:
                limit = min(limit, o.top)
        except Exception:
            continue
    return limit


# --------------------------------------------------------------------------- main API

@dataclass
class Segment:
    id: str
    slide: int
    where: str
    text: str
    elem: object = field(repr=False, default=None)


@dataclass
class Report:
    slides: dict = field(default_factory=dict)
    adjustments: list = field(default_factory=list)
    missing: list = field(default_factory=list)
    unknown_ids: list = field(default_factory=list)
    fonts_substituted: set = field(default_factory=set)
    translated: int = 0
    total: int = 0

    def flag(self, slide, reason, detail, severity='review'):
        self.slides.setdefault(slide, []).append({'reason': reason, 'severity': severity, 'detail': detail})


def collect_segments(prs, include_notes=True):
    segs = []
    for sn, slide in enumerate(prs.slides, start=1):
        for shape, _ in iter_shapes(slide.shapes):
            name = shape.name
            if shape.has_text_frame:
                for pi, p in enumerate(shape.text_frame._txBody.findall('a:p', NS)):
                    segs.append(Segment('s%d/sh%d/p%d' % (sn, shape.shape_id, pi), sn, name, para_tagged(p), p))
            elif getattr(shape, 'has_table', False) and shape.has_table:
                for ri, row in enumerate(shape.table.rows):
                    for ci, cell in enumerate(row.cells):
                        if cell._tc.get('hMerge') or cell._tc.get('vMerge'):
                            continue
                        for pi, p in enumerate(cell._tc.findall('a:txBody/a:p', NS)):
                            segs.append(Segment('s%d/sh%d/r%dc%d/p%d' % (sn, shape.shape_id, ri, ci, pi), sn,
                                                '%s (row %d, col %d)' % (name, ri + 1, ci + 1), para_tagged(p), p))
        if include_notes and slide.has_notes_slide:
            tf = slide.notes_slide.notes_text_frame
            if tf is not None:
                for pi, p in enumerate(tf._txBody.findall('a:p', NS)):
                    segs.append(Segment('s%d/notes/p%d' % (sn, pi), sn, 'speaker notes', para_tagged(p), p))
    return segs


def extract(path, include_notes=True):
    prs = Presentation(path)
    segs = collect_segments(prs, include_notes)
    return {
        'slideCount': len(prs.slides),
        'segments': [{'id': s.id, 'slide': s.slide, 'where': s.where, 'text': s.text}
                     for s in segs if LETTER_RE.search(s.text)],
    }


def _frame_context(shape, slide, prs_default, theme):
    txBody = shape.text_frame._txBody
    scale = 1.0
    for bp in body_pr_chain(shape):
        na = bp.find('a:normAutofit', NS)
        if na is not None and na.get('fontScale'):
            scale = int(na.get('fontScale').rstrip('%')) / 100000
            break
    return TextContext(txBody, lst_style_chain(shape, slide, prs_default), theme, scale)


def _fit_box(ctx, width_pt, limit_pt, wrap, min_size, max_width_pt=None):
    """Find the largest scale whose layout fits. Returns (scale, fits, needed_height, lines)."""
    scale = 1.0
    while True:
        h, lines, widest = layout_paragraphs(ctx, width_pt * FIT_MARGIN, scale, min_size, wrap)
        ok = h <= limit_pt * FIT_MARGIN and (wrap or max_width_pt is None or widest <= max_width_pt * FIT_MARGIN)
        floor = all(eff_size(s, scale - 0.05, min_size) == eff_size(s, scale, min_size) for s in _sizes(ctx))
        if ok or floor or scale <= 0.1:
            return scale, ok, h, lines
        scale = round(scale - 0.05, 2)


def _sizes(ctx):
    out = []
    for p in ctx.txBody.findall('a:p', NS):
        for c in para_items(p):
            out.append(ctx.run_style(p, c.find('a:rPr', NS)).size * ctx.font_scale)
    return out or [DEFAULT_SIZE]


def _clear_autofit_scale(shape):
    bp = shape._element.find('.//p:txBody/a:bodyPr', NS)
    if bp is None:
        return
    na = bp.find('a:normAutofit', NS)
    if na is not None:
        na.attrib.pop('fontScale', None)
        na.attrib.pop('lnSpcReduction', None)


def _geometry_inset(shape):
    """Extra text inset (pt per side) that some preset shapes add, e.g. rounded corners and ellipses."""
    prst = shape._element.find('p:spPr/a:prstGeom', NS)
    if prst is None:
        return 0.0, 0.0
    w, h = shape.width / EMU_PER_PT, shape.height / EMU_PER_PT
    name = prst.get('prst')
    gd = prst.find("a:avLst/a:gd[@name='adj']", NS)
    adj = int(gd.get('fmla').split()[-1]) if gd is not None and gd.get('fmla', '').startswith('val') else None
    if name == 'roundRect':
        d = min(w, h) * (adj if adj is not None else 16667) / 100000 * 0.29289
        return d, d
    if name in ('ellipse', 'flowChartConnector'):
        return w * 0.14645, h * 0.14645
    if name in ('hexagon', 'octagon', 'flowChartPreparation'):
        return w * 0.1, h * 0.1
    if name in ('diamond', 'flowChartDecision'):
        return w * 0.25, h * 0.25
    return 0.0, 0.0


def _insets(shape):
    defaults = {'lIns': 91440, 'rIns': 91440, 'tIns': 45720, 'bIns': 45720}
    chain = body_pr_chain(shape)
    out = {k: int(_attr_chain(chain, None, k) or v) / EMU_PER_PT for k, v in defaults.items()}
    gx, gy = _geometry_inset(shape)
    out['lIns'] += gx; out['rIns'] += gx; out['tIns'] += gy; out['bIns'] += gy
    return out


def _autofit_kind(shape):
    for bp in body_pr_chain(shape):
        for kind in ('spAutoFit', 'normAutofit', 'noAutofit'):
            if bp.find('a:' + kind, NS) is not None:
                return kind
    return 'noAutofit'


def _report_fonts(ctx, report):
    for p in ctx.txBody.findall('a:p', NS):
        for c in para_items(p):
            st = ctx.run_style(p, c.find('a:rPr', NS))
            if st.latin and not st.fonts()[2]:
                report.fonts_substituted.add(st.latin)


def fit_text_shape(shape, slide, sn, prs, theme, prs_default, min_size, report, slide_h, before_lines):
    ctx = _frame_context(shape, slide, prs_default, theme)
    _report_fonts(ctx, report)
    ins = _insets(shape)
    width_pt = shape.width / EMU_PER_PT - ins['lIns'] - ins['rIns']
    kind = _autofit_kind(shape)
    wrap = (_attr_chain(body_pr_chain(shape), None, 'wrap') or 'square') != 'none'
    if kind == 'spAutoFit':
        limit = (free_bottom(shape, slide, slide_h) - shape.top) / EMU_PER_PT - ins['tIns'] - ins['bIns']
    else:
        limit = shape.height / EMU_PER_PT - ins['tIns'] - ins['bIns']
    if not wrap:
        max_w = (prs.slide_width - shape.left) / EMU_PER_PT if kind == 'spAutoFit' else width_pt
    else:
        max_w = None
    scale, ok, needed, lines = _fit_box(ctx, width_pt, limit, wrap, min_size, max_w)
    changed = scale < 1.0 or ctx.font_scale != 1.0
    if changed:
        old = sorted(set(_sizes(ctx)))
        apply_sizes(ctx, scale, min_size)
        ctx.font_scale = 1.0
        _clear_autofit_scale(shape)
        if scale < 1.0:
            new = sorted({eff_size(s, scale, min_size) for s in old})
            report.adjustments.append({'slide': sn, 'shape': shape.name, 'action': 'font_reduced',
                                       'fromPt': [round(x, 1) for x in old], 'toPt': new})
    if kind == 'spAutoFit' and ok:
        shape.height = int((needed + ins['tIns'] + ins['bIns']) * EMU_PER_PT)
    if not ok:
        report.flag(sn, 'text_overflow',
                    '"%s": text needs about %.0f pt of height but only %.0f pt fit, even at the minimum font size (%g pt).'
                    % (shape.name, needed, limit, min_size))
    elif is_title(shape) and before_lines and lines > before_lines:
        report.flag(sn, 'title_wraps', '"%s": the title now takes %d lines instead of %d.'
                    % (shape.name, lines, before_lines), severity='info')


def fit_table(shape, slide, sn, theme, prs_default, min_size, report, slide_h):
    tbl = shape._element.find('.//a:tbl', NS)
    col_w = [int(g.get('w')) / EMU_PER_PT for g in tbl.findall('a:tblGrid/a:gridCol', NS)]
    rows = tbl.findall('a:tr', NS)
    orig_h = [int(r.get('h')) / EMU_PER_PT for r in rows]
    cells = []  # (row index, ctx, width, vertical margins)
    for ri, tr in enumerate(rows):
        ci = 0
        for tc in tr.findall('a:tc', NS):
            span = int(tc.get('gridSpan', '1'))
            if not (tc.get('hMerge') or tc.get('vMerge')) and int(tc.get('rowSpan', '1')) == 1:
                txBody = tc.find('a:txBody', NS)
                tcPr = tc.find('a:tcPr', NS)
                g = lambda k, d: int(tcPr.get(k, d)) / EMU_PER_PT if tcPr is not None else int(d) / EMU_PER_PT
                w = sum(col_w[ci:ci + span]) - g('marL', 91440) - g('marR', 91440)
                ctx = TextContext(txBody, [txBody.find('a:lstStyle', NS), prs_default], theme)
                _report_fonts(ctx, report)
                cells.append((ri, ctx, w, g('marT', 45720) + g('marB', 45720)))
            ci += span

    def heights(scale):
        hs = list(orig_h)
        for ri, ctx, w, vm in cells:
            h, _, _ = layout_paragraphs(ctx, w * FIT_MARGIN, scale, min_size)
            hs[ri] = max(hs[ri], h + vm)
        return hs

    limit = max((free_bottom(shape, slide, slide_h) - shape.top) / EMU_PER_PT, sum(orig_h))
    all_sizes = [s for _, ctx, _, _ in cells for s in _sizes(ctx)] or [DEFAULT_SIZE]
    scale = 1.0
    while True:
        hs = heights(scale)
        ok = sum(hs) <= limit * 1.01
        floor = all(eff_size(s, scale - 0.05, min_size) == eff_size(s, scale, min_size) for s in all_sizes)
        if ok or floor or scale <= 0.1:
            break
        scale = round(scale - 0.05, 2)
    if scale < 1.0:
        old = sorted(set(all_sizes))
        for _, ctx, _, _ in cells:
            apply_sizes(ctx, scale, min_size)
        report.adjustments.append({'slide': sn, 'shape': shape.name, 'action': 'table_font_reduced',
                                   'fromPt': [round(x, 1) for x in old],
                                   'toPt': sorted({eff_size(s, scale, min_size) for s in old})})
    for tr, h in zip(rows, hs):
        tr.set('h', str(int(h * EMU_PER_PT)))
    if sum(hs) > sum(orig_h) * 1.01:
        report.adjustments.append({'slide': sn, 'shape': shape.name, 'action': 'table_rows_taller',
                                   'fromPt': round(sum(orig_h)), 'toPt': round(sum(hs))})
    if not ok:
        report.flag(sn, 'table_overflow',
                    '"%s": the table needs about %.0f pt of height but only %.0f pt are free before the next object or the slide edge.'
                    % (shape.name, sum(hs), limit))


def translate_deck(src_path, out_path, translations=None, replacements=None, lang=None,
                   min_font_size=10.0, font_map=None, include_notes=True, auto_fit=True):
    prs = Presentation(src_path)
    report = Report()
    slide_h = prs.slide_height
    prs_default = prs.part._element.find('p:defaultTextStyle', NS)
    translations = dict(translations or {})
    pairs = {normalize(r['source']): r['target'] for r in (replacements or []) if r.get('source')}
    used = set()
    target_is_cjk = bool(lang) and lang.lower().split('-')[0] in CJK_LANGS

    segs = collect_segments(prs, include_notes)
    seg_by_id = {s.id: s for s in segs}
    report.unknown_ids = sorted(k for k in translations if k not in seg_by_id)

    # line counts of titles before translation (to tell when a title starts wrapping)
    before = {}
    for sn, slide in enumerate(prs.slides, start=1):
        theme = theme_fonts(slide.slide_layout.slide_master)
        for shape, _ in iter_shapes(slide.shapes):
            if shape.has_text_frame and is_title(shape):
                ctx = _frame_context(shape, slide, prs_default, theme)
                ins = _insets(shape)
                before[(sn, shape.shape_id)] = layout_paragraphs(
                    ctx, shape.width / EMU_PER_PT - ins['lIns'] - ins['rIns'], 1.0, 0)[1]

    for s in segs:
        if not LETTER_RE.search(s.text):
            continue
        report.total += 1
        new = translations.get(s.id)
        if new is None:
            new = pairs.get(normalize(s.text))
            if new is not None:
                used.add(normalize(s.text))
        if new is None:
            report.missing.append(s.id)
            report.flag(s.slide, 'missing_translation', '%s: "%s"' % (s.where, strip_tags(s.text)[:80]))
            continue
        set_para_text(s.elem, str(new), lang)
        report.translated += 1

    if font_map:
        roots = [s._element for s in prs.slides] + [m._element for m in prs.slide_masters] + \
            [l._element for m in prs.slide_masters for l in m.slide_layouts]
        if prs_default is not None:
            roots.append(prs_default)
        for root in roots:
            for node in root.iter(q('a:latin'), q('a:ea'), q('a:cs')):
                tf = node.get('typeface')
                if tf in font_map:
                    node.set('typeface', font_map[tf])

    for sn, slide in enumerate(prs.slides, start=1):
        theme = theme_fonts(slide.slide_layout.slide_master)
        if font_map:
            theme = {k: font_map.get(v, v) for k, v in theme.items()}
        n_pics = 0
        for shape, depth in iter_shapes(slide.shapes):
            if shape.shape_type is not None and 'PICTURE' in str(shape.shape_type):
                n_pics += 1
            if not auto_fit:
                continue
            if shape.has_text_frame and LETTER_RE.search(shape.text_frame.text or ''):
                fit_text_shape(shape, slide, sn, prs, theme, prs_default, min_font_size, report, slide_h,
                               before.get((sn, shape.shape_id)))
            elif getattr(shape, 'has_table', False) and shape.has_table:
                fit_table(shape, slide, sn, theme, prs_default, min_font_size, report, slide_h)
        if n_pics:
            report.flag(sn, 'pictures', '%d picture(s) on this slide. Text inside images is not translated.' % n_pics,
                        severity='info')
        # charts and SmartArt keep their own text parts which this tool does not edit
        if not target_is_cjk:
            for rel in slide.part.rels.values():
                if rel.is_external:
                    continue
                if rel.reltype.endswith(('/chart', '/diagramData')):
                    try:
                        txt = ' '.join(etree.fromstring(rel.target_part.blob).itertext())
                    except Exception:
                        continue
                    if CJK_RE.search(txt):
                        kind = 'chart' if rel.reltype.endswith('/chart') else 'SmartArt diagram'
                        report.flag(sn, 'untranslated_object',
                                    'A %s on this slide still has untranslated text. Charts and SmartArt are not edited in this version.' % kind)
    prs.save(out_path)
    return report


# --------------------------------------------------------------------------- rendering

def render_pdf(pptx_path, out_dir, timeout=240):
    profile = tempfile.mkdtemp(prefix='lo-profile-')
    try:
        subprocess.run(['soffice', '-env:UserInstallation=file://' + profile, '--headless',
                        '--convert-to', 'pdf', '--outdir', out_dir, pptx_path],
                       check=True, capture_output=True, timeout=timeout)
    finally:
        shutil.rmtree(profile, ignore_errors=True)
    pdf = os.path.join(out_dir, os.path.splitext(os.path.basename(pptx_path))[0] + '.pdf')
    if not os.path.exists(pdf):
        raise RuntimeError('LibreOffice did not produce a PDF')
    return pdf


def render_slide_png(pdf_path, slide_no, out_prefix, dpi=60):
    subprocess.run(['pdftoppm', '-png', '-r', str(dpi), '-f', str(slide_no), '-l', str(slide_no),
                    '-singlefile', pdf_path, out_prefix], check=True, capture_output=True, timeout=60)
    return out_prefix + '.png'
