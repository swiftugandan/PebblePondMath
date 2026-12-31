# PebblePond Maths

A calm, tactile UK Key Stages 1 & 2 maths puzzle book for children aged 6 to 10—turning classic primary maths challenges into hands-on interactive boards, lighthearted pond mini-games, and a PIN-locked Parent Space.

Inspired by the UK Department for Education's *Mathematical Challenges for Able Pupils in Key Stages 1 and 2* (DfEE 0083/2000).

## Features

- **Playable Welcome Experience**: First-time visitors can try a live 10-second *Four-Pin Bowling* mini-puzzle right in the hero before entering the app, with a calm UK Years 1–6 curriculum overview below and a footer **About** link to revisit anytime.
- **20 Interactive Puzzle Boards**: Tactile manipulatives across Number, Money, Logic, and Shape—British coin trays and rails, bowling pins, symmetry mirror lines, alien crew builders, cross-road and Albert Square spatial rings, odd-number scales, and detective safes—each with an optional on-board drawing pad.
- **Growth-Mindset 3-Step Clues & Extra Twist**: Clues 1 and 2 offer strategy nudges without spoiling the answer and keep all 3 stars; only opening the Step 3 worked example adjusts the score to 2 stars. Once solved, an optional **Extra Twist** unlocks for a bonus star.
- **3 Pond Mini-Games**: Quick mental-maths practice across *Stepping Stones*, *Hop Across*, and *Keep Rolling* with optional untimed mode and year-band-scaled questions.
- **Calm Practice Deck**: Missed game questions wait calmly in **Practice** with no countdown timer, non-spoiler strategy clues, and fresh twin questions for double stars.
- **PIN-Locked Parent Space**: Manage sibling profiles, adjust daily puzzle goals, toggle mini-game timers and access, lock year bands, browse the full 83-challenge UK reference catalog with answers and talk prompts, and optionally sign in with Google to sync progress via Firebase Firestore.
- **Works Offline-First as Guest**: Starts immediately on the current device using local storage with zero ads and no required sign-up.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4
- **Icons & Guided Tour**: Lucide React, custom hand-drawn SVG mascots, Driver.js
- **Audio**: Lightweight procedural Web Audio sound effects with one-tap mute
- **Optional Cloud Sync**: Firebase Authentication (Google) & Cloud Firestore

## Getting Started

### Prerequisites

- Node.js 20+ and npm

### Local Development

```bash
npm install
npm run dev
```

The app starts on `http://localhost:3000`.

### Build & Type Check

```bash
npm run lint
npm run build
npm run preview
```

## Project Structure

- `public/` — Vector and raster favicons, Apple Touch icon, OpenGraph social card, Web App Manifest, and `robots.txt`
- `src/components/` — Interactive views (`LandingPage`, `PuzzleStudio`, `GoofyFishPhysicsArena`, `FixItAndGuideView`, `ParentSpace`, `RoughNotesOverlay`, `GettingStartedTour`, `StickFigures`)
- `src/data/` — 20 interactive UK STEM puzzles, 83-challenge DfEE parent catalog, and mini-game/Practice question generators
- `src/lib/` — Local & Firestore family persistence, Firebase client setup, and procedural sound engine

## License

This project is licensed under the [MIT License](./LICENSE).
