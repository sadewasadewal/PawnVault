#!/bin/bash
# ==========================================
# PAWNVAULT UNIFIED NETWORK SERVER EXECUTABLE
# ==========================================
echo "Initiating PawnVault Database & Local Server..."
echo "Please do not close this window while the shop is open!"
echo "--------------------------------------------------------"

# Load Node environment securely
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
nvm use --lts > /dev/null 2>&1

# Navigate to backend 
cd "/Users/sandew/Desktop/ANTIGRAVITYPROS/PAWN/backend"

# Trigger Mac OS to automatically open Safari/Chrome right after the database wakes up!
(sleep 3 && open "http://localhost:3000") &

# Start the unified server engine
npm run dev
