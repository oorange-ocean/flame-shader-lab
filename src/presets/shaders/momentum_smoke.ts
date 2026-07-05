import type { FlamePreset } from "../types";

// 改编自 Shadertoy 3dXfW2（未标注许可，按 Shadertoy 默认 CC BY-NC-SA 3.0 对待，勿直接商用）。
// 原理：Buffer A 自反馈迭代一张 2D 速度场——每像素采样周围 5 个旋转方向 × 2 个半径的
// 速度并做"动量平均"，加上浮力项后沿平均动量方向回溯采样（半拉格朗日平流的简化版）；
// Image pass 用速度模长经双色 ramp 上色（快的地方是火，慢的弥散区是烟）。
export const momentumSmoke: FlamePreset = {
  id: "momentum_smoke",
  name: "Momentum Smoke · 流烟",
  nameEn: "Momentum Smoke",
  category: "fantasy",
  description: "真正\u201c流动\u201d起来的烟：不是噪声贴图的伪流动，而是一张持续演化的速度场，烟会打卷、分叉、留涡。适合探索烟雾主导的状态（阴燃、消散），也是研究 feedback 流体模拟的最小样本。注意：Shadertoy 默认 CC BY-NC-SA 3.0（禁止商用），仅限 lab 内研究参考。",
  technique: "Multi-pass feedback: momentum-averaged 2D flow",
  techTags: ["Multi-pass", "Feedback", "Fluid", "Smoke", "CC BY-NC-SA"],
  sourceLabel: "改编自 Shadertoy 3dXfW2",
  sourceUrl: "https://www.shadertoy.com/view/3dXfW2",
  floatBuffers: true,
  parameters: {
    speed: 1.0,
    turbulence: 0.8,
    colorInner: "#e8ad3b",
    colorOuter: "#ffffff",
    wind: 0.0,
    scale: 1.0,
    intensity: 1.0,
  },
  renderPasses: [
    {
      id: "momentum_smoke_sim",
      name: "Buffer A · 速度场模拟",
      type: "buffer",
      inputs: [
        { channel: 0, source: "self" },
        { channel: 1, source: "noise" },
      ],
      code: `#define ROTATIONS 5
#define SAMPLE_ROUNDS 2
#define PI2 6.2831853071

// GLSL ES 1.0 的全局初始化器不允许调用内建函数（cos/sin），预计算写死：
// angle = PI2 / 5 = 1.256637...，unwindAngle = angle / 1.5 = 0.837758...
const mat2 rotate = mat2(0.309016994, 0.951056516, -0.951056516, 0.309016994);
const mat2 unwind = mat2(0.669130606, -0.743144825, 0.743144825, 0.669130606);

vec2 getAverageMomentum(sampler2D img, vec2 p, float r) {
    vec2 avg = vec2(0.0);

    for (int i = 0; i < SAMPLE_ROUNDS; i += 1) {
        vec2 offset = vec2(r, 0.0);

        for (int j = 0; j < ROTATIONS; j += 1) {
            // 把 "p + offset" 处的速度旋转 unwind，得到它对当前点的影响
            // （原作还带 mip bias r*10.0，我们的 render target 无 mipmap，
            //   bias 0.1~0.2 本来也接近 0 级，省略后行为几乎一致）
            avg += texture2D(img, p + offset).xy * unwind;
            offset = offset * rotate;
        }

        r *= 2.0;
    }

    return avg / float(ROTATIONS * SAMPLE_ROUNDS);
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = fragCoord.xy / iResolution.xy;

    float srcScale = clamp(u_scale, 0.5, 2.0);
    vec2 source = vec2(0.5, 0.15);
    float sourceDist = length(source - uv);
    vec2 current = texture2D(iChannel0, uv).xy;

    // 热源：从噪声贴图里滚动取样注入速度（负值，所以必须用浮点缓冲）
    if (sourceDist < 0.1 * srcScale) {
        vec2 uv2 = uv + vec2(0.0, -iTime * u_speed / 5.0);
        float dimmer = 0.7 * (0.4 + 0.75 * u_turbulence)
            * pow(cos(sourceDist / srcScale * PI2), 20.0);

        current.x -= dimmer * texture2D(iChannel1, uv2).x;
        current.y -= dimmer * texture2D(iChannel1, uv2 + 0.5).x;
    }

    // 最小查找半径
    float r = 0.01;

    vec2 avg = getAverageMomentum(iChannel0, uv, r);

    // 浮力：热气上升，越接近顶部越"冷"速度越小；wind 加水平漂移
    avg += vec2(u_wind * 0.2 * uv.y, -0.5 * (1.0 - uv.y));

    // 沿平均动量回溯采样（半拉格朗日平流）
    vec2 next = texture2D(iChannel0, uv + avg * r).xy;
    fragColor = vec4(mix(current, next, 0.9), 0.0, 1.0);

    // 耗散
    fragColor *= (1.0 - uv.y * 0.01);
}`,
    },
    {
      id: "momentum_smoke_image",
      name: "Image · 火烟上色",
      type: "image",
      inputs: [{ channel: 0, source: "buffer", passId: "momentum_smoke_sim" }],
      code: `vec3 colorRamp(float heat) {
    return smoothstep(
        vec3(0.0),
        1.0 - vec3(0.05, 0.1, 0.2),
        vec3(heat)
    );
}

vec3 fireColorRamp(float heat, float h) {
    float value = pow(heat, 1.0 + h * 10.0);

    // 每通道饱和阈值：越小该通道越先亮。由 u_color_inner 反推，
    // 默认 #e8ad3b 时约等于原作的 vec3(0.05, 0.1, 0.2)（红色火）
    vec3 target = mix(vec3(0.25), vec3(0.03), clamp(u_color_inner, 0.0, 1.0));

    return smoothstep(vec3(0.0), target, vec3(value));
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = fragCoord / iResolution.xy;

    vec2 vel = texture2D(iChannel0, uv).xy;
    float value = length(vel);
    vec3 smoke = colorRamp(value) * pow(uv.y + 0.2, 3.0) * u_color_outer;
    vec3 fire = fireColorRamp(value, uv.y);
    vec3 bg = mix(
        vec3(0.0),
        vec3(0.1, 0.15, 0.2),
        uv.y
    );

    fragColor = vec4((bg + max(fire, smoke)) * u_intensity, 1.0);
}`,
    },
  ],
  shaderCode: `// 多 pass preset：实际渲染逻辑在 renderPasses 里（速度场模拟 + 上色），
// 这里是给编辑器兜底展示的 Image pass 副本。
vec3 colorRamp(float heat) {
    return smoothstep(vec3(0.0), 1.0 - vec3(0.05, 0.1, 0.2), vec3(heat));
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = fragCoord / iResolution.xy;
    vec2 vel = texture2D(iChannel0, uv).xy;
    vec3 smoke = colorRamp(length(vel)) * pow(uv.y + 0.2, 3.0);
    fragColor = vec4(smoke, 1.0);
}`,
};
