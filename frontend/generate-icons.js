/**
 * Generate OPSTOP brand icons (black + red OP mark).
 * Run: node generate-icons.js
 * Requires: python3 + Pillow (+ /tmp/Orbitron-Bold.ttf or system bold font)
 */
const { execSync } = require('child_process');
const path = require('path');

const script = path.join(__dirname, 'scripts', 'generate-icons.py');
try {
  execSync(`python3 "${script}"`, { stdio: 'inherit' });
} catch (err) {
  console.error('Icon generation failed. Ensure python3 + Pillow are available.');
  process.exit(1);
}
