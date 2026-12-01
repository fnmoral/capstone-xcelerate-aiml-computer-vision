# Getting started: run FallGuard on your computer

From a fresh computer to the app running in your browser. Follow the steps in order.
Each step has a **Windows** and a **Mac** version where they differ.

When you are done you will have:

| What | Address | What it is for |
|---|---|---|
| **FallGuard app** | http://localhost:3000 | The main app: live view, fall events, analytics, cameras, settings |
| **Gateway** | http://localhost:8080 | Camera connections (add / pause / remove cameras) |
| **Detector viewer** | http://localhost:8000 | Raw video from the AI detector with boxes and labels (for debugging) |

> The first start takes **10–20 minutes** (it downloads and builds everything).
> After that it starts in under a minute.

---

## Step 1. Install Git and Docker Desktop (one time)

### Windows

1. Open **PowerShell** (Start menu → type `PowerShell`) and run:
   ```powershell
   winget install Git.Git Docker.DockerDesktop
   ```
   Accept the prompts. If it asks to enable WSL, say yes.
2. **Restart your computer.**
3. Open **Docker Desktop** from the Start menu. Accept the terms, skip sign-in.
   Wait until the bottom-left corner says **Engine running**.

### Mac

1. Install Git: open **Terminal** (Cmd + Space → type `Terminal`) and run:
   ```bash
   xcode-select --install
   ```
   Click **Install** in the window that pops up. (If it says it is already installed, you're fine.)
2. Download **Docker Desktop** from https://www.docker.com/products/docker-desktop/.
   Choose **Apple Silicon** (M1/M2/M3/M4) or **Intel**: check under  → About This Mac.
3. Open the `.dmg`, drag Docker to Applications, and open it. Accept the terms, skip sign-in.
4. In Docker Desktop → **Settings → Resources**, set **Memory to at least 8 GB**, then
   **Apply & restart**.

**Check it worked** (PowerShell or Terminal):
```
git --version
docker --version
```
Both should print a version number.

---

## Step 2. Download the project (one time)

Put it in a normal folder, **not** inside OneDrive, iCloud or Dropbox (they lock files
while Docker is building).

### Windows (PowerShell)
```powershell
cd $HOME
git clone https://github.com/fnmoral/capstone-xcelerate-aiml-computer-vision.git
cd capstone-xcelerate-aiml-computer-vision
```

### Mac (Terminal)
```bash
cd ~
git clone https://github.com/fnmoral/capstone-xcelerate-aiml-computer-vision.git
cd capstone-xcelerate-aiml-computer-vision
```

This gives you `main`, the latest release.

---

## Step 3. Create the settings file (one time)

All settings live in **one file**, `.env` in the project folder, which is never uploaded to
GitHub. Copy the example:

### Windows (PowerShell)
```powershell
Copy-Item .env.example .env
```

### Mac (Terminal)
```bash
cp .env.example .env
```

It starts in **dev mode**, which is what you want on your own computer: sample data to look
around, and your webcam works as a camera (step 6).

**Set the passwords.** The examples (`change-me`) work, but it's better to pick your own.
Open `.env` in any text editor (VS Code, Notepad, TextEdit) and change these two lines at the top:

```
POSTGRES_PASSWORD=Admin2026pass
ML_SERVICE_PASSWORD=Detector2026pass
```

Rules:
- Use **letters and digits only** (no `@ : / # ?` or spaces).
- Everything else in the file is optional and already has a working default.
- Set them **before** the first start (step 4). The database saves the passwords the first
  time it starts; to change them later you have to wipe it (`docker compose down -v`).
- Never upload or share `.env`. Git already ignores it; don't paste it in chat.
  Each teammate picks their own passwords for their own computer.

**Dev or prod?** In the project folder's `.env`:

| | Dev: `PROD_MODE=false` + `COMPOSE_PROFILES=test-camera` | Prod: `PROD_MODE=true`, no `COMPOSE_PROFILES` |
|---|---|---|
| A new database | a sample week: 3 sample cameras, 10 falls from the last 7 days, notes, who handled them | empty: add your own cameras |
| Webcam | the webcam relay starts, and "Windows webcam" is added as a camera | not set up |

Like the passwords, the sample data only counts on the very first start; to change it
later, wipe the data with `docker compose --profile test-camera down -v`.

---

## Step 4. Start everything

Make sure Docker Desktop is open, then in the project folder run **one** of these:

**Windows PC with an NVIDIA graphics card** (fastest):
```
docker compose up -d --build
```

**Mac, or any computer without an NVIDIA card** (the AI runs on the processor instead):
```
docker compose -f docker-compose.yml -f docker-compose.cpu.yml up -d --build
```

> Not sure if you have NVIDIA? Windows: Task Manager → Performance → GPU. If it doesn't
> say NVIDIA, use the second command.

Wait until it finishes (10–20 minutes the first time). Then check:
```
docker compose ps
```
Every service should say **Up** (`db`, `stream-hub` and `api` also say **healthy**).

---

## Step 5. Open the app and create your organization

1. Open **http://localhost:3000** and click **Create an organization**. Fill in the organization
   name, your name, your email and a password (at least 10 characters, with letters and a number
   or symbol).

   > **The first person to sign up takes over this installation**: its cameras and (in dev) the
   > sample data. Anyone who signs up later gets a new, empty organization. On a shared
   > installation, ask its admin for an invitation instead.

2. **Verify your email.** Your computer has no email server yet, so the verification email is
   written to the log instead of being sent. Copy the link from:
   ```
   docker compose logs api | grep -A3 "email:log"
   ```
   (On Windows PowerShell: `docker compose logs api | Select-String -Context 0,3 "email:log"`.)
   To skip this step on your own computer, add `REQUIRE_EMAIL_VERIFICATION=false` to `.env` and
   run `docker compose up -d api`.
3. Sign in. Go to **Settings → System status**: every service should say **Running**.
   In dev you see sample cameras and a week of sample fall events already.

Two more pages, for checking and debugging:

- **Gateway**: http://localhost:8080 (camera connections)
- **Detector viewer**: http://localhost:8000 (raw detector video, once a camera is added; step 6)

---

## Step 6. Test with your webcam (optional)

This sends your laptop's webcam into the system like a real security camera. In **dev**
mode the relay (test camera) is already running and the camera "Windows webcam" is already
added: you only need steps b–d and f. (In prod, start the relay with
`docker compose --profile test-camera up -d test-camera` and add the camera yourself, step e.)

**b. Install Python** (one time), any version 3.10 or newer:
- Windows: `winget install Python.Python.3.13`, then **close and reopen PowerShell**.
- Mac: download from https://www.python.org/downloads/ and run the installer.

**c. Set up the webcam tool** (one time), in the project folder:

Windows (PowerShell):
```powershell
python -m venv .venv
.venv\Scripts\pip install opencv-python av
```
Mac (Terminal):
```bash
python3 -m venv .venv
.venv/bin/pip install opencv-python av
```

**d. Start sending your webcam** (leave this window open; **Ctrl + C** stops it):

Windows:
```powershell
.venv\Scripts\python ml-service\setup_and_tools\fake_cameras\publish_webcam.py
```
Mac:
```bash
.venv/bin/python ml-service/setup_and_tools/fake_cameras/publish_webcam.py
```
On a Mac, allow **Terminal** to use the camera if asked (or System Settings → Privacy &
Security → Camera → turn on Terminal, then run it again).

**e. Add it as a camera** (prod only; dev adds it for you): in the FallGuard app (http://localhost:3000) → **Cameras** →
**Add camera**:
- Name: `My webcam`
- RTSP URL: `rtsp://test-camera:8554/webcam`
- Leave username and password empty.

**f. Watch it work:** open **Live View**. In a few seconds you see yourself with a box and a
label (**upright**). Lie down in view for about 3 seconds: a fall appears under
**Fall Events** with a photo, and the top bar shows **1 person down**.

---

## Everyday commands

Run these in the project folder.

| I want to... | Command |
|---|---|
| Stop everything (keeps the data) | `docker compose stop` |
| Start again (NVIDIA) | `docker compose up -d` |
| Start again (Mac / no NVIDIA) | `docker compose -f docker-compose.yml -f docker-compose.cpu.yml up -d` |
| Get the latest code | `git pull`, then the start command **with `--build`** at the end |
| See what a service is doing | `docker compose logs -f api` (or `ml-service`, `gateway-back`, ...) |
| Wipe all data and start fresh | `docker compose down -v`, then the start command |

---

## Something went wrong?

| Problem | Fix |
|---|---|
| `docker: command not found` or `cannot connect to the Docker daemon` | Open Docker Desktop and wait for **Engine running** |
| `could not select device driver "nvidia"` | Your computer has no NVIDIA card set up: use the Mac / no NVIDIA command |
| `port is already allocated` | Another program uses that port (often 3000, 5432 or 8080). Close it, or stop other Docker projects |
| `set POSTGRES_PASSWORD in the root .env` (or `ML_SERVICE_PASSWORD`) | Step 3 was skipped: copy `.env.example` to `.env` in the project folder |
| Settings page shows a service **not running** | `docker compose logs <service name>` and send the last lines to the team |
| Changed the passwords after the first start and the app can't reach the database | `docker compose down -v` and start again (this wipes the demo data) |
| Adding a camera fails with `Gateway information must be updated` | The gateway hasn't signed up with the main system yet (it does this by itself within a minute of starting). If it persists, `docker compose logs gateway-back` shows why (lines starting with `auto-register`), or fill in its settings at http://localhost:8080 |
| Webcam tool says it can't open the camera | Close other apps using the camera (Zoom, Teams). Try `--index 1` at the end of the command |
| Labels lag or the video is choppy on a Mac / no-NVIDIA computer | Normal: the processor is slower than a graphics card, so fewer frames are checked per second. Falls are still detected |

More detail (how the parts connect, Linux servers, WSL without Docker Desktop):
[DOCKER.md](DOCKER.md).
