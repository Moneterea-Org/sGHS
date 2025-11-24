#!/bin/bash

# Script to track and document new package installations

echo "Package Installation Tracker"
echo "================================"
echo ""

# Get package name from user
read -p "Package name (e.g., axios): " PACKAGE_NAME
read -p "Package version (e.g., ^1.5.0 or press Enter for latest): " PACKAGE_VERSION
read -p "Is this a dev dependency? (y/n): " IS_DEV
read -p "Purpose of this package: " PURPOSE
read -p "Installed by (your name): " INSTALLED_BY

# Determine install command
if [ "$IS_DEV" == "y" ]; then
  if [ -z "$PACKAGE_VERSION" ]; then
    INSTALL_CMD="npm install -D $PACKAGE_NAME"
  else
    INSTALL_CMD="npm install -D $PACKAGE_NAME@$PACKAGE_VERSION"
  fi
else
  if [ -z "$PACKAGE_VERSION" ]; then
    INSTALL_CMD="npm install $PACKAGE_NAME"
  else
    INSTALL_CMD="npm install $PACKAGE_NAME@$PACKAGE_VERSION"
  fi
fi

echo ""
echo "Installing package..."
echo "Command: $INSTALL_CMD"
echo ""

# Install the package
eval $INSTALL_CMD

if [ $? -eq 0 ]; then
  echo ""
  echo "✅ Package installed successfully!"
  echo ""
  
  # Get actual installed version
  INSTALLED_VERSION=$(npm list $PACKAGE_NAME --depth=0 2>/dev/null | grep $PACKAGE_NAME | awk '{print $2}' | tr -d '@')
  
  # Log to installation log
  DATE=$(date "+%Y-%m-%d %H:%M:%S")
  
  cat >> docs/dependencies/INSTALLATION_LOG.md << LOG

---

### Time: $(date "+%H:%M %p")

**Action:** Installed $PACKAGE_NAME
\`\`\`bash
$INSTALL_CMD
\`\`\`

**Reason:** $PURPOSE

**Result:** ✅ Success
**Installed Packages:**
- $PACKAGE_NAME@$INSTALLED_VERSION

**Installed By:** $INSTALLED_BY

LOG

  echo "✅ Installation logged to docs/dependencies/INSTALLATION_LOG.md"
  echo ""
  echo "📝 Next steps:"
  echo "1. Update docs/dependencies/DEPENDENCIES.md with package details"
  echo "2. Commit changes with: git add . && git commit -m \"Add $PACKAGE_NAME package\""
  echo "3. Update CHANGELOG.md if needed"
  
else
  echo "❌ Installation failed!"
  exit 1
fi