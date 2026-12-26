# 🌍 DisasterSafe
### Community Disaster Preparedness and Emergency Information System

DisasterSafe is a web-based platform designed to help communities stay informed, prepared, and safer during natural disasters and emergencies.

It provides emergency alerts, disaster reporting, preparedness guides, safe zone information, and weather-based risk analysis through a centralized dashboard.

## 🚀 Features

- **Emergency Dashboard** – View disaster information and important statistics.
- **Emergency Alerts** – Access community and official emergency alerts.
- **Hazard Reporting** – Submit reports about local hazards.
- **Admin Dashboard** – Review reports and publish official alerts.
- **Preparedness Guides** – Learn safety procedures for different disasters.
- **Safe Zones** – Access information about designated safe locations.
- **Weather Analyzer** – Analyze weather conditions and display screening results.
- **Emergency Contacts** – Quickly access important emergency helplines.

## 🌪️ Disasters Covered

- Flood
- Tsunami
- Earthquake
- Fire and Wildfire
- Landslide
- Cyclone and Storm
- Heatwave

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML | Website structure |
| CSS | Styling and animations |
| JavaScript | Frontend functionality |
| Python | Backend programming |
| Flask | Backend framework |
| SQLite | Database |

## 💻 Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/vamshi2007-shanks/DisasterSafe.git
```

### 2. Open the project folder

```bash
cd DisasterSafe
```

### 3. Create a virtual environment

```bash
python -m venv venv
```

### 4. Activate the virtual environment (Windows)

```powershell
venv\Scripts\Activate.ps1
```

### 5. Install dependencies

```bash
pip install -r backend/requirements.txt
```

### 6. Start the backend

```bash
python backend/app.py
```

### 7. Start the frontend

Open another terminal in the project folder and run:

```bash
python -m http.server 5500 --directory frontend
```

Open your browser and visit:

http://127.0.0.1:5500/index.html

## 📁 Project Structure

```text
DisasterSafe/
│
├── backend/
│   ├── app.py
│   ├── database.py
│   └── requirements.txt
│
├── frontend/
│   ├── index.html
│   ├── admin.html
│   ├── script.js
│   └── style.css
│
├── .gitignore
└── START DISASTERSAFE.bat
```

## 🎯 Project Objective

The main objective of DisasterSafe is to improve community awareness and disaster preparedness by providing accessible emergency information and useful safety resources through a single platform.

## 👨‍💻 Project Status

Developed as a university academic project.

**Project Name:** DisasterSafe  
**Category:** Web Development  
**Repository:** https://github.com/vamshi2007-shanks/DisasterSafe
