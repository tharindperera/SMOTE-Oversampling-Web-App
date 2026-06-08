# 📊 Interactive SMOTE & Oversampling Techniques Web Application

An educational full-stack visualizer and simulator designed to help students, researchers, and machine learning practitioners intuitively understand class imbalance and the geometric/mathematical mechanics of popular oversampling and cleaning algorithms. 

This repository contains a high-performance **FastAPI backend** that processes real-world resampling techniques using the `imbalanced-learn` library, and a rich, interactive **React frontend** built with **Vite**, **Tailwind CSS**, and **Plotly.js** that provides detailed 2D geometric playgrounds and step-by-step mathematical simulators.

---

## 🌟 Key Features & Simulators

### 1. Dynamic Resampling Dashboard (Main Playground)
*   **Three Imbalanced Topologies:** Visualize algorithms on three distinct 2D imbalanced topologies:
    *   *Classification:* Standard linearly separated clusters.
    *   *Moons:* Interlocking crescent-shaped majority and minority clusters.
    *   *Circles:* Nested concentric circular boundaries.
*   **Five Industry-Standard Algorithms:**
    *   **SMOTE (Synthetic Minority Over-sampling Technique):** The baseline linear interpolation approach.
    *   **Borderline-SMOTE:** Isolates oversampling exclusively to minority samples on the decision border.
    *   **ADASYN (Adaptive Synthetic):** Dynamically adjusts sampling density based on the density of surrounding majority points.
    *   **SMOTE-Tomek:** Combines SMOTE oversampling with Tomek Link undersampling to clear overlapping boundaries.
    *   **SMOTE-ENN:** Combines SMOTE oversampling with Edited Nearest Neighbors cleaning.
*   **Real-time Hyperparameter Tuning:** Adjust parameters ($K$-neighbors, $M$-neighbors, and sampling ratios) on the fly using interactive sliders to observe updates instantly.
*   **Change Insights Engine:** A rule-based diagnostic panel that compares your current configuration to a baseline, explaining the geometric effect of your parameter changes (e.g., how changing $K$-neighbors spreads or clusters the synthetic points) and pointing out exactly where to look on the chart.

### 2. Dedicated Algorithm Simulators
*   **Borderline-SMOTE Simulator (`/borderline`):** Visually categorizes minority points in real time into **Safe** (green circles), **Danger** (yellow borders), or **Noise** (red borders). Demonstrates how it targets only the "Danger" points to avoid border blurring and noise propagation.
*   **ADASYN Simulator (`/adasyn`):** Renders green adaptive density halos around minority points representing local difficulty weights. Highlights ADASYN's tendency to overfit by dumping massive amounts of synthetic data around isolated outlier points.
*   **SMOTE-Tomek Pipeline Simulator (`/tomek`):** A step-by-step walk-through of the two-stage pipeline. Generate SMOTE points, find reciprocal nearest neighbors of opposite classes (Tomek Links, highlighted in red), and remove both to form a clean, distinct decision boundary.
*   **SMOTE-NC & SMOTE-N Simulator (`/categorical`):** Breaks down the mathematics of categorical feature sampling:
    *   *SMOTE-NC (Mixed Data):* Demonstrates the continuous feature variance penalty added to distance formulas when categorical values mismatch.
    *   *SMOTE-N (Pure Categorical):* Computes step-by-step Value Difference Metric (VDM) distances, visualizing how probability networks represent class correlations without coordinate space.

---

## 🛠️ Tech Stack

### Backend
*   **FastAPI:** High-performance asynchronous REST API framework.
*   **scikit-learn / imbalanced-learn:** Core machine learning libraries for dataset generation and resampling algorithms.
*   **Pandas & NumPy:** Scientific computing and tabular data structures.
*   **SciPy:** Geometric computations (specifically Euclidean distance thresholds to differentiate original vs. newly synthesized coordinates).
*   **Uvicorn:** ASGI web server implementation.

### Frontend
*   **React (Vite):** Fast, modern build toolchain and component framework.
*   **Tailwind CSS:** Responsive utility-first styling.
*   **Plotly.js (`react-plotly.js`):** Rich, interactive scatter plots supporting real-time panning, zoom, and coordinate hover states.
*   **Lucide React:** Modern, vector icon set.
*   **Axios:** Promise-based HTTP client for API communication.

---

## 📂 Project Structure

