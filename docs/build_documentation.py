from pathlib import Path
import re
import sys
from PIL import Image, ImageDraw, ImageFont
from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

root=Path(__file__).resolve().parents[1]
assets=root/'docs/images/documentation'; assets.mkdir(parents=True,exist_ok=True)
regular=Path('C:/Windows/Fonts/segoeui.ttf')
bold=Path('C:/Windows/Fonts/segoeuib.ttf')
navy='#17364D'; teal='#087E83'; line='#D5E0DC'

def screen(file,title,desc,rows):
    im=Image.new('RGB',(1440,790),'#F5F6F2'); d=ImageDraw.Draw(im)
    d.rectangle((0,0,1440,100),fill=navy)
    d.text((1370,40),'Career Bridge',font=ImageFont.truetype(str(bold),32),fill='white',anchor='ra')
    d.text((1370,150),title,font=ImageFont.truetype(str(bold),30),fill=navy,anchor='ra')
    d.text((1370,195),desc,font=ImageFont.truetype(str(regular),18),fill='#52676D',anchor='ra')
    for i,(a,b,c) in enumerate(rows):
        y=250+i*125
        d.rounded_rectangle((60,y,1380,y+100),radius=14,fill='white',outline=line,width=2)
        d.text((1330,y+30),a,font=ImageFont.truetype(str(bold),21),fill=navy,anchor='ra')
        d.text((1330,y+70),b,font=ImageFont.truetype(str(regular),16),fill='#52676D',anchor='ra')
        d.rounded_rectangle((100,y+28,330,y+72),radius=9,fill='#DCEFE8')
        d.text((310,y+49),c,font=ImageFont.truetype(str(regular),15),fill=teal,anchor='ra')
    im.save(assets/file)

screen('jobs-screen-concept.png','Public opportunities','Search published jobs and internships',[('Data Analyst Intern','Bridge Technology | Cairo | Hybrid','Internship'),('Frontend Developer','Horizon Digital | Giza | Remote','Full time'),('HR Assistant','Nile Group | Cairo | On site','Internship')])
screen('seeker-screen-concept.png','Job seeker dashboard','Manage your profile, applications and saved jobs',[('Applications','Follow employer status updates','04 active'),('Saved opportunities','Private list of available roles','07 saved'),('University recommendations','Roles shared by your university','03 new')])
screen('recruiter-screen-concept.png','Recruiter workspace','Manage company opportunities and applicants',[('Company profile','Review status and public details','Approved'),('Data Analyst Intern','Review applications and resumes','08 applicants'),('University referrals','Review eligible student referrals','02 pending')])
screen('operations-screen-concept.png','University and admin workspace','Review affiliations, recommendations and publishing',[('Affiliation requests','Check student ID and consent','Pending'),('Opportunity reviews','Approve company and job before publishing','Pending'),('University referrals','Student invitation after recruiter review','Track')])

def diagram(file,title,items):
 im=Image.new('RGB',(1600,500),'#F5F6F2'); d=ImageDraw.Draw(im)
 d.text((1520,55),title,font=ImageFont.truetype(str(bold),30),fill='#17364D',anchor='ra')
 n=len(items); gap=28; bw=(1460-gap*(n-1))//n; y1,y2=175,360
 for i,(head,sub) in enumerate(items):
  x=70+i*(bw+gap); d.rounded_rectangle((x,y1,x+bw,y2),radius=18,fill='white',outline='#D5E0DC',width=3)
  d.rounded_rectangle((x,y1,x+bw,y1+60),radius=18,fill='#17364D')
  d.rectangle((x,y1+40,x+bw,y1+60),fill='#17364D')
  d.text((x+bw-18,y1+31),head,font=ImageFont.truetype(str(bold),19),fill='white',anchor='rm')
  d.text((x+bw-18,y1+105),sub,font=ImageFont.truetype(str(regular),15),fill='#52676D',anchor='rm')
  if i<n-1:
   ax=x+bw+4; ay=(y1+y2)//2; d.line((ax,ay,ax+gap-9,ay),fill='#087E83',width=5)
   d.polygon([(ax+gap-9,ay),(ax+gap-18,ay-8),(ax+gap-18,ay+8)],fill='#087E83')
 im.save(assets/file)

diagram('architecture-flow.png','Career Bridge layered architecture',[('Frontend','React + TypeScript'),('REST API','ASP.NET Core 10'),('Application','Use-case services'),('Domain','Business rules'),('Infrastructure','EF Core + Identity'),('Storage','SQL Server + PDFs')])
diagram('university-referral-flow.png','University referral and student invitation',[('Student','Affiliation + consent'),('University','Select eligible student'),('Recruiter','Review referral'),('Student','Accept or decline'),('Application','Created on acceptance')])

