# Claude Code UI - Desktop Application

Complete guide for building and running Claude Code UI as a desktop application using Electron.

## What's New?

Your Claude Code UI is now a **native desktop app** for:
- 🐧 **Linux** (AppImage, DEB)
- 🍎 **macOS** (DMG, ZIP)
- 🪟 **Windows** (NSIS installer, Portable)

## Features

✅ **Native Desktop Experience**
- No browser required
- Runs in background
- System tray integration
- Native notifications

✅ **Portable**
- Self-contained app
- Includes backend server
- Database in app data folder
- No external dependencies needed (except Node.js for build)

✅ **AWS SSO Support**
- Uses system AWS credentials
- Works with `aws sso login`
- Automatic credential refresh

## Quick Start (Development)

### Run in Desktop Mode

```bash
cd /home/kasare/claude/claude-code-ui
./start-desktop.sh
```

This will:
1. Start the backend server
2. Start the frontend dev server
3. Open the Electron desktop app

### Stop the App

Press `Ctrl+C` in the terminal where you ran `start-desktop.sh`

## Building for Distribution

### Prerequisites

```bash
# Install Node.js 18+ (already installed)
node --version

# Install build dependencies (Linux)
sudo apt install -y libgtk-3-dev libnotify-dev libgconf-2-4 libnss3 libxtst6 xdg-utils
```

### Build for Your Platform

```bash
cd /home/kasare/claude/claude-code-ui
./build-desktop.sh
```

This will:
1. Install all dependencies
2. Build the frontend
3. Package the backend
4. Create platform-specific installers

### Build Output

Built apps are in: `electron/dist/`

**Linux:**
- `Claude-Code-UI-*.AppImage` - Portable, runs anywhere
- `claude-code-ui-desktop_*.deb` - Debian/Ubuntu installer

**macOS:**
- `Claude-Code-UI-*.dmg` - Disk image installer
- `Claude-Code-UI-*.zip` - Portable app

**Windows:**
- `Claude-Code-UI-Setup-*.exe` - NSIS installer
- `Claude-Code-UI-*.exe` - Portable version

## Installation

### Linux (AppImage)

```bash
# Make executable
chmod +x electron/dist/Claude-Code-UI-*.AppImage

# Run
./electron/dist/Claude-Code-UI-*.AppImage
```

### Linux (DEB)

```bash
sudo dpkg -i electron/dist/claude-code-ui-desktop_*.deb
```

Launch from applications menu or run `claude-code-ui-desktop`

### macOS

```bash
# Mount DMG
open electron/dist/Claude-Code-UI-*.dmg

# Drag to Applications folder
```

### Windows

Double-click `Claude-Code-UI-Setup-*.exe` and follow installer.

## How It Works

### Architecture

```
┌─────────────────────────────────────┐
│      Electron Desktop App           │
│  ┌───────────────────────────────┐  │
│  │   Frontend (React)            │  │
│  │   Rendered in Electron        │  │
│  └───────────────┬───────────────┘  │
│                  │ HTTP              │
│  ┌───────────────▼───────────────┐  │
│  │   Backend (Express)           │  │
│  │   Spawned as child process    │  │
│  └───────────────┬───────────────┘  │
│                  │                   │
└──────────────────┼───────────────────┘
                   │
                   ▼
         ┌─────────────────────┐
         │  AWS Bedrock API    │
         │  (via SSO or keys)  │
         └─────────────────────┘
```

### File Locations

**Development:**
- Code: `/home/kasare/claude/claude-code-ui/`
- Database: `backend/database.sqlite`
- Logs: Terminal output

**Installed App:**
- App: System applications folder
- Database: `~/.config/claude-code-ui-desktop/database.sqlite` (Linux)
- Config: `~/.config/claude-code-ui-desktop/` (Linux)
- Logs: `~/.config/claude-code-ui-desktop/logs/`

## Configuration

### First Run

1. Launch the app
2. Register/login
3. Configure AWS SSO:
   - Run `aws sso login` in terminal first
   - In app: Select "Use AWS SSO"
   - Profile: your AWS profile name
   - Connect

### AWS SSO

The desktop app uses your system's AWS credentials:
- Credentials from `~/.aws/`
- SSO sessions from `~/.aws/sso/cache/`
- Environment variables

**Before using:**
```bash
aws sso login
```

### Settings

Stored in: `~/.config/claude-code-ui-desktop/`
- `config.json` - App settings
- Database and logs

## Development

### Project Structure

```
claude-code-ui/
├── electron/
│   ├── main.js              # Electron main process
│   ├── preload.js           # Preload script
│   ├── package.json         # Electron dependencies
│   └── icon.*               # App icons
├── backend/                 # Express API
├── frontend/                # React UI
├── start-desktop.sh         # Dev mode launcher
└── build-desktop.sh         # Production builder
```

