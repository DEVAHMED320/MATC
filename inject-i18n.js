const fs = require('fs');
const path = require('path');

const dir = 'c:\\Users\\ahmed\\Desktop\\projet 1';
const files = fs.readdirSync(dir);

files.forEach(file => {
  if (file.endsWith('.html')) {
    const filePath = path.join(dir, file);
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Check if i18n.js is already included
    if (!content.includes('i18n.js')) {
      // Inject before </body>
      if (content.includes('</body>')) {
        content = content.replace('</body>', '<script src="i18n.js"></script>\n</body>');
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`Successfully injected i18n.js into ${file}`);
      } else {
        console.warn(`Could not find </body> in ${file}`);
      }
    } else {
      console.log(`${file} already has i18n.js, skipping.`);
    }
  }
});