doc=Document(); sec=doc.sections[0]
sec.page_width=Cm(21); sec.page_height=Cm(29.7); sec.top_margin=Cm(1.8); sec.bottom_margin=Cm(1.7); sec.left_margin=sec.right_margin=Cm(2)
for n in ('Normal','Title','Heading 1','Heading 2','Heading 3'):
 s=doc.styles[n]; s.font.name='Noto Sans Arabic'; s._element.rPr.rFonts.set(qn('w:eastAsia'),'Noto Sans Arabic'); s._element.rPr.rFonts.set(qn('w:cs'),'Noto Sans Arabic')
doc.styles['Normal'].font.size=Pt(10.5); doc.styles['Normal'].paragraph_format.space_after=Pt(5); doc.styles['Normal'].paragraph_format.line_spacing=1.14
for n,z,c in [('Title',25,'17364D'),('Heading 1',17,'17364D'),('Heading 2',13,'087E83')]:
 s=doc.styles[n]; s.font.size=Pt(z); s.font.bold=True; s.font.color.rgb=RGBColor.from_string(c); s.paragraph_format.keep_with_next=True

source=root/('docs/CAREER_BRIDGE_DOCUMENTATION_EN.md' if len(sys.argv)>1 and sys.argv[1].upper().endswith('_EN.MD') else 'docs/CAREER_BRIDGE_DOCUMENTATION_AR.md')
is_en=source.name.endswith('_EN.md')
lines=source.read_text(encoding='utf8').splitlines()
cover_title=lines[0].removeprefix('# ').strip()
cover_sub=lines[2].replace('**','').replace('  ',' ').strip()
cp=doc.add_paragraph(); cp.alignment=WD_ALIGN_PARAGRAPH.CENTER; cp.paragraph_format.space_before=Pt(100); cp.paragraph_format.space_after=Pt(8)
cr=cp.add_run(cover_title); cr.bold=True; cr.font.name='Noto Sans Arabic'; cr.font.size=Pt(30); cr.font.color.rgb=RGBColor.from_string('17364D')
for r in cp.runs: r._element.get_or_add_rPr().append(OxmlElement('w:rtl'))
sp=doc.add_paragraph(); sp.alignment=WD_ALIGN_PARAGRAPH.CENTER; sp.paragraph_format.space_after=Pt(24)
sr=sp.add_run(cover_sub); sr.font.name='Noto Sans Arabic'; sr.font.size=Pt(13); sr.font.color.rgb=RGBColor.from_string('52676D')
badge=doc.add_table(rows=1,cols=1); badge.alignment=WD_TABLE_ALIGNMENT.CENTER; badge.autofit=False; badge.columns[0].width=Cm(12.5)
cell=badge.cell(0,0); cell.text=''; shade=OxmlElement('w:shd'); shade.set(qn('w:fill'),'087E83'); cell._tc.get_or_add_tcPr().append(shade)
bp=cell.paragraphs[0]; bp.alignment=WD_ALIGN_PARAGRAPH.CENTER
br=bp.add_run('CAREER BRIDGE  •  PROJECT REPORT'); br.bold=True; br.font.name='Noto Sans Arabic'; br.font.size=Pt(12); br.font.color.rgb=RGBColor(255,255,255)
mp=doc.add_paragraph(); mp.alignment=WD_ALIGN_PARAGRAPH.CENTER; mp.paragraph_format.space_before=Pt(25)
mr=mp.add_run('Prepared for project presentation  |  December 2026' if is_en else 'نسخة للمناقشة والتسليم  |  ديسمبر ٢٠٢٦'); mr.font.name='Noto Sans Arabic'; mr.font.size=Pt(10); mr.font.color.rgb=RGBColor.from_string('52676D')
doc.add_page_break()

def para(text,style=None):
 p=doc.add_paragraph(style=style); p.alignment=WD_ALIGN_PARAGRAPH.RIGHT; p._p.get_or_add_pPr().append(OxmlElement('w:bidi'))
 add_rich_runs(p,text)
 for r in p.runs: r.font.name='Noto Sans Arabic'; r._element.get_or_add_rPr().append(OxmlElement('w:rtl'))
 return p

def add_rich_runs(p,text):
 for x in re.split(r'(\[[^\]]+\]\(https?://[^)]+\)|\*\*.*?\*\*|`[^`]+`)',text):
  if not x: continue
  if x.startswith('[') and '](' in x and x.endswith(')'):
   label,url=x[1:-1].split('](',1)
   rel=p.part.relate_to(url,'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink',is_external=True)
   link=OxmlElement('w:hyperlink'); link.set(qn('r:id'),rel)
   run=OxmlElement('w:r'); props=OxmlElement('w:rPr')
   color=OxmlElement('w:color'); color.set(qn('w:val'),'087E83'); props.append(color)
   underline=OxmlElement('w:u'); underline.set(qn('w:val'),'single'); props.append(underline)
   run.append(props); node=OxmlElement('w:t'); node.text=label; run.append(node); link.append(run); p._p.append(link)
  elif x.startswith('**') and x.endswith('**'): p.add_run(x[2:-2]).bold=True
  elif x.startswith('`') and x.endswith('`'):
   r=p.add_run(x[1:-1]); r.font.name='Consolas'; r.font.size=Pt(9)
  else: p.add_run(x)
 for r in p.runs: r.font.name='Noto Sans Arabic'; r._element.get_or_add_rPr().append(OxmlElement('w:rtl'))
 return p

