# EmoVision X-01
### Advanced Biometric Emotion Detection Suite

![EmoVision Status](https://img.shields.io/badge/Status-Active-success)
![Accurary](https://img.shields.io/badge/Model_Accuracy-High-teal)
![License](https://img.shields.io/badge/License-MIT-blue)

**EmoVision X-01** is a state-of-the-art emotion recognition application that leverages advanced computer vision and deep learning to analyze human facial expressions in real-time. Built with a modern, technical aesthetic, it provides users with immediate, high-confidence behavioral analysis.

---

## 🚀 Key Features

*   **High-Accuracy Detection**: Powered by the `dima806/facial_emotions_image_detection` Vision Transformer (ViT) model from Hugging Face for superior accuracy over traditional CNNs.
*   **Real-Time Analysis**: Process live video feeds or uploaded static images with millisecond response times.
*   **Smart Background Loading**: The AI engine initializes asynchronously, ensuring the UI remains responsive with "System Initializing" status indicators.
*   **Robust Face Tracking**: Integrated OpenCV Haar Cascades for precise face detection and region-of-interest isolation.
*   **Modern Technical UI**: A clean, light-mode interface built with React, Tailwind CSS, and Framer Motion, featuring smooth animations and a professional diagnostic aesthetic.
*   **Adaptive Error Handling**: Intelligent system status monitoring that distinguishes between network issues, model loading states, and detection failures.

---

## 🛠️ Technology Stack

### **Frontend (Client)**
*   **Framework**: React (Vite) + TypeScript
*   **Styling**: Tailwind CSS
*   **Animations**: Framer Motion
*   **Icons**: Lucide React
*   **HTTP Client**: Axios

### **Backend (Server)**
*   **Framework**: FastAPI (Python)
*   **AI/ML**: Hugging Face Transformers (`transformers`, `timm`)
*   **Computer Vision**: OpenCV (`cv2`), Pillow
*   **Server**: Uvicorn

---

## 📦 Installation & Setup

### Prerequisites
*   **Python** 3.8+
*   **Node.js** 16+
*   **Git**

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/emovision.git
cd emovision
```

### 2. Backend Setup
Initialize the Python backend server.

```bash
# Navigate to project root
# Install dependencies
pip install -r requirements.txt

# Run the server
python backend/main.py
```
*The server will start on `http://localhost:8000`. On first run, it will automatically download the necessary AI model (~300MB).*

### 3. Frontend Setup
Launch the React user interface.

```bash
# Open a new terminal
cd frontend-modern

# Install dependencies
npm install

# Start development server
npm run dev
```
*The app will launch at `http://localhost:5173` (or similar).*

---

## 🖥️ Usage Guide

1.  **Launch**: Ensure both Backend and Frontend terminals are running.
2.  **Initialization**: Wait for the **"System Initializing"** indicator to turn **"Stable"**. This means the AI model has loaded into memory.
3.  **Modes**:
    *   **Camera Mode**: Allow browser camera access to scan your face in real-time.
    *   **Library Mode**: Toggle to the library tab to upload existing `.jpg` or `.png` images for analysis.
4.  **Results**: View the detected emotion (e.g., "HAPPY", "SURPRISE") along with a confidence percentage and response time metrics.

---

## 📂 Project Structure

```
EmoVision/
├── backend/                # FastAPI Server
│   └── main.py             # Application entry point & AI logic
├── frontend-modern/        # React Client
│   ├── src/
│   │   ├── App.tsx         # Main UI & Logic
│   │   └── index.css       # Tailwind & Global Styles
│   └── ...
├── data/                   # Data storage (if applicable)
└── requirements.txt        # Python Dependencies
```

---

## ⚠️ Troubleshooting

*   **"System Offline"**: Ensure the backend terminal is running `python backend/main.py`.
*   **"System Initializing" (Stuck)**: The model is downloading. Depending on your internet speed, this may take a few minutes on the first run. Check the backend terminal for download progress.
*   **Camera Issues**: Ensure your browser has permission to access the webcam.

---

## 📜 License

This project is open-source and available under the [MIT License](LICENSE).
