import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const HMR_PORT = Number(process.env.VITE_HMR_PORT || 24678);

// Parse JSON payloads
app.use(express.json());

// Initialize Gemini SDK with telemetry header
const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

// Base GLSL template and helper functions provided to the model
const GLSL_GUIDELINES = `
You are an expert GLSL shader programmer specializing in procedural effects, volumetric rendering, and 3D raymarching fire/plasma simulations in WebGL 1.0 (GLSL ES 1.00).
Your goal is to write a highly optimized, stunningly beautiful, and expressive 3D Raymarched Volumetric Flame Shader that renders a procedural 3D flame based on the user's creative request.

The fragment shader MUST be written in GLSL ES 1.00 (WebGL 1.0 compatible) and adhere to these constraints:
1. Always start with:
   precision mediump float;
2. Use the exact uniforms provided below. Do not declare any other uniforms.
   uniform vec2 u_resolution; // Canvas dimensions in pixels (width, height)
   uniform float u_time;      // Playback elapsed time in seconds
   uniform vec2 u_mouse;      // Normalized mouse coordinates [0.0, 1.0]
   
   // Sliders & Custom Parameters:
   uniform float u_speed;      // Time multiplier (e.g. 1.0)
   uniform float u_turbulence; // Noise density / complexity multiplier
   uniform vec3 u_color_inner; // Inner hot core color (RGB values from 0.0 to 1.0)
   uniform vec3 u_color_outer; // Outer colder flame/smoke color (RGB from 0.0 to 1.0)
   uniform float u_wind;       // Lateral shift / tilt factor (-2.0 to 2.0)
   uniform float u_scale;      // Zoom / scale factor of the flame
   uniform float u_intensity;  // Brightness and alpha multiplier

3. Write the fragment shader to write to 'gl_FragColor'.
4. To generate beautiful volumetric 3D flames, you MUST use 3D raymarching (marching along camera rays) combined with procedural turbulence waves. Here is an optimized, WebGL 1.0 compatible volumetric 3D raymarching template that supports all sliders:
   
   void main() {
       // Normalize coordinates and construct camera ray direction
       vec2 uv = (gl_FragCoord.xy * 2.0 - u_resolution.xy) / u_resolution.y;
       float t = u_time * u_speed;
       vec3 dir = normalize(vec3(uv, -1.5));
       float z = 0.0;
       float d = 0.0;
       vec4 O = vec4(0.0);
       
       // Raymarching loop (40-45 iterations for high performance in WebGL 1.0)
       for (int i = 0; i < 45; i++) {
           vec3 p = z * dir;
           
           // Center the camera coordinate space
           p.z += 4.5;
           p.y -= 0.5;
           
           // Optional: Apply mouse rotation to horizontal plane xz
           float mAngle = (u_mouse.x - 0.5) * 3.1415;
           p.xz = mat2(cos(mAngle), -sin(mAngle), sin(mAngle), cos(mAngle)) * p.xz;
           
           // Apply scale (u_scale) and wind tilt skew (u_wind)
           p *= (1.5 / max(u_scale, 0.1));
           p.x -= u_wind * (p.y + 0.8) * 0.5;
           
           // Helical spiral twist to simulate organic flame spin
           float twist = p.y * 0.6 - t * 0.9;
           p.xz = mat2(cos(twist), -sin(twist), sin(twist), cos(twist)) * p.xz;
           
           // Vertical taper/expansion
           float expansion = max(p.y * 0.18 + 1.0, 0.1);
           p /= expansion;
           
           // Volumetric turbulence wave accumulation (highly responsive to u_turbulence)
           float freq = 2.0;
           for (int j = 0; j < 4; j++) {
               p += cos((p.yzx - vec3(t * 7.5, t, freq)) * freq * u_turbulence) / freq;
               freq /= 0.6;
           }
           
           // Distance field to a hollow cone / custom shapes
           d = 0.015 + abs(length(p.xz) + p.y * 0.35 - 0.5) / 7.0;
           
           // Dynamic color palette interpolation using u_color_inner and u_color_outer
           vec3 col = mix(u_color_outer, u_color_inner, 0.5 + 0.5 * sin(z / 1.2 + vec3(0.0, 1.5, 3.0)));
           
           O += vec4(col + 0.12, 1.0) / d;
           z += d * 0.5;
       }
       
       // Scale output intensity, map to Reinhard tone mapping, and clip with soft vignette
       O = O * u_intensity / 1100.0;
       vec3 finalColor = O.rgb / (1.0 + O.rgb);
       float alpha = clamp(O.a / 400.0, 0.0, 1.0);
       
       vec2 normCoord = gl_FragCoord.xy / u_resolution.xy;
       float edgeMask = smoothstep(0.0, 0.08, normCoord.x) * smoothstep(1.0, 0.92, normCoord.x) *
                        smoothstep(0.0, 0.08, normCoord.y) * smoothstep(1.0, 0.92, normCoord.y);
       alpha *= edgeMask;
       
       gl_FragColor = vec4(finalColor * alpha, alpha);
   }

5. Make sure the code is extremely creative, compiling perfectly on WebGL 1.0 without errors. Ensure loops are bound with compile-time constants.
`;