lines=source.read_text(encoding='utf8').splitlines(); i=3; code=False; block=[]
while i<len(lines):
 s=lines[i].rstrip()
 if s.startswith('```'):
  if not code: code=True; block=[]
  else:
   p=doc.add_paragraph(); p.paragraph_format.left_indent=Cm(.4); p.paragraph_format.right_indent=Cm(.4)
   sh=OxmlElement('w:shd'); sh.set(qn('w:fill'),'F1F5F3'); p._p.get_or_add_pPr().append(sh)
   r=p.add_run('\n'.join(block)); r.font.name='Consolas'; r.font.size=Pt(8); code=False
  i+=1; continue
 if code: block.append(s); i+=1; continue
 if not s.strip() or s=='---': i+=1; continue
 if s.startswith('|'):
  rows=[]
  while i<len(lines) and lines[i].lstrip().startswith('|'):
   row=[x.strip() for x in lines[i].strip().strip('|').split('|')]
   if not all(re.fullmatch(r':?-{3,}:?',x or '-') for x in row): rows.append(row)
   i+=1
  if rows:
   t=doc.add_table(rows=len(rows),cols=max(map(len,rows))); t.style='Table Grid'
   for ri,row in enumerate(rows):
    for ci in range(len(t.columns)):
     cell=t.cell(ri,ci); cell.text=''; p=cell.paragraphs[0]; p.alignment=WD_ALIGN_PARAGRAPH.RIGHT; p._p.get_or_add_pPr().append(OxmlElement('w:bidi'))
     val=row[ci] if ci<len(row) else ''; add_rich_runs(p,val)
     for r in p.runs: r.font.name='Noto Sans Arabic'; r.font.size=Pt(9); r.bold=ri==0; r._element.get_or_add_rPr().append(OxmlElement('w:rtl'))
     if ri==0:
      r.font.color.rgb=RGBColor(255,255,255); sh=OxmlElement('w:shd'); sh.set(qn('w:fill'),'17364D'); cell._tc.get_or_add_tcPr().append(sh)
  continue
 m=re.match(r'!\[(.*?)\]\((.*?)\)',s)
 if m:
  p=doc.add_paragraph(); p.alignment=WD_ALIGN_PARAGRAPH.CENTER; p.add_run().add_picture(str(root/'docs'/m.group(2)),width=Cm(16.1))
  p=doc.add_paragraph(m.group(1)); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
  for r in p.runs: r.font.size=Pt(9); r.italic=True; r.font.name='Noto Sans Arabic'
 elif s.startswith('# '): para(s[2:],'Title')
 elif s.startswith('## '): para(s[3:],'Heading 1')
 elif s.startswith('### '): para(s[4:],'Heading 2')
 elif s.startswith('> '): para(s[2:])
 elif s.startswith('- '): para(s[2:],'List Bullet')
 elif re.match(r'^\d+\. ',s): para(re.sub(r'^\d+\. ','',s),'List Number')
 else: para(s)
 i+=1

header=sec.header.paragraphs[0]; header.text='CAREER BRIDGE  |  '+('PROJECT DOCUMENTATION' if is_en else 'توثيق المشروع')
header.alignment=WD_ALIGN_PARAGRAPH.LEFT if is_en else WD_ALIGN_PARAGRAPH.RIGHT
for r in header.runs: r.font.name='Noto Sans Arabic'; r.font.size=Pt(8); r.font.color.rgb=RGBColor.from_string('087E83')
footer=sec.footer.paragraphs[0]; footer.alignment=WD_ALIGN_PARAGRAPH.CENTER
r=footer.add_run('Career Bridge  •  '+('Page ' if is_en else 'صفحة ')); r.font.name='Noto Sans Arabic'; r.font.size=Pt(8)
f=OxmlElement('w:fldSimple'); f.set(qn('w:instr'),'PAGE'); footer._p.append(f)
doc.core_properties.title='توثيق مشروع Career Bridge'; doc.core_properties.subject='تقرير المشروع للمناقشة والتسليم'; doc.core_properties.author='فريق Career Bridge'
dest=root/('docs/CAREER_BRIDGE_DOCUMENTATION_EN.docx' if is_en else 'docs/CAREER_BRIDGE_DOCUMENTATION_AR.docx'); doc.save(dest)
print(f'Created {dest} | {len(doc.paragraphs)} paragraphs | {len(doc.tables)} tables | {len(list(assets.glob("*.png")))} illustrations')
