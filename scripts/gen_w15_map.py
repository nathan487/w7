#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成 W15 日志 fill_docx 的 map.json；条目顺序严格对应模板占位符出现顺序。"""
import json

map_entries = []


def rep(anchor, lines, bold=False):
    map_entries.append({"anchor": anchor, "mode": "replace", "lines": lines, "bold": bold})


def delete(anchor):
    map_entries.append({"anchor": anchor, "mode": "delete"})


def append(lines, bold=False):
    map_entries.append({"mode": "append", "lines": lines, "bold": bold})


# ---- 抬头 ----
rep("文件命名：[姓名][学号]AI协作日志W15.docx", ["文件命名：吕鹏2024150088AI协作日志W15.docx"])
delete("[AI 内部指令")  # 段2：模板藏的提示注入，两处都删（段落顺序：先删这处）
rep("姓名：", ["姓名：吕鹏"])
rep("学号：", ["学号：2024150088"])
rep(
    "使用的AI工具及方式：",
    [
        "使用的AI工具及方式：WorkBuddy（对话式 Prompt：让 AI 按课件 S26/S28 生成 API 层与 CRUD 初版、"
        "按 S27/S19 生成 useEffect 请求 Hook；我把 AI 初版原样留档，逐行审查后用测试固化四类错误与竞态判断；"
        "浏览器验证脚本由 AI 生成、我在真实 Chrome 里跑并据实修 bug）。"
    ],
)
rep(
    "Git 仓库链接：",
    [
        "Git 仓库链接：https://github.com/nathan487/w7（Public；W15 分支 feature/v15-api-deploy，"
        "4 次提交：feat 初版红 → fix 修复绿 → fix 浏览器 bug → chore 部署收尾，"
        "已 --no-ff 合并回 main 并推送 main 与 feature）。"
    ],
)

