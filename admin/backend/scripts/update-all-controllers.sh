#!/bin/bash

# Script to update all controller imports and permission decorators
# This script adds the PERMISSIONS import and updates string-based permissions to use constants

CONTROLLERS_DIR="src"

# Find all controller files
find "$CONTROLLERS_DIR" -name "*.controller.ts" | while read -r file; do
  echo "Processing: $file"

  # Check if file already has PERMISSIONS import
  if ! grep -q "import { PERMISSIONS }" "$file"; then
    # Check if file uses @Permissions decorator
    if grep -q "@Permissions(" "$file"; then
      echo "  Adding PERMISSIONS import to $file"

      # Find the line with permissions decorator import and add PERMISSIONS import after it
      if grep -q "import { Permissions }" "$file"; then
        # Add import after existing Permissions import
        sed -i '' "/import { Permissions }/a\\
import { PERMISSIONS } from 'src/permissions/permission-registry';
" "$file"
      fi
    fi
  fi
done

echo "Done! Manual review and specific replacements still needed."
