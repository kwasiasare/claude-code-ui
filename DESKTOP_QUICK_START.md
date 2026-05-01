# Desktop App - Quick Start

## TL;DR

```bash
cd /home/kasare/claude/claude-code-ui

# Development (test it out)
./start-desktop.sh

# Production (build installer)
./build-desktop.sh
```

## What You Get

✅ Native desktop app (Linux/Mac/Windows)  
✅ No browser needed  
✅ Self-contained (includes backend)  
✅ AWS SSO support  
✅ Portable installers  

## Try It Now (Development)

```bash
# 1. Make sure you're logged in to AWS
aws sso login

# 2. Start the desktop app
cd /home/kasare/claude/claude-code-ui
./start-desktop.sh

# 3. Use the app!
# A desktop window will open automatically
```

The app will:
- Start backend on port 3001
- Start frontend dev server on port 3000
- Open Electron desktop window

To stop: Press `Ctrl+C` in terminal

## Build Installer (Production)

```bash
cd /home/kasare/claude/claude-code-ui
./build-desktop.sh
```

Output: `electron/dist/`
- **AppImage**: `Claude-Code-UI-*.AppImage` (portable)
- **DEB**: `claude-code-ui-desktop_*.deb` (installer)

### Install the App

**AppImage (Portable):**
```bash
chmod +x electron/dist/Claude-Code-UI-*.AppImage
./electron/dist/Claude-Code-UI-*.AppImage
```

**DEB (System Install):**
```bash
sudo dpkg -i electron/dist/claude-code-ui-desktop_*.deb
# Launch from applications menu
```

## How It Works

```
Desktop App (Electron)
  ├─ Frontend (React) - UI in window
  ├─ Backend (Express) - Started automatically
  └─ AWS Bedrock - Via your SSO credentials
```

## Files Created

```
electron/
├── main.js              # Electron main process
├── preload.js           # Security layer
├── package.json         # Dependencies
└── icon-info.txt        # How to add app icon

start-desktop.sh         # Dev mode launcher
build-desktop.sh         # Production builder
DESKTOP_APP.md          # Full documentation
```

## Key Differences: Web vs Desktop

| | Web App | Desktop App |
|---|---------|-------------|
| **Start** | `./start.sh` | `./start-desktop.sh` |
| **Access** | Browser → localhost:3000 | Desktop window |
| **Install** | None | Once |
| **Distribute** | Share code | Share .AppImage/.deb |

## FAQ

**Q: Do I still need a browser?**  
A: No! It's a native desktop app.

**Q: Can I use both web and desktop?**  
A: Yes! Same backend, different frontends.

**Q: Does it work with AWS SSO?**  
A: Yes! Just run `aws sso login` before starting.

**Q: How big is it?**  
A: ~150 MB installed, ~200-300 MB RAM usage.

**Q: Can I share it with others?**  
A: Yes! Build it and share the AppImage or DEB file.

## Next Steps

1. **Test in dev mode**: `./start-desktop.sh`
2. **Build installer**: `./build-desktop.sh`
3. **Customize**: Add icon, change name (see DESKTOP_APP.md)
4. **Distribute**: Share the built app

## Troubleshooting

**App won't start:**
```bash
# Check Node.js version
node --version  # Should be 18+

# Reinstall dependencies
cd electron && npm install
```

**Build fails:**
```bash
# Install Linux build dependencies
sudo apt install -y libgtk-3-dev libnotify-dev libgconf-2-4 libnss3
```

**AWS SSO not working:**
```bash
# Login first
aws sso login
aws sts get-caller-identity
```

## More Info

See **DESKTOP_APP.md** for:
- Complete architecture
- Customization options
- Advanced build settings
- Platform-specific notes
- Troubleshooting guide

---

**Ready? Try it:**
```bash
./start-desktop.sh
```
