<div align="center">

<h1 style="font-family: 'Palatino Linotype', 'Book Antiqua', 'Georgia', serif; font-size: 3.6rem; letter-spacing: 2px; color: #f48fb1; margin-bottom: 2px; text-shadow: 0 0 28px rgba(232, 90, 144, 0.5);">
  🌹 THE LANGUAGE OF LOVE 🌹
</h1>

<h3 style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; font-weight: 500; color: #dfa442; margin-top: 6px; letter-spacing: 0.8px;">
  ◈ <i>Interactive 3D Typographic Peony-Rose in 117 Native Languages</i> ◈
</h3>

<br/>

[![React](https://img.shields.io/badge/React-18.3-f48fb1?style=for-the-badge&logo=react&logoColor=070306)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-0.169-e85a90?style=for-the-badge&logo=threedotjs&logoColor=ffffff)](https://threejs.org/)
[![GSAP](https://img.shields.io/badge/Animation-GSAP_3.15-dfa442?style=for-the-badge&logo=greensock&logoColor=070306)](https://gsap.com/)
[![Vite](https://img.shields.io/badge/Bundler-Vite_7.3-f9a8d4?style=for-the-badge&logo=vite&logoColor=070306)](https://vite.dev/)
[![Original Concept](https://img.shields.io/badge/Original_Project-Arpita_Tech_AI-ff5d9e?style=for-the-badge&logo=sparkles&logoColor=ffffff)](#08-origin--credits)
[![License: MIT](https://img.shields.io/badge/License-MIT-a78bfa?style=for-the-badge&logo=open-source-initiative&logoColor=0a0c10)](LICENSE)

<br/>

<p align="center" style="font-family: 'Bookman Old Style', 'URW Bookman', serif; font-size: 1.02rem;">
  <b>✦ <a href="#01-project-overview">Overview</a> ✦</b> &nbsp;•&nbsp;
  <b>✦ <a href="#02-8k-demo--interactive-gallery">8K Gallery</a> ✦</b> &nbsp;•&nbsp;
  <b>✦ <a href="#03-interactive-timeline--languages">Timeline &amp; Languages</a> ✦</b> &nbsp;•&nbsp;
  <b>✦ <a href="#04-themes--shareable-presets">Theme Presets</a> ✦</b> &nbsp;•&nbsp;
  <b>✦ <a href="#05-rendering-architecture">Architecture</a> ✦</b> &nbsp;•&nbsp;
  <b>✦ <a href="#06-quick-start">Quick Start</a> ✦</b> &nbsp;•&nbsp;
  <b>✦ <a href="#07-controls--keyboard-shortcuts">Controls</a> ✦</b> &nbsp;•&nbsp;
  <b>✦ <a href="#08-origin--credits">Arpita Tech AI</a> ✦</b>
</p>

---

</div>

<h2 id="01-project-overview" style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; color: #f48fb1;">🌌 01. Project Overview</h2>

<p style="font-family: 'Bookman Old Style', 'URW Bookman', serif; font-size: 1.05rem; line-height: 1.7;">
<b>The Language of Love</b> is an interactive WebGL/Three.js 3D typographic experience that sculpts a blooming peony-rose from <b>22,776 curved <i>"I love you"</i> phrases</b> across <b>117 languages</b>. Powered by procedural surface parameterization, a packed <b>36-font WOFF2</b> canvas atlas, custom instanced shaders, mirror floor reflection, post-processing bloom, and generative Web Audio harmonics, visitors can freely orbit, spotlight any language, switch palettes, and share personalized dedications.
</p>

```
  ┌──────────────────────────┐      ┌──────────────────────────┐      ┌──────────────────────────┐
  │  🔤 36 WOFF2 Font Packs  │ ──❯  │ 🎨 2D Canvas Text Atlas  │ ──❯  │ 🌹 22,776 3D Instances   │
  │  & 117 Native Phrases    │      │  (Width/Aspect Packing)  │      │  (Petals, Stem & Leaves) │
  └──────────────────────────┘      └──────────────────────────┘      └──────────────────────────┘
```

> [!NOTE]
> **Original Source Credit**: This project was originally taken from **Arpita Tech AI** and expanded with interactive multi-language spotlighting, custom themes, 30 categorized quotes, shareable URL presets, Web Audio ambiance, and security hardening. See **[Section 08](#08-origin--credits)** for full attribution.

---

<h2 id="02-8k-demo--interactive-gallery" style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; color: #f48fb1;">📸 02. 8K Demo &amp; Interactive Gallery</h2>

<div align="center">

<kbd>
  <a href="ss/demo.mp4">
    <img src="ss/demo.gif" alt="The Language of Love 8K Demo Preview" width="92%" style="border-radius: 10px; border: 2px solid #e85a90; box-shadow: 0 0 32px rgba(232, 90, 144, 0.3);" />
  </a>
</kbd>

<br/>
<sub style="font-family: 'Bookman Old Style', 'URW Bookman', serif;"><b>◈ Figure 1.0:</b> Click the preview or <a href="ss/demo.mp4"><b>open full 8K UHD Video (7680&times;4320, 30 fps)</b></a> &mdash; Full bloom, English/Hindi leaf spotlight, closing quote, and live language search.</sub>

<br/><br/>

<table>
  <tr>
    <td align="center" valign="top" width="33%">
      <kbd>
        <a href="ss/01-full-bloom.png">
          <img src="ss/01-full-bloom.png" alt="8K Full Bloom and Closing Quote" style="border-radius: 8px; border: 1.5px solid #f48fb1;" />
        </a>
      </kbd>
      <br/>
      <sub><b>◈ Figure 1.1:</b> <a href="ss/01-full-bloom.png"><b>Open 8K PNG</b></a></sub>
      <details>
        <summary><b>🔍 Inspect: Full Bloom &amp; Quote</b></summary>
        <p align="left"><sub>Shows all 72 layered petals fully opened with the closing quote illuminated and interactive HUD phase pills settled at <code>Quote</code>.</sub></p>
      </details>
    </td>
    <td align="center" valign="top" width="33%">
      <kbd>
        <a href="ss/02-english-language-search.png">
          <img src="ss/02-english-language-search.png" alt="8K English Language Search and Highlight" style="border-radius: 8px; border: 1.5px solid #f48fb1;" />
        </a>
      </kbd>
      <br/>
      <sub><b>◈ Figure 1.2:</b> <a href="ss/02-english-language-search.png"><b>Open 8K PNG</b></a></sub>
      <details>
        <summary><b>🔍 Inspect: Language Spotlight</b></summary>
        <p align="left"><sub>Filters <code>"en"</code> in <b>Jump to Language</b>, brings matching <code>English · I Love You</code> forward with glowing bloom, and unlocks <b>Next Spot &rarr;</b>.</sub></p>
      </details>
    </td>
    <td align="center" valign="top" width="33%">
      <kbd>
        <a href="ss/03-gold-theme-dedication.png">
          <img src="ss/03-gold-theme-dedication.png" alt="8K Gold Theme and Dedication Modal" style="border-radius: 8px; border: 1.5px solid #dfa442;" />
        </a>
      </kbd>
      <br/>
      <sub><b>◈ Figure 1.3:</b> <a href="ss/03-gold-theme-dedication.png"><b>Open 8K PNG</b></a></sub>
      <details>
        <summary><b>🔍 Inspect: Gold &amp; Dedicate</b></summary>
        <p align="left"><sub>Switches the palette dynamically to <b>Gold</b>, renders a custom <code>"For Love,"</code> dedication header, and exposes 30 curated quote presets + share link copy.</sub></p>
      </details>
    </td>
  </tr>
</table>

</div>

---

<h2 id="03-interactive-timeline--languages" style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; color: #f48fb1;">📊 03. Interactive Timeline &amp; Languages</h2>

<details open>
<summary><b>⏱️ Click to Toggle: 40-Second Bloom Choreography Breakdown</b></summary>

| Stage Window | HUD Phase | Visual &amp; Camera Action |
| :--- | :---: | :--- |
| **`0.0s → 7.2s`** | `Bud` | Ambient dust awakens (`uDust`), scattered multilingual phrases swirl into a tight bud spiral |
| **`7.2s → 16.0s`** | `Stem` | Bezier stem (`STEM.P0..P3`) grows upward as 3 foliage leaves unfurl outward |
| **`17.8s → 24.85s`** | `Bloom` | Camera smoothly glides onto hero leaf: spotlights **English (`I Love You`)** then **Hindi (`मैं तुमसे प्यार करता हूँ`)** |
| **`16.0s → 32.0s`** | `Bloom` | 72 phyllotaxis petals and 5 sepals unfold radially with smooth camera orbit sweep |
| **`32.0s → 40.0s`** | `Quote` | Full rose centered above mirror floor, closing quote fades in, free interactive 3D orbit unlocks |

</details>

<details>
<summary><b>🌍 Click to Explore: Featured Languages Across 117 Scripts (24 Highlighted)</b></summary>

<br/>

| Language | Native Phrase | Language | Native Phrase | Language | Native Phrase |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **English** | `I Love You` | **Hindi** | `मैं तुमसे प्यार करता हूँ` | **Bengali** | `আমি তোমাকে ভালোবাসি` |
| **French** | `Je t'aime` | **Spanish** | `Te amo` | **Portuguese** | `Eu te amo` |
| **Italian** | `Ti amo` | **German** | `Ich liebe dich` | **Japanese** | `愛してる` |
| **Korean** | `사랑해` | **Chinese (Simp.)** | `我爱你` | **Chinese (Trad.)** | `我愛你` |
| **Arabic** | `أحبك` | **Russian** | `Я тебя люблю` | **Turkish** | `Seni seviyorum` |
| **Thai** | `ฉันรักคุณ` | **Greek** | `Σ' αγαπώ` | **Dutch** | `Ik hou van jou` |
| **Indonesian** | `Aku cinta kamu` | **Marathi** | `मी तुझ्यावर प्रेम करतो` | **Nepali** | `म तिमीलाई माया गर्छु` |
| **Tamil** | `நான் உன்னை காதலிக்கிறேன்` | **Telugu** | `నేను నిన్ను ప్రేమిస్తున్నాను` | **Gujarati** | `હું તને પ્રેમ કરું છું` |

</details>

### 🔤 Bundled Script Subsets (`36` WOFF2 Files) &amp; Phase Allocation
```mermaid
pie title Typographic Font Subsets by Script Region (36 WOFF2)
    "South & Southeast Asian Scripts" : 14
    "East Asian CJK & Hangul" : 9
    "Latin Extensions" : 5
    "Middle Eastern & Ethiopic" : 4
    "Greek, Armenian & Georgian" : 4
```

```mermaid
pie title 40s GSAP Bloom Choreography (Seconds)
    "Bloom & Leaf Spotlight (16.0s - 32.0s)" : 16.0
    "Stem & Foliage Rise (7.2s - 16.0s)" : 8.8
    "Quote & Final Frame (32.0s - 40.0s)" : 8.0
    "Bud Assembly (0.0s - 7.2s)" : 7.2
```

---

<h2 id="04-themes--shareable-presets" style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; color: #f48fb1;">🎨 04. Themes &amp; Shareable Presets</h2>

<p style="font-family: 'Bookman Old Style', 'URW Bookman', serif; font-size: 1.02rem;">
Customize your own greeting via query parameters sanitized safely at startup in <code>readUrlState()</code> inside <code>src/App.jsx</code>:
</p>

| Preset Name | Theme Accent | Ready-to-Use Query String | Use Case |
| :--- | :---: | :--- | :--- |
| **Rose Classic** | `#bf1f5c` | `/?theme=rose&to=Love` | Signature glowing magenta peony-rose |
| **Gold Dedication** | `#dfa442` | `/?theme=gold&to=Love&loop=1` | Warm champagne gold with auto-replay |
| **Crimson Velvet** | `#a50e2b` | `/?theme=crimson&to=My%20Heart` | Deep ruby glow with intense highlights |
| **Blush Sakura** | `#e89ab4` | `/?theme=blush&to=Best%20Friend` | Soft pastel petals for friends &amp; loved ones |

<details>
<summary><b>💬 Click to Browse Quote Categories (`30` Built-in Quotes)</b></summary>

- **All (`30`)** — Full collection cycled via `← Prev`, `Next →`, and `Shuffle` inside **Dedicate**
- **Love** · **Flower** · **For Her** · **Friends** · **Loved Ones** — Filter quotes by recipient mood or write any custom message up to 180 characters
</details>

> [!TIP]
> **Smart Occlusion-Aware Spot Tour**: Picking a language in **Jump to Language** ranks uncluttered spots via `countOccluders()`, builds a spatial tour across petals and leaves, and lets **Next Spot &rarr;** step smoothly between phrases while still allowing free mouse/touch dragging.

---

<h2 id="05-rendering-architecture" style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; color: #f48fb1;">🧬 05. Rendering Architecture</h2>

```mermaid
flowchart TD
    subgraph Startup ["INITIALIZATION : FONTS & GEOMETRY"]
        A["languageData.json (117 Languages)"] --> B["textAtlas.js (36 WOFF2 Subsets)"]
        B --> C["Canvas Texture Atlas + UV Bounds"]
        C --> D["petalCoordinates.js (buildFlower)"]
        D --> E["22,776 Curved Word Instances"]
    end

    subgraph Runtime ["REAL-TIME FRAME : THREE.JS & GSAP"]
        F["Experience.jsx (40s GSAP Timeline)"] -->|Drives Uniforms| G["TypographyFlower Shader"]
        F -->|Drives Camera Orbit| H["CameraController.jsx (SLERP + Inertia)"]
        E --> G
        G --> I["EffectComposer (Bloom + Vignette + Mirror Floor)"]
        J["OverlayHUD.jsx (React HUD)"] -->|Search / Theme / Dedicate| F
    end

    style Startup fill:#0f060c,stroke:#dfa442,stroke-width:2px,color:#fcd34d
    style Runtime fill:#0f060c,stroke:#e85a90,stroke-width:2px,color:#f48fb1
    style I fill:#0f060c,stroke:#f9a8d4,stroke-width:2px,color:#fff2f6
```

---

<h2 id="06-quick-start" style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; color: #f48fb1;">🚀 06. Quick Start</h2>

<details open>
<summary><b>⚡ Commands &amp; Dev Mode Flags</b></summary>

```bash
# 1. Install dependencies & launch interactively in browser
npm start

# 2. Start Vite dev server (supports ?seek=SECONDS & ?pause in dev mode)
npm run dev

# 3. Build optimized production bundle (or single-file standalone HTML)
npm run build
npm run build:single
```

- **Local preview**: `http://localhost:5173`
- **LAN phone preview (`npx vite --host`)**: `http://<YOUR_LOCAL_IP>:5173`
</details>

---

<h2 id="07-controls--keyboard-shortcuts" style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; color: #f48fb1;">🎮 07. Controls &amp; Keyboard Shortcuts</h2>

| Input / Control | Action | Interactive Notes |
| :--- | :--- | :--- |
| **Drag / Touch Move** | Orbit 3D rose smoothly | Works both after bloom and during focused language inspection with inertia |
| **Mouse Wheel / Pinch** | Zoom camera | Clamp range `0.55 – 30` units (`0.65 – 22` during language tour) |
| **Hover Word** | Live phrase tooltip | Raycasts curved phrase coordinates and displays native script + language name |
| **Languages &rarr; Next Spot &rarr;** | Search &amp; tour 117 languages | Rapid switching (`3+` jumps) automatically accelerates rotation to 1 smooth turn |
| **Sound** | Generative ambient harmonics | Toggles synthesized `AmbientAudio` chord pad + chimes |
| **Loop** | Auto-replay cycle | Replays bloom smoothly `3.6s` after completion (`?loop=1`) |
| **`R` / `Esc` Keys** | Replay / Clear focus | Restarts growth (`R`) or exits active language spotlight (`Esc`) |

---

<h2 id="08-origin--credits" style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; color: #dfa442;">✨ 08. Origin &amp; Credits</h2>

> [!IMPORTANT]
> **Original Concept &amp; Inspiration — Arpita Tech AI**  
> This project was **originally taken from _Arpita Tech AI_**, whose creative 3D typographic flower concept inspired the foundation of this repository.

Building upon the original **Arpita Tech AI** project, this enhanced edition adds:
- Expanded **117-language** offline WOFF2 typography atlas (`22,776` instanced word ribbons)
- Dual-language **English &amp; Hindi** leaf spotlight mid-bloom choreography
- Interactive **Jump to Language** search with occlusion-aware **Next Spot &rarr;** tour and inertia dragging
- **4 themes** (`rose`, `crimson`, `blush`, `gold`), **30 categorized quotes**, shareable URL presets, Web Audio ambiance, security hardening, and **8K showcase assets**

---

<h2 id="09-license" style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; color: #f48fb1;">📜 09. License</h2>

Distributed under the **[MIT License](LICENSE)** &mdash; Copyright &copy; 2026 Priyanshu Pundir.

<div align="center">

---

🌹 **Star this repository if you enjoyed The Language of Love &mdash; originally inspired by Arpita Tech AI!** 🌹

</div>