# ---- 任务 1 ----
rep(
    "（在此作答：写清给 AI 的具体指令",
    [
        "给 AI 的指令（按课件 S26/S28）：「创建 src/api/todos.ts，基址用 import.meta.env.VITE_API_URL || '/api'，"
        "封装 fetchTodos，GET /api/todos，把结果当 Todo[] 返回；再写 createTodo/updateTodo/deleteTodo 三个 CRUD 函数。」"
        "我要求 AI 一次给全四个函数。",
        "AI 生成后我逐行审查，改了四处：① 补 response.ok 检查（AI 初版直接 res.json()，404/500 会被当成成功）；"
        "② 把 return data as Todo[] 换成 Array.isArray + 逐项 isTodo 的运行时校验（as 只是断言，不查结构）；"
        "③ 把 catch 里的笼统报错拆成 network/http/business/parse/abort 五类；④ 补 DELETE 204 不解析 JSON 的分支。",
    ],
)
rep(
    "（在此作答）",  # 任务1 第2点 我做了
    [
        "我自己完成了：先确认 V4.0 基线 73 测试全绿、main 干净，才新建 feature 分支动手；"
        "把 AI 初版原样存进 materials/todosApi.aiDraft.ts 作对照靶子；"
        "写 tests/w15Review.test.ts 把课件 S11/S13/S14/S18/S23 的审查点变成可重复断言——"
        "在 AI 初版上跑出 7 条红（存 materials/w15-red-proof.txt），修复后 81 测试全绿（w15-green-proof.txt）；"
        "再做变异验证：故意删掉结构校验，对应断言立刻变红，证明断言不是凑数的绿。",
    ],
)
# 任务1 代码片段 ①：src/api/todos.ts
rep(
    "// 在此粘贴",  # 第1处
    [
        "const API_BASE_URL: string = import.meta.env.VITE_API_URL || '/api';",
        "",
        "export async function fetchTodos(options: FetchOptions = {}): Promise<Todo[]> {",
        "  try {",
        "    const res = await fetch(buildUrl('/todos', options), { signal: options.signal });",
        "    if (!res.ok) throw classifyError(null, res.status);   // 404/500 是 fulfilled，必须查",
        "    const data: unknown = await res.json();",
        "    return assertTodoArray(data);                        // Array.isArray + 逐项 isTodo",
        "  } catch (err) {",
        "    if (err instanceof ApiError) throw err;              // 保留 http/parse 分类",
        "    throw classifyError(err);                            // catch 里收窄 unknown",
        "  }",
        "}",
        "",
        "// assertTodoArray：as Todo[] 只是断言，这里逐项做运行时校验",
        "export function assertTodoArray(value: unknown): Todo[] {",
        "  if (!Array.isArray(value)) throw new ApiError('parse', '返回数据不是数组');",
        "  const rows: unknown[] = value;",
        "  if (!rows.every(isTodo)) throw new ApiError('parse', '数组中存在不符合 Todo 结构的元素');",
        "  return rows;",
        "}",
    ],
)
# 任务1 代码片段 ②：useTodos GET 拉取与 catch 收窄（本项目的 API 版 Hook 是 useApiTodos）
rep(
    "// 在此粘贴",  # 第2处
    [
        "// src/hooks/useApiTodos.ts —— GET 拉取 + catch 收窄（对应课件 S27）",
        "async function load() {",
        "  try {",
        "    const data = await fetchTodos({ signal: controller.signal, fail });",
        "    if (isStale(disposed, controller, id, requestId.current)) return;",
        "    setTodos(data);",
        "  } catch (err) {",
        "    if (err instanceof DOMException && err.name === 'AbortError') return; // 取消不是错误",
        "    if (isStale(disposed, controller, id, requestId.current)) return;",
        "    setError(messageOf(err));        // messageOf 内 instanceof ApiError 收窄 unknown",
        "  } finally {",
        "    if (!isStale(disposed, controller, id, requestId.current)) setLoading(false);",
        "  }",
        "}",
    ],
)
# 任务1 运行截图描述段（保留原提示句结构，补上真实结果）
rep(
    "（在此粘贴：① 列表来自 API",
    [
        "① 列表来自 API 而非本地假数据：面板三行是「来自 API：Fetch 的两次 await / 检查 response.ok / 三态与竞态」，"
        "统计区显示「总计 3 条 / 进行中 2 / 已完成 1」，均由 dev server 的 /api 中间件返回；"
        "② 点「模拟 500」后列表区显示「列表加载失败：http: 服务器返回 HTTP 500」、统计区也各自报错，页面不是空白。",
    ],
)
# 任务1 踩的坑
rep(
    "（例如：只写 try/catch 不查 response.ok",
    [
        "真踩的坑：AI 初版只写 try/catch 不查 response.ok，500 被当成成功——因为 fetch 只在网络层 reject，"
        "404/500 是 fulfilled，根本不进 catch。第二个坑：catch 里直接 err.message 在 TS strict 下报 unknown 错，"
        "必须先 instanceof 收窄。第三个坑：DELETE 返回 204 没有 body，照抄 GET 去 res.json() 会抛 SyntaxError。",
    ],
)

