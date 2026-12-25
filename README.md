# 🌌 TIME CAPSULE

### Explore the universe on the day you were born.

**TIME CAPSULE** is an interactive web experience that connects your birth date and birthplace with the wonders of the universe. Discover historical context, explore cosmic experiences, and visualize your place in time through an immersive, interactive interface.

---

## ✨ Features

- **Birth Date Exploration** – Enter your birth date to begin a personalized journey through time.
- **Birthplace Autocomplete** – Find and select your birthplace with smart suggestions.
- **Interactive Cosmos** – Explore an immersive 3D cosmic environment.
- **Personality Characters** – Discover character-based experiences connected to your journey.
- **Life Visualization** – Explore visual representations of your life and time.
- **Music Experience** – Enjoy a curated music experience integrated into the journey.
- **Responsive Design** – Designed for desktop, tablet, and mobile screens.
- **Theme Support** – Switch between light and dark themes.

## 🛠️ Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Node.js, Express, TypeScript |
| 3D Experience | Three.js |
| Styling | CSS |
| External Data | NASA API |
| Version Control | Git, GitHub |

## 📁 Project Structure

```text
TIME-CAPSULE/
├── client/          # Frontend application
├── server/          # Backend application
├── render.yaml      # Render deployment configuration
├── README.md
└── DEPLOYMENT.md    # Deployment instructions
```

## 🚀 Run Locally

### Prerequisites

- Node.js 20 or later
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/baladithyamuthireddy-hub/time_capsule.git
cd time_capsule
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create the required environment files using the provided `.env.example` files.

Configure your NASA API key:

```env
NASA_API_KEY=your_nasa_api_key
```

Do not commit real API keys or secret credentials.

### 4. Start the application

Follow the development scripts and instructions defined in the project configuration.

Refer to [DEPLOYMENT.md](DEPLOYMENT.md) for the complete setup and production deployment process.

## ☁️ Deployment

The project is configured for deployment using:

- **Frontend:** Vercel
- **Backend:** Render

Required production environment variables:

| Platform | Variable |
|---|---|
| Render | `NASA_API_KEY` |
| Render | `CORS_ORIGIN` |
| Vercel | `VITE_API_BASE_URL` |

See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed deployment instructions.

## 🔐 Privacy

TIME CAPSULE is designed as a simple public web experience.

- No user registration or login.
- No payment system.
- No Firebase or Firestore user database.
- No personal account database.
- Theme preference is stored locally in the browser.

## 🎯 Project Goal

The goal of TIME CAPSULE is to transform a person's birth date into an engaging journey through history, space, music, and interactive visual experiences.

It brings together web technologies, creative visualization, and astronomy-inspired experiences in one platform.

## 👨‍💻 Developer

**Muthireddy Baladithya**

- GitHub: [@baladithyamuthireddy-hub](https://github.com/baladithyamuthireddy-hub)

---

<p align="center">
  <b>Every date has a story. Every moment belongs to the universe. 🌌</b>
</p>
