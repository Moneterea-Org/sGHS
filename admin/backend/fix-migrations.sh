#!/bin/bash
while true; do
  OUTPUT=$(npx prisma migrate deploy --schema=shared-database/prisma/schema.prisma 2>&1)
  
  if echo "$OUTPUT" | grep -q "All migrations have been successfully applied"; then
    echo "✓ All migrations applied successfully!"
    break
  fi
  
  if echo "$OUTPUT" | grep -q "A migration failed to apply"; then
    MIGRATION=$(echo "$OUTPUT" | grep "Migration name:" | sed 's/Migration name: //')
    echo "✗ Failed migration: $MIGRATION"
    
    if echo "$OUTPUT" | grep -q "already exists"; then
      echo "  → Marking as applied (enum already exists)"
      npx prisma migrate resolve --rolled-back "$MIGRATION" --schema=shared-database/prisma/schema.prisma
      npx prisma migrate resolve --applied "$MIGRATION" --schema=shared-database/prisma/schema.prisma
    else
      echo "  → Different error, stopping"
      echo "$OUTPUT"
      break
    fi
  else
    echo "$OUTPUT"
    break
  fi
done
