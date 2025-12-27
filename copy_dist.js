const fs = require('fs');
const path = require('path');

const source = path.join(__dirname, 'dist');
const destination = path.join(__dirname, '../ensl_dist');

console.log(`[Copy Script] Starting copy from ${source} to ${destination}...`);

if (!fs.existsSync(source)) {
    console.error(`[Copy Script] Error: Source directory ${source} does not exist. Please build the project first.`);
    process.exit(1);
}

try {
    // 기존 ensl_dist 폴더가 있다면 내부 내용만 삭제 (폴더 자체는 유지)
    if (fs.existsSync(destination)) {
        fs.readdirSync(destination).forEach(file => {
            if (file.startsWith('.git')) return; // .git 관련 파일 보존
            fs.rmSync(path.join(destination, file), { recursive: true, force: true });
        });
    }

    // 폴더 복사 (Node.js 16.7.0 이상 필요)
    fs.cpSync(source, destination, { recursive: true });
    
    console.log('[Copy Script] Copy completed successfully.');
} catch (err) {
    console.error('[Copy Script] Error occurred during copy:', err);
    process.exit(1);
}