// ラクコで「利用者そのもの」を削除するボタンを非表示にし、クリックも止める。
//   - 利用者一覧（/users）の各行の「削除する」
//   - 利用者の詳細画面（/users/<id>）の「利用者情報を削除する」
// 支援計画・アセスメントシートなどの「削除する」は対象外（バックアップ運用のため）。
// ラクコは画面遷移でページを再読み込みしない（SPA）ため、DOM の変化を監視して毎回処理する。
(() => {
  const MARK = 'data-rakuco-delete-hidden';

  const RULES = [
    {
      name: '利用者一覧の削除',
      path: /^\/users\/?$/,
      label: '削除する',
      within: 'tbody td',
      // 文字とゴミ箱アイコンをまとめて包む要素を隠す
      target: (label) => {
        const p = label.parentElement;
        return p && p.querySelector(':scope > svg') ? p : label;
      },
    },
    {
      name: '利用者詳細の利用者情報削除',
      path: /^\/users\/[^/]+\/?$/,
      label: '利用者情報を削除する',
      within: 'body',
      // 文字だけを包む枠（ボタンの見た目の部分）ごと隠す
      target: (label) => {
        let el = label;
        while (el.parentElement && el.parentElement !== document.body &&
               (el.parentElement.innerText || '').trim() === label.textContent.trim()) {
          el = el.parentElement;
        }
        return el;
      },
    },
  ];

  const activeRules = () => RULES.filter((r) => r.path.test(location.pathname));

  // 指定の文字だけを直接持つ要素か
  const hasOwnText = (el, text) =>
    [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim() === text);

  const hide = (el) => {
    el.setAttribute(MARK, '');
    el.style.setProperty('display', 'none', 'important');
    el.style.setProperty('pointer-events', 'none', 'important');
  };

  const hideAll = () => {
    for (const rule of activeRules()) {
      document.querySelectorAll(rule.within).forEach((scope) => {
        scope.querySelectorAll('div, span, p, button, a').forEach((el) => {
          if (el.closest(`[${MARK}]`) || !hasOwnText(el, rule.label)) return;
          hide(rule.target(el));
        });
      });
    }
  };

  // 万一表示が残っても、隠した部分へのクリックは捕まえて止める
  document.addEventListener(
    'click',
    (e) => {
      const t = e.target instanceof Element ? e.target : null;
      if (t && t.closest(`[${MARK}]`)) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    },
    true
  );

  let scheduled = false;
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      hideAll();
    });
  };

  const start = () => {
    hideAll();
    new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
