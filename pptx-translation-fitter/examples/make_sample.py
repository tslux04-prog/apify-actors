"""Build the Korean sample deck used in the README and tests."""
import sys
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor

prs = Presentation()
KO = '맑은 고딕'


def style(run, size=None, bold=None, color=None):
    run.font.name = KO
    if size: run.font.size = Pt(size)
    if bold is not None: run.font.bold = bold
    if color: run.font.color.rgb = RGBColor.from_string(color)


# 1. title slide
s = prs.slides.add_slide(prs.slide_layouts[0])
s.shapes.title.text = '2027년 스마트 물류 혁신 제안서'
s.placeholders[1].text = '주식회사 한빛로지스 · 전략기획팀'
for sh in s.placeholders:
    for p in sh.text_frame.paragraphs:
        for r in p.runs: style(r)

# 2. bullets with an emphasised phrase
s = prs.slides.add_slide(prs.slide_layouts[1])
s.shapes.title.text = '현황 및 문제점'
for r in s.shapes.title.text_frame.paragraphs[0].runs: style(r)
tf = s.placeholders[1].text_frame
items = [
    [('물류센터 3곳의 평균 출고 리드타임은 ', None), ('2.4일', 'C00000'), ('로 업계 평균보다 길다', None)],
    [('수작업 재고 관리로 인한 오출고율 1.8%', None)],
    [('야간 인력 확보가 어려워 성수기 처리량이 제한됨', None)],
    [('고객사 요청 대응에 평균 6시간 소요', None)],
]
for i, parts in enumerate(items):
    p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
    for text, color in parts:
        r = p.add_run(); r.text = text; style(r, 28, bold=bool(color), color=color)

# 3. text boxes side by side
s = prs.slides.add_slide(prs.slide_layouts[5])
s.shapes.title.text = '추진 전략'
for r in s.shapes.title.text_frame.paragraphs[0].runs: style(r)
boxes = [('자동화', '피킹 로봇과 자동 분류기를 도입해 처리량을 높인다'),
         ('데이터', '실시간 재고 대시보드로 오출고를 줄인다'),
         ('인력', '숙련 인력을 관제 업무로 재배치한다')]
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_AUTO_SIZE, MSO_ANCHOR
for i, (head, body) in enumerate(boxes):
    box = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.4 + i * 3.1), Inches(2.0), Inches(2.9), Inches(2.2))
    box.fill.solid(); box.fill.fore_color.rgb = RGBColor.from_string('DEEBF7')
    box.line.color.rgb = RGBColor.from_string('1F4E79')
    tf = box.text_frame; tf.word_wrap = True; tf.auto_size = MSO_AUTO_SIZE.NONE; tf.vertical_anchor = MSO_ANCHOR.TOP
    p = tf.paragraphs[0]; r = p.add_run(); r.text = head; style(r, 24, True, '1F4E79')
    p = tf.add_paragraph(); r = p.add_run(); r.text = body; style(r, 20, False, '000000')
note = s.shapes.add_textbox(Inches(0.4), Inches(6.6), Inches(9.2), Inches(0.5))
r = note.text_frame.paragraphs[0].add_run(); r.text = '※ 세부 일정은 별첨 참조'; style(r, 14)

# 4. table
s = prs.slides.add_slide(prs.slide_layouts[5])
s.shapes.title.text = '단계별 추진 일정 및 예산'
for r in s.shapes.title.text_frame.paragraphs[0].runs: style(r)
rows = [('단계', '기간', '주요 내용', '예산'),
        ('1단계', '1~3월', '현장 진단 및 요구사항 정의', '1.2억 원'),
        ('2단계', '4~8월', '피킹 로봇 및 분류기 설치', '8.5억 원'),
        ('3단계', '9~10월', '재고 대시보드 구축 및 연동', '2.1억 원'),
        ('4단계', '11~12월', '안정화 및 인력 재배치', '0.7억 원')]
gf = s.shapes.add_table(len(rows), 4, Inches(0.4), Inches(1.6), Inches(9.2), Inches(3.6))
widths = [1.2, 1.5, 4.7, 1.8]
for i, w in enumerate(widths): gf.table.columns[i].width = Inches(w)
for ri, row in enumerate(rows):
    gf.table.rows[ri].height = Inches(0.72)
    for ci, val in enumerate(row):
        cell = gf.table.cell(ri, ci); cell.text = val
        for r in cell.text_frame.paragraphs[0].runs: style(r, 20, ri == 0)
foot = s.shapes.add_textbox(Inches(0.4), Inches(5.6), Inches(9.2), Inches(0.6))
r = foot.text_frame.paragraphs[0].add_run(); r.text = '총 사업비 12.5억 원 (부가세 별도)'; style(r, 18, True)

out = sys.argv[1] if len(sys.argv) > 1 else 'sample-ko.pptx'
prs.save(out)
print(out)
