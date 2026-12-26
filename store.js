// Đọc / ghi file JSON an toàn: ghi ra file tạm rồi mới đổi tên, nên mất điện giữa chừng không làm hỏng file cũ.
import fs from 'node:fs';
import path from 'node:path';

const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
/** Đổi tên đè lên file đích. Trên Windows phần mềm diệt virus có thể giữ file trong chốc lát nên thử lại vài lần. */
function replace(from, to) {
  for (let i = 0; ; i++) {
    try { return fs.renameSync(from, to); } catch (e) { if (i >= 5 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e; pause(40); }
  }
}
function writeSafe(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp', fd = fs.openSync(tmp, 'w');
  try { fs.writeFileSync(fd, text); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  replace(tmp, file);
}

/** backup: giữ lại bản ngay trước đó. Chỉ dùng khi vừa đọc được file (file hiện tại chắc chắn không hỏng). */
export function writeJson(file, data, { backup = '', indent = 0 } = {}) {
  if (backup && fs.existsSync(file)) writeSafe(backup, fs.readFileSync(file, 'utf8'));
  writeSafe(file, JSON.stringify(data, null, indent));
}

/**
 * Đọc file JSON. File hỏng được cất sang "<tên>.hong-<thời điểm>.json" (không bao giờ bị ghi đè), rồi lấy lại từ bản sao lưu nếu có.
 * Trả về null nếu không có dữ liệu. Lỗi đọc đĩa thì ném lỗi, để nơi gọi không ghi đè nhầm.
 */
export function readJson(file, valid, backup = '') {
  const load = (f) => {
    let text;
    try { text = fs.readFileSync(f, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return { missing: true }; throw e; }
    try { const data = JSON.parse(text.replace(/^\uFEFF/, '')); if (valid(data)) return { data }; } catch { /* file hỏng */ }
    return { broken: true };
  };
  const main = load(file);
  if (main.data) return main.data;
  if (main.broken) {
    const kept = file.replace(/\.json$/, '') + `.hong-${Date.now()}.json`;
    replace(file, kept); console.error(`  File ${path.basename(file)} bị hỏng, đã cất lại thành ${path.basename(kept)}.`);
  }
  const old = backup ? load(backup) : {};
  if (!old.data) return null;
  writeSafe(file, JSON.stringify(old.data, null, 1)); console.error(`  Đã lấy lại ${path.basename(file)} từ bản sao lưu.`);
  return old.data;
}