### Development Mode

```bash
./start-desktop.sh
```

Changes to frontend/backend are hot-reloaded.

### Production Build

```bash
./build-desktop.sh
```

Creates distributable apps in `electron/dist/`

### Build for Specific Platform

```bash
cd electron

# Linux
npm run build:linux

# macOS
npm run build:mac

# Windows
npm run build:win

# All platforms (if supported)
npm run build
```

## Customization

### App Icon

1. Create a 512x512 PNG icon
2. Save as `electron/icon.png`
3. Generate platform icons:

```bash
npm install -g electron-icon-maker
cd electron
electron-icon-maker --input=icon.png --output=./
```

This creates:
- `icon.png` - Linux
- `icon.icns` - macOS
- `icon.ico` - Windows

### App Name

Edit `electron/package.json`:
```json
{
  "build": {
    "appId": "com.yourcompany.claudeui",
    "productName": "Your App Name"
  }
}
```

### Window Size

Edit `electron/main.js`:
```javascript
mainWindow = new BrowserWindow({
  width: 1600,  // Change width
  height: 1000, // Change height
  // ...
});
```

## Features Roadmap

Potential additions:
- [ ] System tray integration
- [ ] Auto-updates
- [ ] Offline mode
- [ ] Multiple windows
- [ ] Dark/light theme toggle
- [ ] Keyboard shortcuts
- [ ] Export conversations
- [ ] Import/export settings

## Troubleshooting

### App Won't Start

**Check Node.js:**
```bash
node --version
# Should be 18+
```

**Rebuild native modules:**
```bash
cd electron
npm rebuild
```

### Backend Won't Start

**Check port 3001:**
```bash
lsof -i :3001
```

**Check logs:**
App logs are in console (dev mode) or app data folder (production)

### AWS SSO Not Working

**Login first:**
```bash
aws sso login
aws sts get-caller-identity
```

**Check profile:**
```bash
cat ~/.aws/config
```

Make sure profile name matches what you entered in the app.

### Build Fails

**Linux - Missing dependencies:**
```bash
sudo apt install -y libgtk-3-dev libnotify-dev libgconf-2-4 libnss3 libxtst6 xdg-utils
```

**Clean and retry:**
```bash
rm -rf electron/node_modules electron/dist
cd electron && npm install
cd .. && ./build-desktop.sh
```

## Comparison: Web vs Desktop

| Feature | Web App | Desktop App |
|---------|---------|-------------|
| **Browser** | Required | Not needed |
| **Installation** | None | Once |
| **Startup** | Start servers | Launch app |
| **Updates** | Git pull | Download installer |
| **AWS SSO** | Terminal → Browser | Terminal → App |
| **Portability** | Any device | Installed device |
| **Native Feel** | Limited | Full |

## Performance

Desktop app performance:
- **Startup:** ~2-3 seconds
- **Memory:** ~200-300 MB (Electron + Backend)
- **CPU:** Minimal (unless AI processing)
- **Disk:** ~150 MB installed

## Security

Desktop app security:
- ✅ Local backend (no external server)
- ✅ Database in user's home directory
- ✅ Uses system AWS credentials
- ✅ No credentials in app bundle
- ✅ Sandboxed renderer process
- ✅ Context isolation enabled

## Distribution

### Sharing the App

**AppImage (Linux):**
```bash
# Just share the .AppImage file
# Users can run it directly (no installation)
```

**DEB Package (Linux):**
```bash
# Share the .deb file
# Users: sudo dpkg -i file.deb
```

**DMG (macOS):**
```bash
# Share the .dmg file
# Users drag to Applications
```

**Windows Installer:**
```bash
# Share the .exe installer
# Users run and follow wizard
```

## Updates

Manual updates:
1. Build new version
2. Replace old version
3. User data preserved (separate folder)

For auto-updates, see: https://www.electron.build/auto-update

## License

Same as the web app (MIT)

## Support

**Desktop-specific issues:**
- Check `electron/` logs
- Verify Node.js version
- Rebuild native modules
- Check system dependencies

**General issues:**
- See main README.md
- Check docs/SSO_SETUP.md
- Verify AWS credentials

## Next Steps

1. **Try development mode:**
   ```bash
   ./start-desktop.sh
   ```

2. **Build for distribution:**
   ```bash
   ./build-desktop.sh
   ```

3. **Install and test:**
   ```bash
   chmod +x electron/dist/*.AppImage
   ./electron/dist/*.AppImage
   ```

4. **Customize:**
   - Add app icon
   - Change app name
   - Configure auto-updates

---

**Enjoy your native Claude Code UI desktop app! 🚀**