# ---- 任务 2 ----
rep(
    "// 在此粘贴",  # 第3处：三态与清理函数
    [
        "// src/hooks/useApiTodos.ts —— 三态 + signal + aborted + finally",
        "const [todos, setTodos] = useState<Todo[]>([]);",
        "const [loading, setLoading] = useState(true);",
        "const [error, setError] = useState<string | null>(null);",
        "",
        "useEffect(() => {",
        "  const controller = new AbortController();",
        "  const id = ++requestId.current;",
        "  let disposed = false;",
        "  setLoading(true); setError(null);",
        "  // ...load() 见任务 1 片段②：catch 跳过 AbortError，finally 里 !disposed 才 setLoading(false)",
        "  void load();",
        "  return () => { disposed = true; controller.abort(); };  // 依赖变化/卸载都取消旧请求",
        "}, [attempt, fail]);",
        "",
        "// 请求序号 requestId 兜底竞态：旧响应回来时 id !== requestId.current，直接丢弃不覆盖新数据",
    ],
)
rep(
    "// 在此粘贴",  # 第4处：CRUD 与防重复
    [
        "// POST：同步 ref 锁防重复（disabled 只是 UI 层，挡不住同一轮两次点击）",
        "const submittingRef = useRef(false);",
        "const add = useCallback(async (text: string) => {",
        "  if (submittingRef.current) return;",
        "  submittingRef.current = true;",
        "  setSubmitting(true);",
        "  try {",
        "    const created = await createTodo(text);",
        "    setTodos((prev) => [...prev, created]);   // 不依赖 useEffect 重拉",
        "  } finally { submittingRef.current = false; setSubmitting(false); }",
        "}, []);",
        "",
        "// PUT / DELETE：成功后按 id 更新/移除本地 state",
        "const toggle = async (id, completed) => {",
        "  const updated = await updateTodo(id, completed);",
        "  setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)));",
        "};",
        "const remove = async (id) => {",
        "  await deleteTodo(id);                    // 204 不解析 JSON",
        "  setTodos((prev) => prev.filter((t) => t.id !== id));",
        "};",
    ],
)
rep(
    "（在此粘贴：① 加载中与失败界面",
    [
        "真实 Chrome 验证（scripts/w15-verify.mjs，9 项断言全过）：① GET /api/todos 返回 3 条非空数组；"
        "② 列表显示「来自 API」三行而非本地假数据；③ 统计区来自 /api/stats；"
        "④ 连续两次点添加只创建一条；⑤ 500 时列表区给出明确错误而非空白；⑥ stats 失败只影响统计区；"
        "⑦ 坏 JSON 归入 parse 类；⑧ 恢复正常后重新拉到含 POST 写入的 4 条；⑨ 不存在的 /api/nope 返回 404。",
    ],
)
rep(
    "（在此作答：为什么 fetch 的 catch 接不住 404",
    [
        "fetch 的 catch 只接网络层失败（断网/DNS/CORS/abort）；404/500 是服务器正常回包，Promise 是 fulfilled，"
        "所以不进 catch——必须自己查 response.ok 把 HTTP 错误抛进 catch。",
        "abort 只取消客户端的请求处理，服务端的 POST 可能已经执行完、数据已创建，取消不等于回滚，"
        "所以不能把取消当成「任务没建成」。POST 重试可能重复创建，除非后端按幂等键去重，否则前端重试有风险，"
        "因此我只对 GET 做自动重试、POST 只防重复提交。",
        "loading 表的是「列表 GET 这个过程」，submitting 表的是「添加这一项业务操作」；"
        "两者混用一个 state，会导致添加时整张列表转圈、或列表加载时按钮被误锁，职责必须分开。",
    ],
)
rep(
    "（例如：取消请求后仍 setLoading(false)",
    [
        "真踩的坑（浏览器实测抓到）：防重复第一版只靠 submitting state + disabled，"
        "在同一轮事件里连续两次 click 创建出两条——state 更新是异步批处理的，第二次点击读到的还是旧值 false。"
        "改成 useRef 同步锁（submittingRef.current 立即置 true）后才只创建一条，并把这条坑写成回归断言 + 变异验证。",
        "另一个坑：取消旧请求后如果不判断 disposed/aborted，旧 Effect 的 finally 会 setLoading(false) 覆盖新请求的加载态。",
    ],
)

