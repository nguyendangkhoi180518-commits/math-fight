// Thống kê câu hay sai: chỉ đếm theo câu hỏi, không lưu tên học sinh. Lưu tại data/stats.json.
import { readJson, writeJson } from './store.js';

const MAX_PICKS = 8;
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

export function createStats(file) {
  let data = null, timer = null;
  const load = () => (data ??= readJson(file, (d) => isObj(d?.sets)) || { sets: {} });
  function flush() {
    clearTimeout(timer); timer = null;
    try { if (data) writeJson(file, data); } catch (e) { console.error('  Không lưu được thống kê:', e.message); }
  }
  const dirty = () => { if (!timer) { timer = setTimeout(flush, 1000); timer.unref(); } };

  /** ref: { set, name, q, a }. type: 'asked' | 'right' | 'wrong' | 'miss'. pick: đáp án sai đã chọn. */
  function record(ref, type, pick) {
    try {
      const { sets } = load();
      if (!Object.hasOwn(sets, ref.set)) sets[ref.set] = { name: ref.name, items: {} };
      const set = sets[ref.set], key = `${ref.q}\n${ref.a}`; // nhiều câu có chung đề bài, chỉ khác đáp án
      set.name = ref.name;
      const it = Object.hasOwn(set.items, key) ? set.items[key] : (set.items[key] = { q: ref.q, a: ref.a, asked: 0, right: 0, wrong: 0, miss: 0, picks: [] });
      it[type] += 1;
      if (type === 'wrong') {
        const p = it.picks.find((x) => x[0] === pick);
        if (p) p[1] += 1; else if (it.picks.length < MAX_PICKS) it.picks.push([pick, 1]);
      }
      dirty();
    } catch (e) { console.error('  Không ghi được thống kê:', e.message); } // thống kê lỗi không được làm hỏng trận đấu
  }
  const list = () => Object.entries(load().sets).map(([id, s]) => ({ id, name: s.name, items: Object.values(s.items) }));
  const reset = (id) => { delete load().sets[id]; flush(); };
  return { record, list, reset, flush };
}
