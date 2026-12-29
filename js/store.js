// 個人偏好設定（無痕模式或停用儲存時，會自動改用預設值）
export const store = {
  get(k, d) { try { const v = localStorage.getItem('gaomei.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('gaomei.' + k, JSON.stringify(v)); } catch { /* 忽略 */ } }
};
