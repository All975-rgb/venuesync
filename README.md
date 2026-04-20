<p align="center">
  <img src="https://img.shields.io/badge/VenueSync-Spatial%20Intelligence-6366f1?style=for-the-badge&logo=radar&logoColor=white" alt="VenueSync"/>
</p>

<h1 align="center">🏟️ VenueSync — Real-Time Venue Command Center</h1>

<p align="center">
  <b>Edge-powered spatial intelligence for crowd coordination, predictive analytics, and AI-driven staff dispatching in large-scale sporting venues.</b>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Built%20With-Vanilla%20JS-F7DF1E?style=flat-square&logo=javascript" />
  <img src="https://img.shields.io/badge/Canvas-HTML5-E34F26?style=flat-square&logo=html5" />
  <img src="https://img.shields.io/badge/Edge%20AI-NVIDIA%20Jetson-76B900?style=flat-square&logo=nvidia" />
  <img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" />
</p>

---

## 🎯 Problem Statement

Managing crowd safety in 40,000+ capacity venues is a **life-or-death operational challenge**. Current systems rely on:
- 🔴 Manual headcounts with 15–30 minute lag
- 🔴 Siloed security radios with no unified operational picture
- 🔴 Reactive emergency response instead of predictive prevention

**VenueSync** transforms venue operations from reactive to **predictive** using edge-deployed sensor fusion, real-time crowd physics simulation, and AI-driven staff orchestration.

---

## 🚀 Key Features

### 📊 Real-Time Command Center Dashboard
- **Live Crowd Density Map** — Interactive stadium blueprint with zone-level heatmaps
- **⚡ Smart Dispatch Suggestions** — AI-powered staff deployment recommendations per zone
- **KPI Telemetry Strip** — Total Crowd, Wait Times, Gate Throughput, Sensor Uptime
- **Crowd Flow Analytics** — 60-min rolling time-series with 1H/3H/6H views

### 🗺️ Interactive Venue Map
- **3-Layer Visualization** — Density, Flow, and Sensor layers with toggle controls
- **Drag-to-Rotate & Scroll-to-Zoom** — Full touch/mouse interactivity
- **Color-Coded Legend** — Dynamic thresholds (Green/Yellow/Orange/Red) per layer type

### 📈 Predictive Analytics Engine
- **PCA Surge Prediction** — Principal Component Analysis for crowd surge forecasting
- **Historical Trend Analysis** — Live zone history buffer with correlated telemetry
- **Sensor Correlation** — Temperature, LiDAR, and Flow data linked to occupancy

### 👥 AI Staff Dispatch
- **Zone-Level Recommendations** — Automated "Deploy +N Crowd Control / Security" actions
- **Staff Donut Chart** — Real-time deployment breakdown by role (Security, Medical, Crowd Control, Maintenance, Cleaning)
- **Manpower Grid** — Live allocation matrix with drag-and-rebalance

### ⚠️ Emergency Protocols
- **3-Mode Operations** — Normal Entry → Exit Protocol → Emergency Mode
- **Evacuation Routing** — Automatic gate switching and high-drain crowd outflow (15–35% per tick)
- **Active Alert Feed** — Timestamped alerts with severity classification

### 🖥️ Edge Node Monitoring
- **Device Fleet Dashboard** — NVIDIA Jetson node health, uptime, and telemetry streams
- **Sensor Array Status** — LiDAR, Thermal, RGB pipeline monitoring

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   VenueSync Dashboard                   │
│              (Vanilla JS + HTML5 Canvas)                │
├────────────────────┬────────────────────────────────────┤
│   Simulation       │        Render Pipeline             │
│   Engine           │                                    │
│  ┌──────────────┐  │  ┌──────────────┐  ┌────────────┐ │
│  │ Crowd Physics│  │  │ KPI Renderer │  │ Canvas Map │ │
│  │ (Organic     │  │  │ (Synced to   │  │ (Rotate/   │ │
│  │  Drift ±0.5%)│  │  │  ZONES[])    │  │  Zoom)     │ │
│  └──────┬───────┘  │  └──────────────┘  └────────────┘ │
│         │          │                                    │
│  ┌──────▼───────┐  │  ┌──────────────┐  ┌────────────┐ │
│  │ Correlated   │  │  │ Suggestions  │  │ Analytics  │ │
│  │ Telemetry    │  │  │ Engine (AI)  │  │ Charts     │ │
│  │ (Temp/LiDAR) │  │  │              │  │            │ │
│  └──────────────┘  │  └──────────────┘  └────────────┘ │
├────────────────────┴────────────────────────────────────┤
│              ZONES[] — Master State Array               │
│         (Single Source of Truth for all modules)        │
└─────────────────────────────────────────────────────────┘
                          │
                   ┌──────▼──────┐
                   │ NVIDIA      │
                   │ Jetson Orin │
                   │ Edge Nodes  │
                   └─────────────┘
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Vanilla JavaScript, HTML5, CSS3 |
| **Rendering** | HTML5 Canvas (2D Context) |
| **Typography** | Inter + JetBrains Mono (Google Fonts) |
| **Design System** | Custom CSS Design Tokens (Solarized Light) |
| **Simulation** | Custom physics engine (organic drift model) |
| **Edge Hardware** | NVIDIA Jetson Orin Nano (target deployment) |
| **Hosting** | Python HTTP Server / Static deployment |

---

## ⚡ Quick Start

```bash
# Clone the repository
git clone https://github.com/your-username/venuesync.git
cd venuesync

# Serve locally (Python 3)
python3 -m http.server 8080

# Open in browser
open http://localhost:8080
```

> No build step. No npm install. No dependencies. Pure vanilla JS.

---

## 📱 Pages

| Page | Description |
|------|-------------|
| **Dashboard** | Real-time command center with KPIs, crowd density, staff deployment, and AI dispatch suggestions |
| **Venue Map** | Full-page interactive stadium blueprint with 3 data layers |
| **Analytics** | Historical trends, sensor correlation, and predictive models |
| **Staff Dispatch** | Zone-level staff allocation with drag-and-rebalance interface |
| **Edge Nodes** | Hardware fleet monitoring for NVIDIA Jetson edge devices |

---

## 🎨 Design Philosophy

- **Solarized Light** base theme for extended operational use (reduces eye strain in control rooms)
- **Data-ink ratio** maximized — every pixel serves an operational purpose
- **Professional control room aesthetic** — inspired by NASA Mission Control and Bloomberg Terminal
- **No framework overhead** — 0 dependencies, instant load, runs on any device

---

## 📊 Simulation Engine

The core simulation uses a **deterministic organic drift model**:

- **Crowd Movement**: ±0.5% per tick with gradual inertia (no unrealistic spikes)
- **Correlated Telemetry**: Temperature = `base + (occupancy × 0.003)`, LiDAR = `±3% of crowd`, Flow = `crowd × randomFactor`
- **Emergency Mode**: 15–35% crowd drain per tick with automatic gate switching
- **KPI Derivation**: Wait Time, Throughput, Occupancy all computed from `ZONES[]` master array

---

## 🏆 Built for H2S Hackathon

**Category**: SaaS / Real-Time Operations  
**Theme**: Edge AI + Spatial Intelligence  
**Solo Build**: Designed, coded, and deployed by a single developer  

---

## 📄 License

MIT © 2026 Alok

---

<p align="center">
  <b>Built with 💜 for H2S Hackathon</b><br/>
  <sub>VenueSync — Because every second counts when 40,000 people are in your venue.</sub>
</p>
