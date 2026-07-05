# AGENTS.md — Life Flame Shader Lab

给设计师用的"人生焰色"WebGL 火焰工作台。React 19 + Vite + Express，**WebGL1**（不是 WebGL2）。始终用简体中文回复。

## 常用命令

```bash
npm run dev      # 开发服务器，http://localhost:3100（先检查是否已在运行）
npm run lint     # 即 tsc --noEmit，改完代码必须跑
npm run build    # vite build + esbuild 打包 server
```

## 目录导览

| 路径 | 作用 |
| --- | --- |
| `src/presets/shaders/` | 技术探索类 preset，每个 preset 一个文件（shader 源码内嵌为字符串） |
| `src/presets/products/` | 产品口径类 preset，每个 preset 一个文件 |
| `src/presets/shaderPresets.ts` | 聚合 `shaders/` 下所有 preset，导出 `SHADER_PRESETS` |
| `src/presets/productPresets.ts` | 聚合 `products/` 下所有 preset，导出 `PRODUCT_PRESETS` |
| `src/presets/index.ts` | `PRESET_ORDER` 控制 UI 展示顺序，漏注册会直接 throw |
| `src/presets/types.ts` | `FlamePreset` 接口定义 |
| `src/flameSystem.ts` | 业务数据层：12 星座焰色、6 日状态、参数→shader 适配 |
| `src/components/ShaderCanvas.tsx` | WebGL 桥接层：编译、uniform 绑定、多 pass |
| `server.ts` | Express：登录 + `/api/flame-design` 读写用户设计资产 |
| `data/` | 用户数据，不进 Git，不要手改 |
| `logs/shader分享-*.md` | 团队技术文档：为什么用 shader、噪声/FBM/domain warping/raymarching 详解 |

## 添加新 shader preset 的流程

1. 在 `src/presets/shaders/`（探索类）或 `src/presets/products/`（产品类）下新建 `<preset_id>.ts`，导出一个 camelCase 命名的 `FlamePreset` 对象（如 `glass_flame.ts` 导出 `glassFlame`）；
2. 在对应的聚合文件 `shaderPresets.ts` / `productPresets.ts` 里 import 并加入数组；
3. 把 preset `id` 加进 `src/presets/index.ts` 的 `PRESET_ORDER`；
4. 把 `id` 加进 `src/App.tsx` 的 tab 白名单，否则 UI 不显示：shader tab 用 `SHADER_LIBRARY_IDS`，合盘 tab 用 `SYNASTRY_PROTOTYPE_IDS`；
5. 若要接入日状态/焰色系统，在 `flameSystem.ts` 的 `adaptMotionToShader` 里补一个 case（把语义参数映射到该 shader 的合理区间）并将 id 加入 `SHADER_ADAPTATION_IDS`；
6. 填写 `description`（业务用途）、`technique`、`techTags`、`sourceLabel/sourceUrl`（如果改编自 Shadertoy 必须注明出处）。

### shader 代码必须遵守的约定

- **WebGL1 / GLSL ES 1.0**：`ShaderCanvas` 用的是 `getContext("webgl")`。
  - 提供 `void main()` + `gl_FragColor` 时需自己声明全部 uniform；
  - 提供 Shadertoy 风格 `mainImage()` 时，桥接层会自动注入 uniform 声明并包 `main()`，`texture()` 会被自动替换为 `texture2D()`；
  - 循环边界必须是编译期常量；浮点字面量必须带小数点；函数先定义后使用。
- **统一业务 uniform**（7 个，所有 preset 必须支持）：`u_speed`、`u_turbulence`、`u_color_inner`、`u_color_outer`、`u_wind`、`u_scale`、`u_intensity`。颜色写死在 shader 里是错误的——颜色必须来自 uniform，否则焰色系统无法驱动。
- **不要直接用 `tanh()`**（部分 WebGL1 驱动大输入 NaN），复制仓库里现成的 `safeTanh`。
- **性能预算**（移动端 web）：raymarch ≤ 128 步（现有 preset 都在 50 上下）；每步 noise 求值尽量 ≤ 4；FBM ≤ 4 octave；每像素总迭代 ≤ 1000。
- **渲染分辨率**：`ShaderCanvas` 默认按 CSS 像素渲染（`maxPixelRatio=1`，与 Shadertoy 一致）。不要改回跟随 `devicePixelRatio`——Retina 屏上像素量 ×4，帧率直接掉到 1/4，而火焰这类软发光体在 1x 下几乎看不出差别。
- 多 pass 效果用 `renderPasses` 字段（参考 `emberlight_single_pass`），feedback 用 `inputs: [{ channel: 0, source: "self" }]`。
- feedback buffer 里要存**有符号或超出 [0,1] 的值**（如流体模拟的速度场）时，preset 必须设 `floatBuffers: true`（参考 `momentum_smoke`）——默认 8-bit 缓冲会把负值截断成 0，模拟直接失效。

## 验证方式

没有测试框架。shader 改动的验证流程：

1. `npm run lint` 保证 TS 通过；
2. 视觉验证用无头 Chrome 截帧对比（不要只看编译通过）：写一个内嵌 shader 源码的最小 HTML（全屏三角形 + 手动绑 uniform + 通过 `?t=` 传固定时间），然后
   `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --screenshot=out.png --virtual-time-budget=3000 "file://…/test.html?t=4.8"`；
   对动画类 shader 至少截 3~4 个关键相位（如合盘的 分离/牵引/接触/融合），逐帧检查再迭代参数；
3. 临时测试文件放 `tmp-*` 目录，验证完删除。

## 其他约定

- 参数语义链：产品含义 → `visualGoal` 文字 → 5 个运动参数。新增焰色/状态时先写 `visualGoal` 再调参，参考 `flameSystem.ts` 现有条目的写法。
- `FlamePalette.designNotes` 记录设计意图和反例（"不要做成…"），修改配色时必须先读。
- shader 深层技术原理（噪声、domain warping、SDF、raymarch、合盘碰撞的完整拆解）见 `logs/shader分享-02-核心技术拆解.md`，不要在代码注释里重复长篇理论。
