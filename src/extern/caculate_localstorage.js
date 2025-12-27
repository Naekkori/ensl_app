/**
 * 로컬 스토리지의 현재 사용량을 바이트 단위로 계산합니다.
 * 자바스크립트 문자열은 UTF-16을 사용하므로 문자당 2바이트로 계산합니다.
 * 
 * @returns {number} 사용된 바이트 수
 */
export function getLocalStorageSize() {
  let total = 0;
  for (let key in localStorage) {
    if (Object.prototype.hasOwnProperty.call(localStorage, key)) {
      // 키와 값의 길이를 합산 (UTF-16 * 2)
      const value = localStorage.getItem(key);
      total += (value.length + key.length) * 2;
    }
  }
  return total;
}

/**
 * 바이트 단위를 사람이 읽기 쉬운 형식(KB, MB 등)으로 변환합니다.
 * 
 * @param {number} bytes 변환할 바이트 수
 * @param {number} decimals 소수점 자릿수 (기본값: 2)
 * @returns {string} 포맷팅된 문자열
 */
export function formatBytes(bytes, decimals = 2) {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

// 사용 예시:
// const usage = getLocalStorageSize();
// console.log(`로컬 스토리지 사용량: ${formatBytes(usage)}`);
