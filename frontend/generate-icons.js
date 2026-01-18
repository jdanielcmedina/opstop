const fs = require('fs');
const path = require('path');

// Simple SVG icon generator
const generateIcon = (size) => {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="#f97316" rx="12"/>
  <text x="50" y="70" font-family="Arial, sans-serif" font-size="60" font-weight="bold" fill="white" text-anchor="middle">OP</text>
</svg>`;
};

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
const publicDir = path.join(__dirname, 'public');

// Ensure public directory exists
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

// Generate SVG icons (we'll use these as placeholders, browsers can convert)
sizes.forEach(size => {
  const svg = generateIcon(size);
  // For PWA, we need PNG, but we can create a simple data URL approach
  // For now, create a simple HTML file that can be converted
  fs.writeFileSync(
    path.join(publicDir, `icon-${size}x${size}.png`),
    Buffer.from(svg)
  );
});

console.log('Icons generated! Note: These are SVG placeholders. For production, convert to PNG.');