// API endpoint for AI shader generation
app.post("/api/generate-shader", async (req, res) => {
  const { prompt, currentShaderCode } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "Prompt is required" });
  }

  if (!ai) {
    return res.status(503).json({
      error: "Gemini API key is not configured. Please add it to Secrets.",
    });
  }

  try {
    const userMessage = `
User Request: "${prompt}"
${
  currentShaderCode
    ? `\nHere is the current shader code the user is starting with:\n\`\`\`glsl\n${currentShaderCode}\n\`\`\``
    : ""
}

Generate a complete, beautiful GLSL fragment shader and ideal uniform parameters in JSON format.
Your response MUST comply with the requested JSON schema.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: userMessage,
      config: {
        systemInstruction: GLSL_GUIDELINES,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            shaderCode: {
              type: Type.STRING,
              description: "The complete, valid GLSL fragment shader code starting with precision mediump float; and defining main()",
            },
            parameters: {
              type: Type.OBJECT,
              properties: {
                speed: { type: Type.NUMBER, description: "Suggested u_speed value (0.1 to 3.0)" },
                turbulence: { type: Type.NUMBER, description: "Suggested u_turbulence value (0.1 to 3.0)" },
                colorInner: { type: Type.STRING, description: "Suggested u_color_inner in HEX format (e.g., #ff9900)" },
                colorOuter: { type: Type.STRING, description: "Suggested u_color_outer in HEX format (e.g., #ff3300)" },
                wind: { type: Type.NUMBER, description: "Suggested u_wind value (-1.5 to 1.5)" },
                scale: { type: Type.NUMBER, description: "Suggested u_scale value (0.5 to 2.5)" },
                intensity: { type: Type.NUMBER, description: "Suggested u_intensity value (0.5 to 2.5)" },
              },
              required: ["speed", "turbulence", "colorInner", "colorOuter", "wind", "scale", "intensity"],
            },
            explanation: {
              type: Type.STRING,
              description: "A short, elegant explanation of how the shader was forged and the mathematical/artistic choices made (in Chinese). Keep it to 2-3 sentences.",
            },
          },
          required: ["shaderCode", "parameters", "explanation"],
        },
      },
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("Empty response received from Gemini.");
    }

    const data = JSON.parse(resultText.trim());
    res.json(data);
  } catch (error: any) {
    console.error("Error generating shader:", error);
    res.status(500).json({
      error: "Failed to generate shader: " + (error.message || error),
    });
  }
});

// Setup server and bundle routing
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { port: HMR_PORT },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Flame Shader Lab running on port ${PORT}`);
  });
}

startServer();
