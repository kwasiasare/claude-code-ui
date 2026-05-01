# Distribution Options Guide

Complete guide to all packaging and distribution options for Claude Code UI.

## The FUSE Issue Explained

**Problem:** AppImages need FUSE (Filesystem in Userspace) to run.

**Why:** AppImages are compressed filesystems that mount at runtime. FUSE is needed for mounting.

**Solutions:** You have 4 options below.

---

## Option 1: Install FUSE (Recommended for AppImage)

### One-Time Setup

```bash
sudo apt install libfuse2
```

### Then Use AppImage

```bash
./Claude\ Code\ UI-1.0.0.AppImage
```

**Pros:**
- ✅ Single-file portability
- ✅ No installation needed
- ✅ Works anywhere (with FUSE)

**Cons:**
- ⚠️ Requires FUSE on the system

---

## Option 2: DEB Package (Zero External Dependencies!)

### Build DEB Only

```bash
cd /home/kasare/claude/claude-code-ui
./build-deb.sh
```

### Install

```bash
sudo dpkg -i electron/dist/claude-code-ui-desktop_*.deb
```

### Run

```bash
claude-code-ui-desktop
```

Or launch from Applications menu.

**Pros:**
- ✅ NO external dependencies
- ✅ System integration (menu entry, icon)
- ✅ Standard Linux package
- ✅ Easy uninstall: `sudo apt remove claude-code-ui-desktop`

**Cons:**
- ⚠️ Needs installation (not portable)
- ⚠️ Requires sudo

**This is the BEST option for zero-dependency distribution!**

---

## Option 3: Portable Directory Bundle

### Build Portable Package

```bash
./build-portable.sh
```

### Extract and Run

```bash
tar -xzf claude-code-ui-portable-*.tar.gz
cd claude-code-ui-portable
./run.sh
```

**Pros:**
- ✅ All dependencies included
- ✅ No system installation
- ✅ Easy to modify/debug

**Cons:**
- ⚠️ Requires Node.js and Electron on target system
- ⚠️ Not a single file

---

## Option 4: Extracted AppImage (Already Done!)

### Run Extracted Version

```bash
cd /home/kasare/claude/claude-code-ui/electron/dist
./squashfs-root/claude-code-ui-desktop
```

**Pros:**
- ✅ Works without FUSE
- ✅ All dependencies included

**Cons:**
- ⚠️ Folder, not single file
- ⚠️ No desktop integration

---

## Comparison Matrix

| Option | External Deps | Single File | Installation | Best For |
|--------|---------------|-------------|--------------|----------|
| **AppImage + FUSE** | FUSE only | ✅ Yes | None | Portable, one-time FUSE install |
| **DEB Package** | ✅ NONE | No | Required | Production, zero deps |
| **Portable Bundle** | Node.js, Electron | No | None | Development, customization |
| **Extracted AppImage** | ✅ NONE | No | None | Quick testing |

---

## Recommended Approaches

### For End Users (Production)

**Best:** DEB Package
```bash
./build-deb.sh
# Share: electron/dist/claude-code-ui-desktop_*.deb
```

Users: `sudo dpkg -i *.deb` → Launch from menu

**Alternative:** AppImage + FUSE
```bash
./build-desktop.sh
# Share: electron/dist/Claude-Code-UI-*.AppImage
```

Users: `sudo apt install libfuse2` → Double-click AppImage

### For Developers

**Best:** Development Mode
```bash
./start-desktop.sh
```

### For Testing

**Best:** Extracted AppImage (already done!)
```bash
cd electron/dist
./squashfs-root/claude-code-ui-desktop
```

---

## Build Scripts Summary

| Script | Output | Dependencies | Use Case |
|--------|--------|--------------|----------|
| `build-desktop.sh` | AppImage + DEB | FUSE (AppImage) / None (DEB) | General purpose |
| `build-deb.sh` | DEB only | ✅ NONE | Zero-dependency install |
| `build-portable.sh` | Folder bundle | Node.js, Electron | Development/custom |
| `start-desktop.sh` | Development | None | Testing |

---

## Quick Recommendations

### "I want zero dependencies"
```bash
./build-deb.sh
sudo dpkg -i electron/dist/*.deb
```

### "I want portability"
```bash
sudo apt install libfuse2  # Once
./build-desktop.sh
# Use the AppImage
```

### "I want to test now"
```bash
cd electron/dist
./squashfs-root/claude-code-ui-desktop
```

### "I want to develop"
```bash
./start-desktop.sh
```

---

## What's Actually Bundled?

### DEB Package Includes:
- ✅ Electron runtime
- ✅ Backend (Node.js code)
- ✅ Frontend (React build)
- ✅ All npm dependencies
- ✅ Database schema
- ✅ Everything except Node.js itself

### AppImage Includes:
- ✅ Everything DEB has
- ✅ Plus Node.js runtime
- ✅ Plus system libraries
- ⚠️ Needs FUSE to mount

### Portable Bundle Includes:
- ✅ Backend with dependencies
- ✅ Frontend build
- ✅ Electron wrapper
- ⚠️ Needs system Node.js and Electron

---

## Troubleshooting

### AppImage: "libfuse.so.2 not found"
```bash
sudo apt install libfuse2
```

### DEB: "dependency problems"
```bash
sudo apt install -f
```

### Portable: "electron: command not found"
```bash
npm install -g electron
```

### Any: "Cannot find module"
```bash
# Rebuild backend dependencies
cd backend
rm -rf node_modules
npm install --production
```

---

## Distribution Checklist

### Before Distributing:

1. **Build the package**
   ```bash
   ./build-deb.sh  # Recommended
   ```

2. **Test on clean system**
   - Fresh VM or container
   - Install and run
   - Verify AWS SSO works

3. **Document requirements**
   - DEB: None! (just install)
   - AppImage: FUSE (`sudo apt install libfuse2`)
   - Portable: Node.js + Electron

4. **Create README**
   - Installation steps
   - AWS SSO setup (`aws sso login`)
   - First-time configuration

### Example README for Users:

```markdown
# Claude Code UI Desktop

## Installation (DEB)

1. Install package:
   sudo dpkg -i claude-code-ui-desktop_*.deb

2. Launch from applications menu or:
   claude-code-ui-desktop

## Setup

1. Login to AWS:
   aws sso login

2. In app:
   - Register account
   - Connect AWS (Use AWS SSO)
   - Create project
   - Start chatting!

## Uninstall

sudo apt remove claude-code-ui-desktop
```

---

## Next Steps

1. **Choose your distribution method** (DEB recommended)
2. **Build the package**
3. **Test on another machine**
4. **Share with users**

---

## Summary

**Best for Production:** DEB Package (zero dependencies!)

```bash
./build-deb.sh
```

**Best for Portability:** AppImage (with FUSE)

```bash
sudo apt install libfuse2
./build-desktop.sh
```

**Best for Testing:** Extracted AppImage (already done!)

```bash
cd electron/dist
./squashfs-root/claude-code-ui-desktop
```

All dependencies ARE bundled - the only "external dependency" is:
- DEB: System Node.js (usually pre-installed)
- AppImage: FUSE library (one-time install)
- Portable: Node.js + Electron

**Recommendation:** Use DEB for zero-hassle distribution!