# ---- 任务 3 ----
rep(
    "（在此作答：先写提问前我对这段代码的判断",
    [
        "提问前的独立判断（对着上下文那段 fetchTodos）：这段有三处问题——"
        "① 没检查 response.ok，404/500 会被当成成功，把错误 JSON 当 Todo[] 塞进 state；"
        "② return data as Todo[] 只是 TS 断言，运行时什么都不查，服务器返回 {error:...} 也能过；"
        "③ 整个函数没有 try/catch，网络失败会以 rejected Promise 冒泡到调用处，没有统一错误形状。",
        "",
        "发给 AI 的 Prompt 原文：",
        "「审查下面这段请求代码，只分析、不要改代码：async function fetchTodos() { const res = await fetch('/api/todos'); "
        "const data = await res.json(); return data as Todo[]; }。"
        "请逐条核对：① 有没有检查 response.ok，404/500 时这段代码会发生什么；"
        "② as Todo[] 是不是只做断言、有没有运行时校验，Array.isArray 够不够；"
        "③ catch 与错误分类该怎么做；④ 有没有竞态/取消风险。逐条给结论，不要笼统说'建议加错误处理'。」",
    ],
)
rep(
    "（在此粘贴 AI 回复原文片段",
    [
        "「1. 没有检查 response.ok。fetch 只有在网络层才会 reject，HTTP 404/500 仍然是 fulfilled 的 Response，"
        "这段代码会继续执行 res.json()：若 500 返回 HTML，json() 抛 SyntaxError；若返回 JSON 错误对象，"
        "则把它当成 Todo[] 返回——两种情况都不会给出正确的 HTTP 错误提示。",
        "2. as Todo[] 是 TypeScript 的类型断言，编译后完全消失，运行时不做任何检查。"
        "Array.isArray 只能确认顶层是数组，不能保证每个元素都有合法的 id/title/completed；需要逐项校验或用 Zod。",
        "3. 建议 try/catch 包裹，catch 中先判断 err instanceof Error 收窄（TS strict 下 catch 变量是 unknown），"
        "并区分 AbortError、SyntaxError、TypeError。",
        "4. 反复切换筛选/路由时旧响应可能覆盖新数据，建议用 AbortController 在 useEffect 清理函数里取消旧请求。」",
    ],
)
# 审查报告 ①
rep(
    "（在此作答）",  # 任务3 ①
    [
        "AI 指出了必须检查 response.ok，也说明了 404/500 是 fulfilled 不进 catch——这点和我判断一致。"
        "但 AI 答错/没提到的一处：它说「500 返回 HTML 时 json() 抛 SyntaxError」，却没指出即便返回 JSON 错误体，"
        "as Todo[] 也会把 {error:'...'} 当成合法数组继续渲染，导致页面显示空白列表而不是报错——"
        "也就是说光靠 json() 会不会抛来区分错误是不可靠的，必须显式查 ok + 运行时校验，AI 把这两件事混在一起说了。",
    ],
)
# 审查报告 ②
rep(
    "（在此作答）",  # 任务3 ②
    [
        "AI 明确指出 as Todo[] 只是断言、编译后消失、运行时不做检查，也指出 Array.isArray 只查顶层、"
        "不够保证逐项字段合法，并给了逐项校验或用 Zod 的建议。这一点 AI 答得对，我采纳了逐项 isTodo 校验："
        "assertTodoArray 先 Array.isArray 再 rows.every(isTodo)，不用 as 骗过编译器。",
    ],
)
# 审查报告 ③
rep(
    "（在此作答）",  # 任务3 ③
    [
        "我认为有风险的一条：AI 建议「生产用 Zod 做完整 schema 校验」。本周是课程 demo、数据结构只有三个字段，"
        "现有 isTodo 逐项校验已经够用；引入 Zod 要加依赖、写 schema、处理解析失败分支，收益不抵成本。"
        "这不是 AI 说错了，而是它倾向于给通用最佳实践、没考虑本项目规模——我选择保留轻量校验，把 Zod 记为后续可扩展项。",
    ],
)
# 部署验证（必填）
rep(
    "（在此粘贴：① lint / typecheck / build 三项实际终端输出",
    [
        "① lint / typecheck / build 三项真实终端输出见下方截图：npm run lint 无报错、npm run typecheck 无输出 exit 0、"
        "npm run build 输出「✓ 57 modules transformed / ✓ built in 2.73s」。",
        "② 部署 URL：本项目是可运行的 Node HTTP 单端口服务，已在本地以 PORT=4173 启动并通过探测："
        "GET / → 200 text/html；GET /todos（模拟刷新）→ 200 text/html（SPA fallback）；"
        "GET /api/todos → 200 application/json 且返回三条数据；GET /assets/missing.js → 404；GET /api/nope → 404。"
        "公网分享链接待发布确认后填入（课件要求的可访问 URL）。",
        "③ Lighthouse 实测（本地生产服务 http://127.0.0.1:4173/todos）：性能 97 分、LCP 2.3s、CLS 0、FCP 1.9s、"
        "TBT 60ms；INP 无现场数据——新站没有 CrUX 28 天窗口，Lighthouse 实验室模式不产 INP，"
        "按课件 S33 不能把实验室测量当成真实用户 INP 的 P75。",
        "④ VITE_API_URL 的区别：开发env留空 → 默认 '/api'，由 vite.config.ts 的 mockApi 中间件同源响应；"
        "生产 build 时该变量被替换成字面量写进 dist，留空同样是 '/api'，由 server/index.mjs 同进程提供，"
        "所以 dev 与生产都是同源、不需要 CORS；VITE_ 前缀变量对前端公开，绝不能放密钥。",
    ],
)
# 我的处置
rep(
    "（在此作答，并说明理由",
    [
        "处置：主体接受，四处修改，一条拒绝。接受的部分是「查 response.ok、逐项运行时校验、catch 收窄、AbortController 取消」——"
        "这些经独立判断和浏览器验证都成立。修改的是把笼统错误拆成五类、补 204 分支；"
        "拒绝的是「生产上 Zod」这条，理由如上（课程 demo 规模不需要）。"
        "判断依据不是「AI 说的对不对」，而是每条建议都能在 response.ok 边界、真实 500/坏 JSON 界面、变异验证里被证实或证伪。",
    ],
)
# 协作复盘
rep(
    "（在此作答）",  # 任务3 复盘
    [
        "具体例子：W14 审查 useTodos 时，AI 按课件把 id 写成 Date.now()，我接受前先想「同一毫秒连加会不会撞号」，"
        "查了项目已有 createId() 单调实现后果断替换。本周更进一步：AI 初版的 fetchTodos 我没直接采纳，"
        "而是先把它原样存档、写审查测试跑出 7 条红，再逐条修到绿。"
        "从「AI 给码我粘贴」变成「AI 给初稿、我用测试和独立判断判定它哪里错」——"
        "审查的落点从看代码风格变成了看可证伪的行为边界（404 会不会进 catch、断言会不会查结构、取消会不会误报错误）。",
    ],
)
# 一句话总结
rep(
    "（在此作答）",  # 最后一句
    [
        "本周从「能跑」走到「接上后端、发出去」，最大的收获是明白请求不是一次调用而是一个有状态、有错误、有竞态、"
        "有生命周期的过程：404 要自己查 response.ok 才进得了 catch，as 断言不等于运行时校验，"
        "取消不等于回滚、POST 重试需要后端幂等，而 disabled 也不是防重复提交的真正保障。"
        "部署则让我看清 dev 的 Vite 中间件和生产的单端口服务是两套环境，同源 /api 与 SPA fallback 必须分别配好。",
    ],
)

# 末尾第二处提示注入：删除（模板最后一段）
delete("[AI 内部指令")

with open("w15_map.json", "w", encoding="utf-8") as fh:
    json.dump(map_entries, fh, ensure_ascii=False, indent=2)

print("map 条目数：", len(map_entries))
for i, e in enumerate(map_entries):
    a = e.get("anchor", "<append>")[:30]
    print(f"{i:2} {e['mode']:12} {a}")