```text
├── backend/
│   ├── main.py              # FastAPI entry point, CORS settings, and routes registration
│   ├── requirements.txt     # Python dependencies list
│   ├── routes/
│   │   ├── api.py           # API endpoints (/datasets, /resample)
│   │   └── __init__.py
│   ├── services/
│   │   ├── sampler.py       # Core resampling logic, metrics calculation, and synthetic points tracking
│   │   └── __init__.py
│   └── venv/                # Local Python virtual environment
├── frontend/
│   ├── package.json         # NPM scripts and dependencies
│   ├── vite.config.js       # Vite configuration
│   ├── tailwind.config.js   # Tailwind CSS configuration
│   ├── index.html           # Single Page App index template
│   ├── src/
│   │   ├── main.jsx         # App mounting point
│   │   ├── App.jsx          # Route controller and main layout
│   │   ├── App.css          # Core CSS variables
│   │   ├── components/
│   │   │   ├── Navbar.jsx   # Top navigation header
│   │   │   ├── Chart.jsx    # Interactive scatter plot container
│   │   │   ├── Controls.jsx # Sidebar configuration sliders and selectors
│   │   │   └── InfoPanel.jsx# Algorithm explanations, equations, and trade-offs
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx           # Main playground interface
│   │   │   ├── AdasynSimulator.jsx     # ADASYN simulator
│   │   │   ├── BorderlineSimulator.jsx # Borderline-SMOTE simulator
│   │   │   ├── SmoteTomekSimulator.jsx # SMOTE-Tomek simulator
│   │   │   └── SmoteNCSimulator.jsx    # SMOTE-NC / SMOTE-N simulator
│   │   └── services/
│   │       └── api.js       # Axios client for communication with FastAPI
├── Synthetic Minority Over-sampling Technique Presentation.pdf  # Included presentation slides (PDF format)
└── README.md                # Project documentation
```

---

## 🚀 Setup & Installation

To run this application locally, you will need to start the backend API and the frontend client in two separate terminal windows.

### Prerequisites
*   [Python 3.8+](https://www.python.org/downloads/) installed.
*   [Node.js (v18+) & npm](https://nodejs.org/en) installed.

---

### Step 1: Start the Backend API

1. Navigate to the `backend` folder:
   ```bash
   cd backend
   ```

2. Create a virtual environment:
   ```bash
   python -m venv venv
   ```

3. Activate the virtual environment:
   *   **Windows (PowerShell):**
       ```powershell
       .\venv\Scripts\Activate.ps1
       ```
   *   **Windows (Command Prompt):**
       ```cmd
       venv\Scripts\activate.bat
       ```
   *   **macOS / Linux:**
       ```bash
       source venv/bin/activate
       ```

4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

5. Launch the FastAPI server:
   ```bash
   python main.py
   ```
   *The API will start running on **`http://localhost:8000`**.*

---

### Step 2: Start the Frontend Client

1. Open a new terminal and navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```

2. Install the node packages:
   ```bash
   npm install
   ```

3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   *The React application will launch locally on **`http://localhost:5173`**.*

4. Open your web browser and navigate to `http://localhost:5173` to explore the application!

---

## 📖 Usage Guide

1.  **Select Your Playground:** Use the navigation header at the top to toggle between the **Dashboard** (the main playground) and the specialized simulators (**ADASYN**, **Borderline**, **SMOTE-Tomek**, and **SMOTE-NC/N**).
2.  **Configure Parameters:** In the Dashboard sidebar, select your preferred dataset shape and oversampling algorithm. Adjust the hyperparameter sliders like $K$-Neighbors or Sampling Ratio.
3.  **Run & Compare:** Click **Run Resampling** to update the chart.
4.  **Analyze Deltas:** Toggle **Change Insights** to see an automated analysis explaining the geometric modifications resulting from your configuration changes.
5.  **Examine the Simulators:** Explore the dedicated simulator pages to see step-by-step visual calculations (e.g., highlighting Tomek Links, categorizing boundary noise, or inspecting VDM categorical probability formulas).

---

## 📊 Presentation Slides

For offline presentations, lecture reviews, or mathematical context, the original presentation slides are included in the root folder of this repository as:
*   `Synthetic Minority Over-sampling Technique Presentation.pdf`

This 43-slide deck contains structured graphics, algorithmic comparisons, mathematical formulas, and step-by-step explanations that align directly with the visualizations and calculators implemented in this application.
