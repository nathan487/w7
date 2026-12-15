#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""W15 插图：按唯一锚点段落在其后依次插入图片段落，不留图注/占位文字。"""
import os
import sys
from copy import deepcopy

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches
from docx.text.paragraph import Paragraph

DOCX = sys.argv[1]
SHOT_DIR = ".workbuddy/screenshots/W15"

doc = Document(DOCX)


def blank_after(para):
    new_p = deepcopy(para._p)
    para._p.addnext(new_p)
    out = Paragraph(new_p, para._parent)
    for run in list(out.runs):
        run._r.getparent().remove(run._r)
    return out


def find_unique(anchor):
    hits = [p for p in doc.paragraphs if anchor in p.text]
    if len(hits) != 1:
        sys.exit(f"锚点 {anchor!r} 命中 {len(hits)} 段，期望 1 段")
    return hits[0]


def add_image_after(anchor, images):
    """images: [(文件名, 宽度英寸)]，按给定顺序插在锚点段后。"""
    cur = find_unique(anchor)
    for image, width in images:
        path = os.path.join(SHOT_DIR, image)
        if not os.path.isfile(path):
            sys.exit(f"图片不存在: {path}")
        pic = blank_after(cur)
        pic.alignment = WD_ALIGN_PARAGRAPH.CENTER
        pic.add_run().add_picture(path, width=Inches(width))
        cur = pic


# 任务1「4. 运行截图」描述段后：API 正常态 + 500 错误态（面板特写）
add_image_after(
    "① 列表来自 API 而非本地假数据",
    [("panel_01_loaded.png", 5.9), ("panel_02_error500.png", 5.9)],
)
# 任务2「3. 运行截图与验证」描述段后：全页运行截图（含 API 面板）
add_image_after("真实 Chrome 验证（scripts/w15-verify.mjs", [("w15_01_api_loaded.png", 5.6)])
# 任务3「4. 部署验证」描述段后：build 三项输出 + Lighthouse 实测
add_image_after(
    "① lint / typecheck / build 三项真实终端输出",
    [("shot_build.png", 4.6), ("shot_lighthouse.png", 5.9)],
)

# 末尾附块：红→绿证据截图（不加粗标题，避免视觉审查 font_mismatch）
last = doc.paragraphs[-1]
cap = blank_after(last)
cap.add_run("附：审查断言 7 条红 → 修复后全绿（真实终端输出）")
cur = blank_after(cap)
cur.alignment = WD_ALIGN_PARAGRAPH.CENTER
cur.add_run().add_picture(os.path.join(SHOT_DIR, "shot_redgreen.png"), width=Inches(5.4))

doc.save(DOCX)
print("插图完成：2 + 1 + 2 + 1 = 6 张")
