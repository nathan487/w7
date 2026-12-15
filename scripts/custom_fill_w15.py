#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""W15 日志填充：用段落对象 id 做去重 key（skill 的 fill_docx 用 XML 字符串，
相同文本+样式的占位段落会碰撞导致误判未匹配）。其余语义与 fill_docx 一致。"""
import json
import sys

from docx import Document
from docx.text.paragraph import Paragraph
from docx.oxml.ns import qn
from copy import deepcopy


def clear_runs(para):
    for run in list(para.runs):
        run._r.getparent().remove(run._r)


def para_after(anchor, text, bold=False):
    new_p = deepcopy(anchor._p)
    anchor._p.addnext(new_p)
    para = Paragraph(new_p, anchor._parent)
    clear_runs(para)
    if text is not None:
        para.add_run(text).bold = bold
    return para


def find_anchor(doc, anchor, consumed):
    for p in doc.paragraphs:
        if id(p._p) in consumed:
            continue
        if anchor in p.text:
            return p
    return None


def main():
    template, output, map_path = sys.argv[1], sys.argv[2], sys.argv[3]
    entries = json.load(open(map_path, encoding="utf-8"))
    doc = Document(template)
    consumed = set()
    missed = []
    for idx, item in enumerate(entries):
        mode = item.get("mode", "replace")
        anchor = item.get("anchor")
        para = find_anchor(doc, anchor, consumed) if anchor is not None else None
        if para is None:
            missed.append((idx, anchor))
            continue
        consumed.add(id(para._p))

        if mode == "delete":
            para._p.getparent().remove(para._p)
            continue
        lines = item.get("lines", [])
        if mode == "insert_after":
            cur = para
            for line in lines:
                cur = para_after(cur, line, item.get("bold", False))
            continue
        # replace：首行写回原段落，其余插在后面
        clear_runs(para)
        para.add_run(lines[0]).bold = item.get("bold", False)
        cur = para
        for line in lines[1:]:
            cur = para_after(cur, line, item.get("bold", False))

    doc.save(output)
    print(f"处理 {len(entries)} 条，未匹配 {len(missed)} 条")
    for idx, anchor in missed:
        print(f"  未匹配 #{idx}: {anchor!r}")

    # 回读校验：占位符残留应为 0（提示注入段已删）
    check = Document(output)
    text = "\n".join(p.text for p in check.paragraphs)
    for token in ["（在此作答", "在此粘贴", "＿＿＿＿", "[AI 内部指令"]:
        print(f"  残留 {token!r}: {text.count(token)}")
    print("总段落:", len(check.paragraphs))


if __name__ == "__main__":
    main()
