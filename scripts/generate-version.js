const fs = require('fs');
const path = require('path');

const packageJsonPath = path.resolve(__dirname, '../package.json');
const versionFilePath = path.resolve(__dirname, '../src/version.js');

try {
    const packageJson = require(packageJsonPath);
    const version = packageJson.version;
    const author = packageJson.author;
    let content = `export const ENSL_VERSION = "${version}";\n`;
    content += `export const ENSL_AUTHOR = "${author}";\n`;
    fs.writeFileSync(versionFilePath, content, 'utf8');
    console.log(`Successfully generated ${versionFilePath} with version ${version}`);
} catch (error) {
    console.error('Error generating version.js:', error);
    process.exit(1);
}

