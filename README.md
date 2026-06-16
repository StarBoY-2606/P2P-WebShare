# 🚀 P2P Web Share – Direct Browser-to-Browser File Transfer

## 📌 Overview

P2P Web Share is a secure browser-based file sharing platform that enables direct peer-to-peer file transfers using WebRTC. Files are transferred directly between users without being stored on any server, ensuring privacy, speed, and security.

The application uses Socket.IO only for signaling and connection establishment, while the actual file transfer occurs through encrypted WebRTC Data Channels.

---

## ✨ Features

### 🔒 Secure File Sharing
- End-to-end encrypted transfers
- Secret room key generation
- No server-side file storage
- Browser-to-browser communication

### ⚡ High Performance
- Direct P2P transfer using WebRTC
- Chunked file transmission
- Real-time transfer progress
- Large file support

### 🌐 Easy Collaboration
- Create secure rooms instantly
- Join rooms using room codes
- Share room links
- QR Code room sharing

### 🎨 Modern User Experience
- Responsive design
- Drag-and-drop file uploads
- Transfer history
- Connection status indicators
- Real-time notifications
- Dark mode interface

---

## 🏗 Architecture

```text
┌──────────────────┐
│    Browser A     │
└────────┬─────────┘
         │
         │ WebRTC Data Channel
         │
┌────────▼─────────┐
│    Browser B     │
└──────────────────┘

         ▲
         │
         │ Signaling
         │
┌────────┴─────────┐
│ Socket.IO Server │
└──────────────────┘
```

### Frontend
- React 18
- TypeScript
- Vite
- TailwindCSS
- Zustand
- Framer Motion
- Socket.IO Client

### Backend
- Node.js
- Express.js
- Socket.IO
- TypeScript
- CORS
- Rate Limiting

### Communication Layer
- WebRTC Peer Connections
- Data Channels
- ICE Candidate Exchange
- Signaling Server

---

## 📂 Project Structure

```text
p2p-web-share/
│
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── store/
│   │   └── utils/
│   │
│   ├── package.json
│   └── vite.config.ts
│
├── server/
│   ├── src/
│   │   ├── server.ts
│   │   ├── signaling.ts
│   │   └── tests/
│   │
│   ├── package.json
│   └── Dockerfile
│
├── docker-compose.yml
├── .github/
└── README.md
```

---

## 🛠 Tech Stack

| Layer | Technologies |
|---------|------------|
| Frontend | React, TypeScript, Vite |
| Styling | TailwindCSS |
| State Management | Zustand |
| Animation | Framer Motion |
| Real-Time Communication | Socket.IO |
| Peer-to-Peer Transfer | WebRTC |
| Backend | Node.js, Express |
| Testing | Vitest, Jest |
| Deployment | Docker |

---

## ⚙️ Installation

### Prerequisites

- Node.js 18+
- npm or yarn
- Modern Browser (Chrome, Firefox, Edge)

### Clone Repository

```bash
git clone https://github.com/yourusername/p2p-web-share.git
cd p2p-web-share
```

---

## 🔧 Backend Setup

Install dependencies:

```bash
cd server
npm install
```

Create `.env` file:

```env
PORT=5000
ALLOWED_ORIGINS=http://localhost:5173
```

Run development server:

```bash
npm run dev
```

Build production:

```bash
npm run build
npm start
```

---

## 💻 Frontend Setup

Install dependencies:

```bash
cd client
npm install
```

Run development server:

```bash
npm run dev
```

Build production:

```bash
npm run build
```

Preview production build:

```bash
npm run preview
```

---

## 🐳 Docker Deployment

Build and run:

```bash
docker-compose up --build
```

Run in background:

```bash
docker-compose up -d
```

Stop services:

```bash
docker-compose down
```

---

## 🔄 How It Works

### Room Creation

1. User creates a secure room.
2. Room ID is generated.
3. Secret encryption key is generated.
4. Room link or QR code is shared.

### Joining a Room

1. User enters room code.
2. Connects to signaling server.
3. WebRTC handshake begins.
4. Peer connection established.

### Transfer Flow

```text
Create Room
      │
      ▼
Generate Secret Key
      │
      ▼
Share Room Link
      │
      ▼
Peer Joins
      │
      ▼
WebRTC Handshake
      │
      ▼
Encrypted Transfer
      │
      ▼
File Received
```

---

## 🔐 Security

### Encryption
- End-to-end encrypted transfers
- Secret room keys
- Encrypted file chunks
- Client-side encryption/decryption

### Privacy
- No cloud storage
- No file retention
- Direct browser communication
- No third-party file access

### Network Protection
- Rate limiting
- CORS security
- Secure signaling
- Peer validation

---

## 📸 Main Features

### Room Management
- Create rooms
- Join rooms
- QR code sharing
- Shareable links

### File Transfer
- Chunked transfer
- Progress tracking
- Transfer speed monitoring
- Download management

### User Interface
- Drag & Drop upload
- Real-time notifications
- Responsive design
- Dark mode support

---

## 🧪 Testing

### Backend

```bash
cd server
npm test
```

### Frontend

```bash
cd client
npx vitest
```

---

## 📊 Performance

- Direct browser-to-browser communication
- Minimal server bandwidth usage
- Low latency transfer
- Large file handling
- Multiple room support

---

## 🚀 Deployment Options

### Frontend
- Vercel
- Netlify
- Firebase Hosting
- AWS Amplify

### Backend
- Railway
- Render
- DigitalOcean
- AWS EC2
- Azure App Service

---

## 🔮 Future Improvements

- Multi-user file sharing
- Folder transfer support
- Resume interrupted transfers
- Mobile applications
- File compression
- Password-protected rooms
- Push notifications
- Transfer analytics

---

## 🤝 Contributing

1. Fork the repository

```bash
git checkout -b feature/new-feature
```

2. Commit changes

```bash
git commit -m "Add new feature"
```

3. Push branch

```bash
git push origin feature/new-feature
```

4. Open Pull Request

---

## 📝 License

This project is licensed under the MIT License.

---

## 👨‍💻 Author

**Kartik Maihuria**  
Indian Institute of Technology Roorkee

---

## ⭐ Acknowledgements

- WebRTC Community
- React Team
- Socket.IO Team
- Vite Team
- Open Source Contributors

---

### Secure • Fast • Private

P2P Web Share provides a decentralized, secure, and efficient way to transfer files directly between browsers without relying on cloud storage services.