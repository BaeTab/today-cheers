# 🍸 Today Cheers (Midnight Lounge)

[![Firebase Hosting](https://img.shields.io/badge/Firebase-Hosting-FFCA28?style=flat&logo=firebase&logoColor=white)](https://today-cheers.web.app)
[![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)](https://vitejs.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

**Today Cheers** is a private, emotional "Midnight Lounge" where users can refine their daily emotions through a ritual of sharing memories. It's designed to be a quiet digital hideout for decompression and reflection.

## ✨ Project Vision
> "Refining the residues of a weary day into a golden glass of memory."

The project focuses on **Premium Aesthetics** and **Emotional Interaction**. Every action, from uploading a photo to submitting a thought, is treated as a "Ritual" in a virtual lounge.

## 🛠 Tech Stack
- **Frontend**: React 18 (TypeScript)
- **Build Tool**: Vite
- **Styling**: Vanilla CSS (Custom Glassmorphism Design System)
- **Animations**: Framer Motion
- **Backend/DB**: Firebase (Authentication, Firestore, Storage)
- **UX/UI**: Lucide React Icons, Canvas Confetti!

## 🌟 Key Features

### 1. The Pouring Ritual (Memory Submission)
Instead of a standard loading state, submitting a memory triggers a "Beer Filling" animation. Your raw emotions are "refined" into a golden glass of beer, complete with foam, waves, and rising bubbles.

### 2. Memory Constellation (Interactive Galaxy)
Memories are visualized as stars in a personal constellation. 
- **Deterministic Positioning**: Stars are placed based on the memory's unique hash.
- **Emotional Coloring**: The star's color reflects the emotion captured that day.
- **Interactive Preview**: Hovering over a star reveals a glimpse of that day's reflection.

### 3. Polaroid Gallery
A tactile, analogue-style gallery where memories are presented as scattered Polaroid photos on a wooden lounge table, complete with "Washi Tape" decorations.

### 4. Beer Cap Collection
Gamified progression where users collect unique beer caps (Classic, Midnight, Mystic, etc.) as they share more memories.

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- Firebase Account

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/baetab/today-cheers.git
   cd today-cheers
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Setup Environment Variables:
   Create a `.env` file in the root directory:
   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```

## 📜 Development Commands
- `npm run dev`: Start local development server
- `npm run build`: Build for production
- `npm run preview`: Preview the production build locally
- `firebase deploy`: Deploy to Firebase Hosting

## 🎨 Design System
The app uses a custom glassmorphism system defined in `index.css`:
- `--primary`: Sophisticated Gold (`#c5a059`)
- `--bg-darker`: Deep Midnight (`#05070a`)
- `condensation-glass`: A custom blur effect simulating a cold glass surface.

## 📄 License
This project is licensed under the [MIT License](LICENSE).

---
Created with ❤️ for the midnight dreamers.
